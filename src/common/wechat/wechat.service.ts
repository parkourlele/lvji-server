import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface WxTokenRes {
  access_token?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
}

interface WxSecCheckRes {
  errcode?: number;
  errmsg?: string;
  result?: {
    suggest?: 'pass' | 'review' | 'risky';
    label?: number;
  };
  trace_id?: string;
}

export interface SecCheckResult {
  pass: boolean;
  /** 命中标签：100 正常 / 10001 广告 / 20001 时政 / 20002 色情 / 20003 辱骂 / 20006 违法犯罪 / 20008 欺诈 / 20012 低俗 / 20013 版权 / 21000 其他 */
  label?: string;
  suggest?: string;
  mock?: boolean;
  /** 是否属于「疑似」而非明确违规，调用方可以决定只做标记不拦截 */
  review?: boolean;
}

const LABEL_TEXT: Record<string, string> = {
  '100': '正常',
  '10001': '广告',
  '20001': '时政',
  '20002': '色情',
  '20003': '辱骂',
  '20006': '违法犯罪',
  '20008': '欺诈',
  '20012': '低俗',
  '20013': '版权',
  '21000': '其他违规',
};

/**
 * 微信开放能力封装：access_token 统一缓存 + 内容安全校验。
 * 未配置 AppID/Secret 或 WX_MOCK_LOGIN=true 时全部走 Mock 放行，保证本地能跑通。
 */
@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);

  /** access_token 进程内缓存（stable_token 也有频次限制） */
  private tokenCache: { token: string; expireAt: number } | null = null;

  constructor(private readonly config: ConfigService) {}

  isMock(): boolean {
    const appid = this.config.get<string>('WX_APPID');
    const secret = this.config.get<string>('WX_SECRET');
    const mock = this.config.get<string>('WX_MOCK_LOGIN', 'true') === 'true';
    return mock || !appid || !secret;
  }

  /** 内容安全总开关，出事可以一键关掉（默认开） */
  private isSecCheckEnabled(): boolean {
    return this.config.get<string>('WX_CONTENT_SECURITY', 'true') !== 'false';
  }

  /* ==================== access_token ==================== */

  /** 稳定版 access_token，带缓存，提前 5 分钟过期 */
  async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.tokenCache && this.tokenCache.expireAt > now) {
      return this.tokenCache.token;
    }

    const appid = this.config.get<string>('WX_APPID');
    const secret = this.config.get<string>('WX_SECRET');
    const res = await fetch('https://api.weixin.qq.com/cgi-bin/stable_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credential',
        appid,
        secret,
        force_refresh: false,
      }),
    });
    const data = (await res.json()) as WxTokenRes;

    if (!data.access_token) {
      this.logger.error(`获取 access_token 失败: ${JSON.stringify(data)}`);
      throw new BadRequestException('微信服务暂不可用，请稍后重试');
    }

    const ttl = Math.max(60, (data.expires_in || 7200) - 300);
    this.tokenCache = { token: data.access_token, expireAt: now + ttl * 1000 };
    return data.access_token;
  }

  /** token 失效时清缓存，下次重新获取 */
  invalidateToken() {
    this.tokenCache = null;
  }

  /* ==================== 文本内容安全 ==================== */

  /**
   * 文本合规检测（v2 接口，同步返回）
   * @param content 待检测文本
   * @param openid  用户 openid，命中后微信侧可定位用户，建议传
   * @param scene   1 资料 2 评论 3 论坛 4 社交日志
   */
  async checkText(content: string, openid?: string, scene = 2): Promise<SecCheckResult> {
    const text = (content || '').trim();
    // 空内容、Mock 模式或关了开关：直接放行
    if (!text) return { pass: true };
    if (this.isMock() || !this.isSecCheckEnabled()) {
      return { pass: true, mock: true };
    }

    const token = await this.getAccessToken();
    const res = await fetch(`https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        version: 2,
        openid: openid || '',
        scene,
        content: text.slice(0, 2500),
      }),
    });
    const data = (await res.json()) as WxSecCheckRes;

    if (data.errcode === 40001 || data.errcode === 42001) {
      this.invalidateToken();
    }
    // 87014：内容含有违法违规内容（v1 语义，v2 一般直接返回 suggest）
    if (data.errcode === 87014) {
      return { pass: false, label: '违规内容', suggest: 'risky' };
    }
    if (data.errcode) {
      // 接口异常不阻断业务，记日志交人工审核，避免用户发不出去
      this.logger.error(`内容安全检测异常: ${JSON.stringify(data)}`);
      return { pass: true };
    }

    const suggest = data.result?.suggest || 'pass';
    const label = String(data.result?.label ?? '100');
    return {
      pass: suggest === 'pass',
      review: suggest === 'review',
      suggest,
      label: LABEL_TEXT[label] || label,
    };
  }

  /**
   * 图片合规检测（img_sec_check，同步，限制 1MB / 750x1334 以内）
   * @param absPath 本机图片绝对路径，外链图片跳过（异步接口需要消息推送回调，暂不接）
   */
  async checkImage(absPath: string): Promise<SecCheckResult> {
    if (this.isMock() || !this.isSecCheckEnabled()) return { pass: true, mock: true };
    try {
      const { readFile } = await import('fs/promises');
      const buf = await readFile(absPath);
      return this.checkImageBuffer(buf, absPath);
    } catch (e: any) {
      this.logger.error(`图片机审失败: ${e?.message}`);
      return { pass: true };
    }
  }

  /**
   * 同上，直接吃内存里的 buffer。
   * 接对象存储后图片不再落本机，上传先过机审再推云端
   */
  async checkImageBuffer(buf: Buffer, label = 'upload'): Promise<SecCheckResult> {
    if (this.isMock() || !this.isSecCheckEnabled()) return { pass: true, mock: true };
    if (buf.byteLength > 1024 * 1024) {
      // 超限微信会直接 400，跳过并交给人工审核
      this.logger.warn(`图片超过 1MB，跳过机审: ${label}`);
      return { pass: true };
    }

    const token = await this.getAccessToken();
    try {
      const form = new FormData();
      form.append('media', new Blob([new Uint8Array(buf)]), 'image.jpg');

      const res = await fetch(`https://api.weixin.qq.com/wxa/img_sec_check?access_token=${token}`, {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as WxSecCheckRes;

      if (data.errcode === 40001 || data.errcode === 42001) this.invalidateToken();
      if (data.errcode === 87014) return { pass: false, label: '图片违规', suggest: 'risky' };
      if (data.errcode && data.errcode !== 0) {
        this.logger.error(`图片机审异常: ${JSON.stringify(data)}`);
        return { pass: true };
      }
      // 老接口只回 errcode=0 表示正常
      return { pass: true, label: '正常' };
    } catch (e: any) {
      this.logger.error(`图片机审失败: ${e?.message}`);
      return { pass: true };
    }
  }

  /**
   * 业务侧统一入口：不合规直接抛 400，前端展示 message 即可
   */
  async assertTextSafe(content: string, openid?: string, scene = 2, field = '内容') {
    const r = await this.checkText(content, openid, scene);
    if (!r.pass) {
      throw new BadRequestException(`${field}含${r.label}信息，请修改后再提交`);
    }
    return r;
  }
}
