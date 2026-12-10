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
var WechatService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WechatService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const LABEL_TEXT = {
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
let WechatService = WechatService_1 = class WechatService {
    config;
    logger = new common_1.Logger(WechatService_1.name);
    tokenCache = null;
    constructor(config) {
        this.config = config;
    }
    isMock() {
        const appid = this.config.get('WX_APPID');
        const secret = this.config.get('WX_SECRET');
        const mock = this.config.get('WX_MOCK_LOGIN', 'true') === 'true';
        return mock || !appid || !secret;
    }
    isSecCheckEnabled() {
        return this.config.get('WX_CONTENT_SECURITY', 'true') !== 'false';
    }
    async getAccessToken() {
        const now = Date.now();
        if (this.tokenCache && this.tokenCache.expireAt > now) {
            return this.tokenCache.token;
        }
        const appid = this.config.get('WX_APPID');
        const secret = this.config.get('WX_SECRET');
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
        const data = (await res.json());
        if (!data.access_token) {
            this.logger.error(`获取 access_token 失败: ${JSON.stringify(data)}`);
            throw new common_1.BadRequestException('微信服务暂不可用，请稍后重试');
        }
        const ttl = Math.max(60, (data.expires_in || 7200) - 300);
        this.tokenCache = { token: data.access_token, expireAt: now + ttl * 1000 };
        return data.access_token;
    }
    invalidateToken() {
        this.tokenCache = null;
    }
    async checkText(content, openid, scene = 2) {
        const text = (content || '').trim();
        if (!text)
            return { pass: true };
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
        const data = (await res.json());
        if (data.errcode === 40001 || data.errcode === 42001) {
            this.invalidateToken();
        }
        if (data.errcode === 87014) {
            return { pass: false, label: '违规内容', suggest: 'risky' };
        }
        if (data.errcode) {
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
    async checkImage(absPath) {
        if (this.isMock() || !this.isSecCheckEnabled())
            return { pass: true, mock: true };
        try {
            const { readFile } = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            const buf = await readFile(absPath);
            return this.checkImageBuffer(buf, absPath);
        }
        catch (e) {
            this.logger.error(`图片机审失败: ${e?.message}`);
            return { pass: true };
        }
    }
    async checkImageBuffer(buf, label = 'upload') {
        if (this.isMock() || !this.isSecCheckEnabled())
            return { pass: true, mock: true };
        if (buf.byteLength > 1024 * 1024) {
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
            const data = (await res.json());
            if (data.errcode === 40001 || data.errcode === 42001)
                this.invalidateToken();
            if (data.errcode === 87014)
                return { pass: false, label: '图片违规', suggest: 'risky' };
            if (data.errcode && data.errcode !== 0) {
                this.logger.error(`图片机审异常: ${JSON.stringify(data)}`);
                return { pass: true };
            }
            return { pass: true, label: '正常' };
        }
        catch (e) {
            this.logger.error(`图片机审失败: ${e?.message}`);
            return { pass: true };
        }
    }
    async assertTextSafe(content, openid, scene = 2, field = '内容') {
        const r = await this.checkText(content, openid, scene);
        if (!r.pass) {
            throw new common_1.BadRequestException(`${field}含${r.label}信息，请修改后再提交`);
        }
        return r;
    }
};
exports.WechatService = WechatService;
exports.WechatService = WechatService = WechatService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], WechatService);
//# sourceMappingURL=wechat.service.js.map