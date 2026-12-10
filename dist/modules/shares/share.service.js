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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShareService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const path_1 = require("path");
const prisma_service_1 = require("../../prisma/prisma.service");
const wechat_service_1 = require("../../common/wechat/wechat.service");
function calcHeat(likeCount, createdAt) {
    const hours = (Date.now() - createdAt.getTime()) / 36e5;
    const fresh = Math.max(0, 40 - hours * 1.5);
    return Math.round(likeCount * 3 + fresh);
}
function shapeShare(share, liked = false) {
    return {
        ...share,
        images: safeArray(share.images),
        liked,
    };
}
function safeArray(v) {
    if (!v)
        return [];
    try {
        const parsed = JSON.parse(v);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
let ShareService = class ShareService {
    prisma;
    wechat;
    config;
    constructor(prisma, wechat, config) {
        this.prisma = prisma;
        this.wechat = wechat;
        this.config = config;
    }
    async list(query, userId) {
        const { page, pageSize, spotId, sort = 'hot' } = query;
        const where = { status: 1 };
        if (spotId)
            where.spotId = spotId;
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.share.count({ where }),
            this.prisma.share.findMany({
                where,
                include: {
                    user: { select: { id: true, nickname: true, avatar: true } },
                    spot: { select: { id: true, name: true, cover: true } },
                },
                orderBy: sort === 'new' ? [{ createdAt: 'desc' }] : [{ heat: 'desc' }, { createdAt: 'desc' }],
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
        ]);
        const likedSet = await this.getLikedSet(rows.map((r) => r.id), userId);
        return {
            total,
            page,
            pageSize,
            list: rows.map((r) => shapeShare(r, likedSet.has(r.id))),
        };
    }
    async create(userId, dto) {
        const spot = await this.prisma.scenicSpot.findUnique({ where: { id: dto.spotId } });
        if (!spot || spot.status !== 1)
            throw new common_1.NotFoundException('景点不存在或已下线');
        await this.assertContentSafe(userId, dto.content.trim(), dto.images ?? []);
        const share = await this.prisma.share.create({
            data: {
                spotId: dto.spotId,
                userId,
                content: dto.content.trim(),
                images: JSON.stringify(dto.images ?? []),
                heat: 40,
            },
            include: { user: { select: { id: true, nickname: true, avatar: true } } },
        });
        await this.prisma.scenicSpot.update({
            where: { id: dto.spotId },
            data: { shareCount: { increment: 1 }, heat: { increment: 8 } },
        });
        return shapeShare(share, false);
    }
    async toggleLike(shareId, userId) {
        const share = await this.prisma.share.findUnique({ where: { id: shareId } });
        if (!share || share.status !== 1)
            throw new common_1.NotFoundException('分享不存在或已删除');
        const existing = await this.prisma.shareLike.findUnique({
            where: { shareId_userId: { shareId, userId } },
        });
        let liked;
        if (existing) {
            await this.prisma.$transaction([
                this.prisma.shareLike.delete({ where: { id: existing.id } }),
                this.prisma.share.update({
                    where: { id: shareId },
                    data: { likeCount: { decrement: 1 } },
                }),
            ]);
            liked = false;
        }
        else {
            await this.prisma.$transaction([
                this.prisma.shareLike.create({ data: { shareId, userId } }),
                this.prisma.share.update({
                    where: { id: shareId },
                    data: { likeCount: { increment: 1 } },
                }),
            ]);
            liked = true;
        }
        const fresh = await this.prisma.share.findUnique({ where: { id: shareId } });
        const heat = calcHeat(Math.max(0, fresh.likeCount), fresh.createdAt);
        await this.prisma.share.update({ where: { id: shareId }, data: { heat } });
        return { liked, likeCount: Math.max(0, fresh.likeCount) };
    }
    async mine(userId, query) {
        const { page, pageSize } = query;
        const where = { userId, status: 1 };
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.share.count({ where }),
            this.prisma.share.findMany({
                where,
                include: { spot: { select: { id: true, name: true, cover: true } } },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
        ]);
        return { total, page, pageSize, list: rows.map((r) => shapeShare(r)) };
    }
    async remove(shareId, userId) {
        const share = await this.prisma.share.findUnique({ where: { id: shareId } });
        if (!share)
            throw new common_1.NotFoundException('分享不存在');
        if (share.userId !== userId)
            throw new common_1.ForbiddenException('只能删除自己的分享');
        await this.prisma.$transaction([
            this.prisma.share.update({ where: { id: shareId }, data: { status: 0 } }),
            this.prisma.scenicSpot.update({
                where: { id: share.spotId },
                data: { shareCount: { decrement: 1 } },
            }),
        ]);
        return { id: shareId, deleted: true };
    }
    async assertContentSafe(userId, content, images) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { openid: true },
        });
        await this.wechat.assertTextSafe(content, user?.openid, 2, '分享内容');
        if (!images.length || this.wechat.isMock())
            return;
        const base = this.config.get('PUBLIC_BASE_URL', '').replace(/\/$/, '');
        for (const url of images) {
            if (!base || !url.startsWith(`${base}/uploads/`))
                continue;
            const filename = url.slice(`${base}/uploads/`.length);
            if (filename.includes('/') || filename.includes('..'))
                continue;
            const result = await this.wechat.checkImage((0, path_1.join)(process.cwd(), 'uploads', filename));
            if (!result.pass) {
                throw new common_1.BadRequestException('上传的图片含有违规信息，请更换后再发布');
            }
        }
    }
    async getLikedSet(shareIds, userId) {
        if (!userId || !shareIds.length)
            return new Set();
        const likes = await this.prisma.shareLike.findMany({
            where: { userId, shareId: { in: shareIds } },
            select: { shareId: true },
        });
        return new Set(likes.map((l) => l.shareId));
    }
};
exports.ShareService = ShareService;
exports.ShareService = ShareService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        wechat_service_1.WechatService,
        config_1.ConfigService])
], ShareService);
//# sourceMappingURL=share.service.js.map