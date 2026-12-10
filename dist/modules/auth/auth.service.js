"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../../prisma/prisma.service");
const token_util_1 = require("../../common/auth/token.util");
const wechat_service_1 = require("../../common/wechat/wechat.service");
let AuthService = AuthService_1 = class AuthService {
    prisma;
    config;
    wechat;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(prisma, config, wechat) {
        this.prisma = prisma;
        this.config = config;
        this.wechat = wechat;
    }
    async loginByPhone(code, phoneCode, mockPhone) {
        const mock = this.isMock();
        const openid = await this.resolveOpenid(code);
        const phone = await this.resolvePhone(phoneCode, mockPhone);
        const user = await this.upsertUserWithPhone(openid, phone);
        return { token: (0, token_util_1.signToken)(user.id), user, isNew: false, mock };
    }
    async bindPhone(userId, phoneCode, mockPhone) {
        const phone = await this.resolvePhone(phoneCode, mockPhone);
        const owner = await this.prisma.user.findUnique({ where: { phone } });
        if (owner && owner.id !== userId) {
            throw new common_1.BadRequestException('该手机号已绑定其他账号');
        }
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { phone, phoneBoundAt: new Date() },
        });
        return { user, mock: this.isMock() };
    }
    async login(code) {
        const openid = await this.resolveOpenid(code);
        let user = await this.prisma.user.findUnique({ where: { openid } });
        let isNew = false;
        if (!user) {
            user = await this.prisma.user.create({
                data: { openid, nickname: `旅行者${Math.floor(1000 + Math.random() * 9000)}` },
            });
            isNew = true;
        }
        return { token: (0, token_util_1.signToken)(user.id), user, isNew };
    }
    isMock() {
        const appid = this.config.get('WX_APPID');
        const secret = this.config.get('WX_SECRET');
        const mock = this.config.get('WX_MOCK_LOGIN', 'true') === 'true';
        return mock || !appid || !secret;
    }
    async upsertUserWithPhone(openid, phone) {
        const byOpenid = await this.prisma.user.findUnique({ where: { openid } });
        const byPhone = await this.prisma.user.findUnique({ where: { phone } });
        if (byPhone && byOpenid && byPhone.id !== byOpenid.id) {
            await this.mergeUser(byOpenid.id, byPhone.id);
            return this.prisma.user.update({
                where: { id: byPhone.id },
                data: { openid, phone, phoneBoundAt: new Date() },
            });
        }
        if (byPhone && !byOpenid) {
            return this.prisma.user.update({
                where: { id: byPhone.id },
                data: { openid, phone, phoneBoundAt: new Date() },
            });
        }
        if (byOpenid) {
            return this.prisma.user.update({
                where: { id: byOpenid.id },
                data: { phone, phoneBoundAt: new Date() },
            });
        }
        return this.prisma.user.create({
            data: {
                openid,
                phone,
                phoneBoundAt: new Date(),
                nickname: `旅行者${phone.slice(-4)}`,
            },
        });
    }
    async mergeUser(fromId, toId) {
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
            }
            else {
                await this.prisma.shareLike.update({ where: { id: l.id }, data: { userId: toId } });
            }
        }
        await this.prisma.user.delete({ where: { id: fromId } });
        this.logger.log(`账号合并完成: ${fromId} -> ${toId}`);
    }
    async resolveOpenid(code) {
        if (this.isMock()) {
            this.logger.warn('未配置微信 AppID/Secret，使用 Mock 登录');
            return `mock_${code}`.slice(0, 64);
        }
        const appid = this.config.get('WX_APPID');
        const secret = this.config.get('WX_SECRET');
        const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}` +
            `&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
        const res = await fetch(url);
        const data = (await res.json());
        if (!data.openid || data.errcode) {
            this.logger.error(`微信登录失败: ${JSON.stringify(data)}`);
            throw new common_1.UnauthorizedException(data.errmsg || '微信登录失败');
        }
        return data.openid;
    }
    async resolvePhone(phoneCode, mockPhone) {
        if (this.isMock()) {
            if (mockPhone && /^1[3-9]\d{9}$/.test(mockPhone))
                return mockPhone;
            const hash = Array.from(phoneCode || 'demo').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 10000, 7);
            return `139${String(hash).padStart(4, '0')}${String(hash).padStart(4, '0')}`.slice(0, 11);
        }
        if (!phoneCode)
            throw new common_1.BadRequestException('缺少手机号授权 code');
        const token = await this.wechat.getAccessToken();
        const res = await fetch(`https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: phoneCode }),
        });
        const data = (await res.json());
        if (data.errcode === 40001 || data.errcode === 42001) {
            this.wechat.invalidateToken();
        }
        if (data.errcode || !data.phone_info) {
            this.logger.error(`获取手机号失败: ${JSON.stringify(data)}`);
            throw new common_1.BadRequestException(data.errmsg || '手机号获取失败，请重试');
        }
        return data.phone_info.purePhoneNumber || data.phone_info.phoneNumber || '';
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService,
        wechat_service_1.WechatService])
], AuthService);
//# sourceMappingURL=auth.service.js.map