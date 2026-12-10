import { Injectable, Logger, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { signToken } from '../../common/auth/token.util';
import { WechatService } from '../../common/wechat/wechat.service';

interface JsCode2SessionRes {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

interface WxPhoneRes {
  errcode?: number;
  errmsg?: string;
  phone_info?: {
    phoneNumber?: string;
    purePhoneNumber?: string;
    countryCode?: string;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly wechat: WechatService,
  ) {}

  /* ==================== 手机号登录 ==================== */

  /**
   * 微信手机号一键登录
   * @param code      wx.login 拿到的 code，用于换 openid
   * @param phoneCode 手机号授权按钮 e.detail.code，用于换手机号
   * @param mockPhone 仅 Mock 模式下允许指定，方便本地联调
   */
  async loginByPhone(code: string, phoneCode: string, mockPhone?: string) {
    const mock = this.isMock();
    const openid = await this.resolveOpenid(code);
    const phone = await this.resolvePhone(phoneCode, mockPhone);

    const user = await this.upsertUserWithPhone(openid, phone);
    return { token: signToken(user.id), user, isNew: false, mock };
  }

  /** 已登录用户补充绑定手机号 */
  async bindPhone(userId: number, phoneCode: string, mockPhone?: string) {
    const phone = await this.resolvePhone(phoneCode, mockPhone);
    const owner = await this.prisma.user.findUnique({ where: { phone } });
    if (owner && owner.id !== userId) {
      throw new BadRequestException('该手机号已绑定其他账号');
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { phone, phoneBoundAt: new Date() },
    });
    return { user, mock: this.isMock() };
  }

  /** 老版本静默登录（仅 code），保留兼容 */
  async login(code: string) {
    const openid = await this.resolveOpenid(code);

    let user = await this.prisma.user.findUnique({ where: { openid } });
    let isNew = false;

    if (!user) {
      user = await this.prisma.user.create({
        data: { openid, nickname: `旅行者${Math.floor(1000 + Math.random() * 9000)}` },
      });
      isNew = true;
    }

    return { token: signToken(user.id), user, isNew };
  }

  /* ==================== 内部实现 ==================== */

  private isMock(): boolean {
    const appid = this.config.get<string>('WX_APPID');
    const secret = this.config.get<string>('WX_SECRET');
    const mock = this.config.get<string>('WX_MOCK_LOGIN', 'true') === 'true';
    return mock || !appid || !secret;
  }

  /**
   * 把微信返回的手机号写入用户。
   * 同一手机号换了微信号时（openid 变了），把两个账号合并成手机号那个账号，避免一个人两套数据。
   */
  private async upsertUserWithPhone(openid: string, phone: string) {
    const byOpenid = await this.prisma.user.findUnique({ where: { openid } });
    const byPhone = await this.prisma.user.findUnique({ where: { phone } });

    // 手机号已被另一个 openid 占用：以手机号账号为准，合并数据
    if (byPhone && byOpenid && byPhone.id !== byOpenid.id) {
      await this.mergeUser(byOpenid.id, byPhone.id);
      return this.prisma.user.update({
        where: { id: byPhone.id },
        data: { openid, phone, phoneBoundAt: new Date() },
      });
    }

    // 手机号账号存在，当前 openid 是新号：把 openid 挪过去
    if (byPhone && !byOpenid) {
      return this.prisma.user.update({
        where: { id: byPhone.id },
        data: { openid, phone, phoneBoundAt: new Date() },
      });
    }

    // 当前 openid 有账号（可能已绑别的号），直接改绑手机号
    if (byOpenid) {
      return this.prisma.user.update({
        where: { id: byOpenid.id },
        data: { phone, phoneBoundAt: new Date() },
      });
    }

    // 全新用户
    return this.prisma.user.create({
      data: {
        openid,
        phone,
        phoneBoundAt: new Date(),
        nickname: `旅行者${phone.slice(-4)}`,
      },
    });
  }

  /** 把 from 用户的分享与点赞迁移到 to 用户，然后删除 from */
  private async mergeUser(fromId: number, toId: number) {
    const shares = await this.prisma.share.findMany({ where: { userId: fromId } });
    for (const s of shares) {
      await this.prisma.share.update({ where: { id: s.id }, data: { userId: toId } });
    }

    const likes = await this.prisma.shareLike.findMany({ where: { userId: fromId } });
    for (const l of likes) {
      const dup = await this.prisma.shareLike.findUnique({
        where: { shareId_userId: { shareId: l.shareId, userId: toId } },
      });
      if (dup) {
        await this.prisma.shareLike.delete({ where: { id: l.id } });
      } else {
        await this.prisma.shareLike.update({ where: { id: l.id }, data: { userId: toId } });
      }
    }

    await this.prisma.user.delete({ where: { id: fromId } });
    this.logger.log(`账号合并完成: ${fromId} -> ${toId}`);
  }

  /** openid 解析：真实模式走 jscode2session，Mock 模式用 code 造一个 */
  private async resolveOpenid(code: string): Promise<string> {
    if (this.isMock()) {
      this.logger.warn('未配置微信 AppID/Secret，使用 Mock 登录');
      return `mock_${code}`.slice(0, 64);
    }

    const appid = this.config.get<string>('WX_APPID');
    const secret = this.config.get<string>('WX_SECRET');
    const url =
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}` +
      `&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
    const res = await fetch(url);
    const data = (await res.json()) as JsCode2SessionRes;

    if (!data.openid || data.errcode) {
      this.logger.error(`微信登录失败: ${JSON.stringify(data)}`);
      throw new UnauthorizedException(data.errmsg || '微信登录失败');
    }
    return data.openid;
  }

  /**
   * 手机号解析：真实模式调 getuserphonenumber 接口，Mock 模式按 code 生成稳定假号。
   * 注意：getPhoneNumber 需要「已认证的非个人主体」小程序，且该接口按次计费。
   */
  private async resolvePhone(phoneCode: string, mockPhone?: string): Promise<string> {
    if (this.isMock()) {
      if (mockPhone && /^1[3-9]\d{9}$/.test(mockPhone)) return mockPhone;
      // 用 phoneCode 生成稳定假号，保证同一 code 重复登录得到同一手机号
      const hash = Array.from(phoneCode || 'demo').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 10000, 7);
      return `139${String(hash).padStart(4, '0')}${String(hash).padStart(4, '0')}`.slice(0, 11);
    }

    if (!phoneCode) throw new BadRequestException('缺少手机号授权 code');

    const token = await this.wechat.getAccessToken();
    const res = await fetch(
      `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: phoneCode }),
      },
    );
    const data = (await res.json()) as WxPhoneRes;

    // 40001/42001 表示 token 失效，清缓存让下次重新获取
    if (data.errcode === 40001 || data.errcode === 42001) {
      this.wechat.invalidateToken();
    }
    if (data.errcode || !data.phone_info) {
      this.logger.error(`获取手机号失败: ${JSON.stringify(data)}`);
      throw new BadRequestException(data.errmsg || '手机号获取失败，请重试');
    }
    return data.phone_info.purePhoneNumber || data.phone_info.phoneNumber || '';
  }
}