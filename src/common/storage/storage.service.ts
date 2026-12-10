import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs';
import { extname, join } from 'path';

export interface StoredFile {
  /** 存储标识：本机是文件名，云端是对象 key（可带目录） */
  key: string;
  /** 对外可访问的完整 URL */
  url: string;
  size: number;
}

type Driver = 'local' | 'qiniu';

/**
 * 统一存储层：本地磁盘 / 七牛云 Kodo 二选一，由 STORAGE_DRIVER 控制。
 * 业务侧只认 upload / remove / 返回的 url，换存储不改调用方。
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private driver: Driver = 'local';
  private qiniu: any;
  private mac: any;
  private conf: any;
  private bucketManager: any;
  private bucket = '';
  private domain = '';
  private prefix = '';
  private uploadsDir = join(process.cwd(), 'uploads');

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    this.uploadsDir = join(process.cwd(), this.config.get<string>('UPLOAD_DIR', 'uploads'));
    if (!existsSync(this.uploadsDir)) mkdirSync(this.uploadsDir, { recursive: true });

    const want = (this.config.get<string>('STORAGE_DRIVER', 'local') || 'local').toLowerCase();
    if (want !== 'qiniu') {
      this.driver = 'local';
      this.logger.log(`存储驱动: local（${this.uploadsDir}）`);
      return;
    }

    const accessKey = this.config.get<string>('QINIU_ACCESS_KEY', '');
    const secretKey = this.config.get<string>('QINIU_SECRET_KEY', '');
    const bucket = this.config.get<string>('QINIU_BUCKET', '');
    const domain = (this.config.get<string>('QINIU_DOMAIN', '') || '').replace(/\/$/, '');

    if (!accessKey || !secretKey || !bucket || !domain) {
      // 配置不全就退回本地，别让整个服务起不来
      this.driver = 'local';
      this.logger.error('STORAGE_DRIVER=qiniu 但 QINIU_ACCESS_KEY/SECRET_KEY/BUCKET/DOMAIN 不全，已退回本地存储');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    this.qiniu = require('qiniu');
    this.bucket = bucket;
    this.domain = domain;
    this.prefix = (this.config.get<string>('QINIU_PREFIX', 'lvji') || '').replace(/^\/|\/$/g, '');

    const zoneKey = this.config.get<string>('QINIU_ZONE', 'z0');
    const conf = new this.qiniu.conf.Config();
    const zone = this.qiniu.zone?.[`Zone_${zoneKey}`];
    if (zone) conf.zone = zone;

    this.conf = conf;
    this.mac = new this.qiniu.auth.digest.Mac(accessKey, secretKey);
    this.bucketManager = new this.qiniu.rs.BucketManager(this.mac, conf);
    this.driver = 'qiniu';
    this.logger.log(`存储驱动: qiniu（bucket=${bucket}, zone=${zoneKey}, domain=${domain}）`);
  }

  get isRemote() {
    return this.driver === 'qiniu';
  }

  get driverName(): Driver {
    return this.driver;
  }

  /** 生成本次上传的对象 key / 文件名 */
  private buildKey(originalName: string, ext: string): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const name = `${Date.now()}-${randomUUID().slice(0, 8)}${ext || '.jpg'}`;
    if (!this.isRemote) return name;
    const parts = [this.prefix, String(yyyy), mm, name].filter(Boolean);
    return parts.join('/');
  }

  /** 上传一份 buffer，返回 key 与可访问 URL */
  async upload(buffer: Buffer, originalName: string, mime = 'image/jpeg'): Promise<StoredFile> {
    const ext = (extname(originalName) || '.jpg').toLowerCase();
    const key = this.buildKey(originalName, ext);

    if (!this.isRemote) {
      const abs = join(this.uploadsDir, key);
      writeFileSync(abs, buffer);
      return { key, url: this.localUrl(key), size: buffer.byteLength };
    }

    await this.putObject(key, buffer, mime);
    return { key, url: this.remoteUrl(key), size: buffer.byteLength };
  }

  /** 删除：本机按文件名，云端按 key；不存在视为成功 */
  async remove(key: string): Promise<boolean> {
    if (!key || key.includes('..')) return false;

    if (!this.isRemote) {
      const abs = join(this.uploadsDir, key);
      if (!existsSync(abs)) return false;
      unlinkSync(abs);
      return true;
    }

    return new Promise<boolean>((resolve) => {
      this.bucketManager.delete(this.bucket, key, (err: any, _body: any, info: any) => {
        if (err) {
          // 612 = 文件不存在，按已删除处理
          if (info?.statusCode === 612) return resolve(false);
          this.logger.error(`七牛删除失败 ${key}: ${err.message || err}`);
          return resolve(false);
        }
        resolve(true);
      });
    });
  }

  /** 把库里的相对 key 还原成可访问 URL（历史数据存的是完整 URL，这里只处理 key 形态） */
  resolveUrl(keyOrUrl: string): string {
    if (!keyOrUrl) return '';
    if (/^https?:\/\//i.test(keyOrUrl)) return keyOrUrl;
    if (keyOrUrl.startsWith('/uploads/')) return this.localUrl(keyOrUrl.slice('/uploads/'.length));
    return this.isRemote ? this.remoteUrl(keyOrUrl) : this.localUrl(keyOrUrl);
  }

  /**
   * 从对外 URL 反推存储 key：本机取 /uploads/ 之后，七牛去掉域名。
   * 不认识的（比如 /static/covers 占位图、第三方外链）返回空，表示不归我们管
   */
  keyFromUrl(url: string): string {
    if (!url) return '';
    if (this.isRemote && this.domain && url.startsWith(this.domain + '/')) {
      return url.slice(this.domain.length + 1).split('?')[0];
    }
    const local = url.match(/\/uploads\/([^/?#]+)$/);
    if (local) return local[1];
    return '';
  }

  private localUrl(filename: string) {
    const base = this.config.get<string>('PUBLIC_BASE_URL', 'http://localhost:3000').replace(/\/$/, '');
    return `${base}/uploads/${filename}`;
  }

  private remoteUrl(key: string) {
    return `${this.domain}/${key}`;
  }

  private async putObject(key: string, buffer: Buffer, mime: string) {
    const token = this.uploadToken(key);
    const uploader = new this.qiniu.form_up.FormUploader(this.conf);
    const putExtra = new this.qiniu.form_up.PutExtra();
    putExtra.mimeType = mime;
    putExtra.fname = key.split('/').pop();

    // qiniu 8.x 的 FormUploader 只接受流/文件，没有 putBuffer
    const { Readable } = await import('stream');
    const stream = Readable.from(buffer);

    await new Promise<void>((resolve, reject) => {
      uploader.putStream(token, key, stream, putExtra, (err: any, body: any, info: any) => {
        if (err) {
          this.logger.error(`七牛上传失败 ${key}: ${err.message || err}, status=${info?.statusCode}, body=${JSON.stringify(body)}`);
          return reject(new Error(`对象存储上传失败: ${err.message || err}`));
        }
        if (info?.statusCode !== 200) {
          this.logger.error(`七牛上传异常 ${key}: status=${info?.statusCode}, body=${JSON.stringify(body)}`);
          return reject(new Error(`对象存储上传异常(${info?.statusCode})`));
        }
        resolve();
      });
    });
  }

  private uploadToken(key: string) {
    // scope 指定到具体 key，相当于一次一授权，权限最小化
    const putPolicy = new this.qiniu.rs.PutPolicy({ scope: `${this.bucket}:${key}` });
    return putPolicy.uploadToken(this.mac);
  }

  /** 自检：真实传一张 1x1 的图再删掉，用于确认 AK/SK/bucket/域名都通 */
  async selfTest(): Promise<{ ok: boolean; driver: Driver; url?: string; error?: string }> {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    try {
      const f = await this.upload(png, 'storage-check.png', 'image/png');
      const res = await fetch(f.url, { method: 'HEAD' });
      await this.remove(f.key);
      if (!res.ok) return { ok: false, driver: this.driver, url: f.url, error: `上传成功但访问返回 ${res.status}，检查域名/空间权限` };
      return { ok: true, driver: this.driver, url: f.url };
    } catch (e: any) {
      return { ok: false, driver: this.driver, error: e?.message || String(e) };
    }
  }
}
