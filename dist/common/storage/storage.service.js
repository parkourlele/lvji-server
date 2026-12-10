"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var StorageService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const fs_1 = require("fs");
const path_1 = require("path");
let StorageService = StorageService_1 = class StorageService {
    config;
    logger = new common_1.Logger(StorageService_1.name);
    driver = 'local';
    qiniu;
    mac;
    conf;
    bucketManager;
    bucket = '';
    domain = '';
    prefix = '';
    uploadsDir = (0, path_1.join)(process.cwd(), 'uploads');
    constructor(config) {
        this.config = config;
    }
    onModuleInit() {
        this.uploadsDir = (0, path_1.join)(process.cwd(), this.config.get('UPLOAD_DIR', 'uploads'));
        if (!(0, fs_1.existsSync)(this.uploadsDir))
            (0, fs_1.mkdirSync)(this.uploadsDir, { recursive: true });
        const want = (this.config.get('STORAGE_DRIVER', 'local') || 'local').toLowerCase();
        if (want !== 'qiniu') {
            this.driver = 'local';
            this.logger.log(`存储驱动: local（${this.uploadsDir}）`);
            return;
        }
        const accessKey = this.config.get('QINIU_ACCESS_KEY', '');
        const secretKey = this.config.get('QINIU_SECRET_KEY', '');
        const bucket = this.config.get('QINIU_BUCKET', '');
        const domain = (this.config.get('QINIU_DOMAIN', '') || '').replace(/\/$/, '');
        if (!accessKey || !secretKey || !bucket || !domain) {
            this.driver = 'local';
            this.logger.error('STORAGE_DRIVER=qiniu 但 QINIU_ACCESS_KEY/SECRET_KEY/BUCKET/DOMAIN 不全，已退回本地存储');
            return;
        }
        this.qiniu = require('qiniu');
        this.bucket = bucket;
        this.domain = domain;
        this.prefix = (this.config.get('QINIU_PREFIX', 'lvji') || '').replace(/^\/|\/$/g, '');
        const zoneKey = this.config.get('QINIU_ZONE', 'z0');
        const conf = new this.qiniu.conf.Config();
        const zone = this.qiniu.zone?.[`Zone_${zoneKey}`];
        if (zone)
            conf.zone = zone;
        this.conf = conf;
        this.mac = new this.qiniu.auth.digest.Mac(accessKey, secretKey);
        this.bucketManager = new this.qiniu.rs.BucketManager(this.mac, conf);
        this.driver = 'qiniu';
        this.logger.log(`存储驱动: qiniu（bucket=${bucket}, zone=${zoneKey}, domain=${domain}）`);
    }
    get isRemote() {
        return this.driver === 'qiniu';
    }
    get driverName() {
        return this.driver;
    }
    buildKey(originalName, ext) {
        const d = new Date();
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const name = `${Date.now()}-${(0, crypto_1.randomUUID)().slice(0, 8)}${ext || '.jpg'}`;
        if (!this.isRemote)
            return name;
        const parts = [this.prefix, String(yyyy), mm, name].filter(Boolean);
        return parts.join('/');
    }
    async upload(buffer, originalName, mime = 'image/jpeg') {
        const ext = ((0, path_1.extname)(originalName) || '.jpg').toLowerCase();
        const key = this.buildKey(originalName, ext);
        if (!this.isRemote) {
            const abs = (0, path_1.join)(this.uploadsDir, key);
            (0, fs_1.writeFileSync)(abs, buffer);
            return { key, url: this.localUrl(key), size: buffer.byteLength };
        }
        await this.putObject(key, buffer, mime);
        return { key, url: this.remoteUrl(key), size: buffer.byteLength };
    }
    async remove(key) {
        if (!key || key.includes('..'))
            return false;
        if (!this.isRemote) {
            const abs = (0, path_1.join)(this.uploadsDir, key);
            if (!(0, fs_1.existsSync)(abs))
                return false;
            (0, fs_1.unlinkSync)(abs);
            return true;
        }
        return new Promise((resolve) => {
            this.bucketManager.delete(this.bucket, key, (err, _body, info) => {
                if (err) {
                    if (info?.statusCode === 612)
                        return resolve(false);
                    this.logger.error(`七牛删除失败 ${key}: ${err.message || err}`);
                    return resolve(false);
                }
                resolve(true);
            });
        });
    }
    resolveUrl(keyOrUrl) {
        if (!keyOrUrl)
            return '';
        if (/^https?:\/\//i.test(keyOrUrl))
            return keyOrUrl;
        if (keyOrUrl.startsWith('/uploads/'))
            return this.localUrl(keyOrUrl.slice('/uploads/'.length));
        return this.isRemote ? this.remoteUrl(keyOrUrl) : this.localUrl(keyOrUrl);
    }
    keyFromUrl(url) {
        if (!url)
            return '';
        if (this.isRemote && this.domain && url.startsWith(this.domain + '/')) {
            return url.slice(this.domain.length + 1).split('?')[0];
        }
        const local = url.match(/\/uploads\/([^/?#]+)$/);
        if (local)
            return local[1];
        return '';
    }
    localUrl(filename) {
        const base = this.config.get('PUBLIC_BASE_URL', 'http://localhost:3000').replace(/\/$/, '');
        return `${base}/uploads/${filename}`;
    }
    remoteUrl(key) {
        return `${this.domain}/${key}`;
    }
    async putObject(key, buffer, mime) {
        const token = this.uploadToken(key);
        const uploader = new this.qiniu.form_up.FormUploader(this.conf);
        const putExtra = new this.qiniu.form_up.PutExtra();
        putExtra.mimeType = mime;
        putExtra.fname = key.split('/').pop();
        const { Readable } = await Promise.resolve().then(() => __importStar(require('stream')));
        const stream = Readable.from(buffer);
        await new Promise((resolve, reject) => {
            uploader.putStream(token, key, stream, putExtra, (err, body, info) => {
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
    uploadToken(key) {
        const putPolicy = new this.qiniu.rs.PutPolicy({ scope: `${this.bucket}:${key}` });
        return putPolicy.uploadToken(this.mac);
    }
    async selfTest() {
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
        try {
            const f = await this.upload(png, 'storage-check.png', 'image/png');
            const res = await fetch(f.url, { method: 'HEAD' });
            await this.remove(f.key);
            if (!res.ok)
                return { ok: false, driver: this.driver, url: f.url, error: `上传成功但访问返回 ${res.status}，检查域名/空间权限` };
            return { ok: true, driver: this.driver, url: f.url };
        }
        catch (e) {
            return { ok: false, driver: this.driver, error: e?.message || String(e) };
        }
    }
};
exports.StorageService = StorageService;
exports.StorageService = StorageService = StorageService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], StorageService);
//# sourceMappingURL=storage.service.js.map