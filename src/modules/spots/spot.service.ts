import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { distanceKm, formatDistance } from '../../common/utils/geo.util';
import { QuerySpotDto, RecommendDto } from './dto/query-spot.dto';

/** 把 DB 里的 JSON 字符串字段还原成数组，并补上距离等展示字段 */
function shapeSpot(spot: any, origin?: { lat?: number; lng?: number }) {
  if (!spot) return spot;
  const distance =
    origin?.lat != null && origin?.lng != null
      ? distanceKm(origin.lat, origin.lng, spot.lat, spot.lng)
      : undefined;

  return {
    ...spot,
    images: safeParseArray(spot.images),
    tags: safeParseArray(spot.tags),
    distanceKm: distance != null ? Number(distance.toFixed(1)) : undefined,
    distanceText: distance != null ? formatDistance(distance) : undefined,
  };
}

function safeParseArray(value?: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

@Injectable()
export class SpotService {
  constructor(private readonly prisma: PrismaService) {}

  /** 列表：按城市筛选 / 关键词 / 分类 / 等级 / 排序 */
  async list(query: QuerySpotDto) {
    const { page, pageSize, cityId, keyword, category, level, sort = 'heat' } = query;
    const where: any = { status: 1 };
    if (cityId) where.cityId = cityId;
    if (category) where.category = category;
    if (level) where.level = level;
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

  /**
   * 推荐：
   * 1) 指定城市 -> 该城热门景点
   * 2) 有定位 -> 周边（按距离加权 + 热度加权综合排序）
   * 3) 都没有 -> 全国热门
   */
  async recommend(dto: RecommendDto) {
    const limit = dto.limit ?? 10;
    let origin: { lat?: number; lng?: number } | undefined;
    let cityName: string | undefined;

    if (dto.cityId) {
      const city = await this.prisma.city.findUnique({ where: { id: dto.cityId } });
      if (!city) throw new NotFoundException('城市不存在');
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
      // 周边 500km 内取 60 条候选，再按 综合分 = 热度/距离 排序，保证"近且好玩"
      const candidates = await this.prisma.scenicSpot.findMany({
        where: { status: 1 },
        include: { city: { select: { name: true } } },
        orderBy: { heat: 'desc' },
        take: 200,
      });
      origin = { lat: dto.lat, lng: dto.lng };
      const scored = candidates
        .map((s) => {
          const km = distanceKm(dto.lat!, dto.lng!, s.lat, s.lng);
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

  /** 热门榜 */
  async hot(limit = 10) {
    const list = await this.prisma.scenicSpot.findMany({
      where: { status: 1 },
      include: { city: { select: { name: true } } },
      orderBy: [{ heat: 'desc' }],
      take: limit,
    });
    return list.map((s) => shapeSpot(s));
  }

  /** 详情：同时累加浏览量与热度 */
  async detail(id: number) {
    const spot = await this.prisma.scenicSpot.findUnique({
      where: { id },
      include: { city: { select: { id: true, name: true, province: true, lat: true, lng: true } } },
    });
    if (!spot || spot.status !== 1) throw new NotFoundException('景点不存在或已下线');

    const updated = await this.prisma.scenicSpot.update({
      where: { id },
      data: { viewCount: { increment: 1 }, heat: { increment: 1 } },
    });

    return shapeSpot({ ...spot, viewCount: updated.viewCount, heat: updated.heat });
  }
}
