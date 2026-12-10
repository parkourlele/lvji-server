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
exports.SpotService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const geo_util_1 = require("../../common/utils/geo.util");
function shapeSpot(spot, origin) {
    if (!spot)
        return spot;
    const distance = origin?.lat != null && origin?.lng != null
        ? (0, geo_util_1.distanceKm)(origin.lat, origin.lng, spot.lat, spot.lng)
        : undefined;
    return {
        ...spot,
        images: safeParseArray(spot.images),
        tags: safeParseArray(spot.tags),
        distanceKm: distance != null ? Number(distance.toFixed(1)) : undefined,
        distanceText: distance != null ? (0, geo_util_1.formatDistance)(distance) : undefined,
    };
}
function safeParseArray(value) {
    if (!value)
        return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
let SpotService = class SpotService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(query) {
        const { page, pageSize, cityId, keyword, category, level, sort = 'heat' } = query;
        const where = { status: 1 };
        if (cityId)
            where.cityId = cityId;
        if (category)
            where.category = category;
        if (level)
            where.level = level;
        if (keyword) {
            where.OR = [
                { name: { contains: keyword } },
                { address: { contains: keyword } },
                { tags: { contains: keyword } },
            ];
        }
        const [total, list] = await this.prisma.$transaction([
            this.prisma.scenicSpot.count({ where }),
            this.prisma.scenicSpot.findMany({
                where,
                include: { city: { select: { id: true, name: true, province: true } } },
                orderBy: sort === 'new' ? [{ createdAt: 'desc' }] : [{ heat: 'desc' }, { createdAt: 'desc' }],
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
        ]);
        return { total, page, pageSize, list: list.map((s) => shapeSpot(s)) };
    }
    async recommend(dto) {
        const limit = dto.limit ?? 10;
        let origin;
        let cityName;
        if (dto.cityId) {
            const city = await this.prisma.city.findUnique({ where: { id: dto.cityId } });
            if (!city)
                throw new common_1.NotFoundException('城市不存在');
            cityName = city.name;
            const list = await this.prisma.scenicSpot.findMany({
                where: { cityId: dto.cityId, status: 1 },
                include: { city: { select: { name: true } } },
                orderBy: [{ heat: 'desc' }],
                take: limit,
            });
            return { mode: 'city', cityName, list: list.map((s) => shapeSpot(s)) };
        }
        if (dto.lat != null && dto.lng != null) {
            const candidates = await this.prisma.scenicSpot.findMany({
                where: { status: 1 },
                include: { city: { select: { name: true } } },
                orderBy: { heat: 'desc' },
                take: 200,
            });
            origin = { lat: dto.lat, lng: dto.lng };
            const scored = candidates
                .map((s) => {
                const km = (0, geo_util_1.distanceKm)(dto.lat, dto.lng, s.lat, s.lng);
                const score = (s.heat + 20) / Math.pow(km + 10, 0.65);
                return { spot: s, km, score };
            })
                .filter((x) => x.km <= 500)
                .sort((a, b) => b.score - a.score)
                .slice(0, limit);
            return {
                mode: 'nearby',
                list: scored.map((x) => shapeSpot(x.spot, origin)),
            };
        }
        const list = await this.prisma.scenicSpot.findMany({
            where: { status: 1 },
            include: { city: { select: { name: true } } },
            orderBy: [{ heat: 'desc' }],
            take: limit,
        });
        return { mode: 'hot', list: list.map((s) => shapeSpot(s)) };
    }
    async hot(limit = 10) {
        const list = await this.prisma.scenicSpot.findMany({
            where: { status: 1 },
            include: { city: { select: { name: true } } },
            orderBy: [{ heat: 'desc' }],
            take: limit,
        });
        return list.map((s) => shapeSpot(s));
    }
    async detail(id) {
        const spot = await this.prisma.scenicSpot.findUnique({
            where: { id },
            include: { city: { select: { id: true, name: true, province: true, lat: true, lng: true } } },
        });
        if (!spot || spot.status !== 1)
            throw new common_1.NotFoundException('景点不存在或已下线');
        const updated = await this.prisma.scenicSpot.update({
            where: { id },
            data: { viewCount: { increment: 1 }, heat: { increment: 1 } },
        });
        return shapeSpot({ ...spot, viewCount: updated.viewCount, heat: updated.heat });
    }
};
exports.SpotService = SpotService;
exports.SpotService = SpotService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SpotService);
//# sourceMappingURL=spot.service.js.map