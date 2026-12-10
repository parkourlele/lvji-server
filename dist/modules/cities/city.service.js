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
exports.CityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const geo_util_1 = require("../../common/utils/geo.util");
let CityService = class CityService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(params) {
        const { keyword, hot, withSpotCount } = params;
        const where = {};
        if (keyword) {
            where.OR = [{ name: { contains: keyword } }, { pinyin: { contains: keyword } }];
        }
        if (hot)
            where.isHot = true;
        const cities = await this.prisma.city.findMany({
            where,
            orderBy: [{ isHot: 'desc' }, { heat: 'desc' }, { id: 'asc' }],
            include: withSpotCount ? { _count: { select: { spots: { where: { status: 1 } } } } } : undefined,
        });
        return cities.map((c) => ({
            ...c,
            spotCount: c._count?.spots ?? undefined,
            _count: undefined,
        }));
    }
    hotCities(limit = 12) {
        return this.list({ hot: true }).then((list) => list.slice(0, limit));
    }
    async nearest(lat, lng) {
        const cities = await this.prisma.city.findMany();
        if (!cities.length)
            return null;
        if (lat == null || lng == null) {
            const top = cities.sort((a, b) => b.heat - a.heat)[0];
            return { city: top, distanceKm: null };
        }
        let best = cities[0];
        let bestKm = Number.MAX_SAFE_INTEGER;
        for (const city of cities) {
            const km = (0, geo_util_1.distanceKm)(lat, lng, city.lat, city.lng);
            if (km < bestKm) {
                bestKm = km;
                best = city;
            }
        }
        return { city: best, distanceKm: Number(bestKm.toFixed(1)) };
    }
};
exports.CityService = CityService;
exports.CityService = CityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CityService);
//# sourceMappingURL=city.service.js.map