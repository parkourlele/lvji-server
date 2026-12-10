import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { distanceKm } from '../../common/utils/geo.util';

@Injectable()
export class CityService {
  constructor(private readonly prisma: PrismaService) {}

  /** 城市列表：支持关键词（中文/拼音）过滤、热门过滤 */
  async list(params: { keyword?: string; hot?: boolean; withSpotCount?: boolean }) {
    const { keyword, hot, withSpotCount } = params;
    const where: any = {};
    if (keyword) {
      where.OR = [{ name: { contains: keyword } }, { pinyin: { contains: keyword } }];
    }
    if (hot) where.isHot = true;

    const cities = await this.prisma.city.findMany({
      where,
      orderBy: [{ isHot: 'desc' }, { heat: 'desc' }, { id: 'asc' }],
      include: withSpotCount ? { _count: { select: { spots: { where: { status: 1 } } } } } : undefined,
    });

    return cities.map((c) => ({
      ...c,
      spotCount: (c as any)._count?.spots ?? undefined,
      _count: undefined,
    }));
  }

  /** 热门城市 */
  hotCities(limit = 12) {
    return this.list({ hot: true }).then((list) => list.slice(0, limit));
  }

  /** 根据经纬度找最近的城市（含距离） */
  async nearest(lat?: number, lng?: number) {
    const cities = await this.prisma.city.findMany();
    if (!cities.length) return null;
    if (lat == null || lng == null) {
      const top = cities.sort((a, b) => b.heat - a.heat)[0];
      return { city: top, distanceKm: null };
    }

    let best = cities[0];
    let bestKm = Number.MAX_SAFE_INTEGER;
    for (const city of cities) {
      const km = distanceKm(lat, lng, city.lat, city.lng);
      if (km < bestKm) {
        bestKm = km;
        best = city;
      }
    }
    return { city: best, distanceKm: Number(bestKm.toFixed(1)) };
  }
}
