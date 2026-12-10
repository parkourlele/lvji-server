import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { checkPassword, hashPassword, signAdminToken } from '../../common/auth/token.util';
import {
  AdminLoginDto,
  ChangePasswordDto,
  CreateCityDto,
  CreateSpotDto,
  ImportSpotsDto,
  QueryCityAdminDto,
  QueryShareAdminDto,
  QuerySpotAdminDto,
  QueryUserAdminDto,
  UpdateCityDto,
  UpdateSpotDto,
} from './dto/admin.dto';

const parseArray = (value?: string | null): string[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const toJsonArray = (value?: string[] | null): string => JSON.stringify(value || []);

/** 标签既支持「红墙;银杏」这种字符串，也支持数组 */
const parseTags = (value?: string | string[] | null): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((t) => String(t).trim()).filter(Boolean);
  return String(value)
    .split(/[;；,，、|]/)
    .map((t) => t.trim())
    .filter(Boolean);
};

@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** 首次启动自动创建默认管理员，避免拿到系统进不去 */
  async onModuleInit() {
    const count = await this.prisma.adminUser.count();
    if (count > 0) return;

    const username = this.config.get<string>('ADMIN_USERNAME', 'admin');
    const password = this.config.get<string>('ADMIN_PASSWORD', 'admin123');
    await this.prisma.adminUser.create({
      data: {
        username,
        password: hashPassword(password),
        nickname: '超级管理员',
        role: 'admin',
      },
    });
    this.logger.warn(`已创建默认管理员：${username} / ${password}（请尽快登录后修改密码）`);
  }

  /* ==================== 登录与账号 ==================== */

  async login(dto: AdminLoginDto) {
    const admin = await this.prisma.adminUser.findUnique({ where: { username: dto.username } });
    if (!admin || !checkPassword(dto.password, admin.password)) {
      throw new UnauthorizedException('账号或密码错误');
    }
    if (admin.status !== 1) throw new UnauthorizedException('账号已被禁用');

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      token: signAdminToken(admin.id),
      admin: this.safeAdmin(admin),
    };
  }

  async profile(adminId: number) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin) throw new UnauthorizedException('账号不存在');
    return this.safeAdmin(admin);
  }

  async changePassword(adminId: number, dto: ChangePasswordDto) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin) throw new UnauthorizedException('账号不存在');
    if (!checkPassword(dto.oldPassword, admin.password)) {
      throw new BadRequestException('原密码不正确');
    }
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { password: hashPassword(dto.newPassword) },
    });
    return { success: true };
  }

  /** 去掉密码字段再返回 */
  private safeAdmin(admin: any) {
    const { password, ...rest } = admin;
    return rest;
  }

  /* ==================== 数据看板 ==================== */

  async stats(days = 7) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      spotTotal,
      spotOnline,
      cityTotal,
      userTotal,
      shareTotal,
      shareToday,
      userToday,
      likeTotal,
      recentShares,
      topSpots,
      cityTop,
      shareInRange,
      spotInRange,
    ] = await Promise.all([
      this.prisma.scenicSpot.count(),
      this.prisma.scenicSpot.count({ where: { status: 1 } }),
      this.prisma.city.count(),
      this.prisma.user.count(),
      this.prisma.share.count({ where: { status: 1 } }),
      this.prisma.share.count({ where: { createdAt: { gte: todayStart }, status: 1 } }),
      this.prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.shareLike.count(),
      this.prisma.share.findMany({
        where: { status: 1 },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          spot: { select: { id: true, name: true } },
          user: { select: { id: true, nickname: true } },
        },
      }),
      this.prisma.scenicSpot.findMany({
        orderBy: [{ heat: 'desc' }],
        take: 8,
        include: { city: { select: { name: true } } },
      }),
      this.prisma.city.findMany({
        orderBy: [{ heat: 'desc' }],
        take: 8,
        include: { _count: { select: { spots: true } } },
      }),
      this.prisma.share.findMany({
        where: { createdAt: { gte: start } },
        select: { createdAt: true },
      }),
      this.prisma.scenicSpot.findMany({
        where: { createdAt: { gte: start } },
        select: { createdAt: true },
      }),
    ]);

    // 按天聚合成趋势（SQLite 不支持按日期分组，这里在内存里分桶）
    const trend: { date: string; shares: number; spots: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      trend.push({ date: key, shares: 0, spots: 0 });
    }
    const keyOf = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const index = new Map(trend.map((t, i) => [t.date, i]));
    shareInRange.forEach((s) => {
      const i = index.get(keyOf(new Date(s.createdAt)));
      if (i != null) trend[i].shares += 1;
    });
    spotInRange.forEach((s) => {
      const i = index.get(keyOf(new Date(s.createdAt)));
      if (i != null) trend[i].spots += 1;
    });

    return {
      overview: {
        spotTotal,
        spotOnline,
        spotOffline: spotTotal - spotOnline,
        cityTotal,
        userTotal,
        shareTotal,
        shareToday,
        userToday,
        likeTotal,
      },
      trend,
      topSpots: topSpots.map((s) => ({
        id: s.id,
        name: s.name,
        cityName: s.city?.name,
        heat: s.heat,
        viewCount: s.viewCount,
        shareCount: s.shareCount,
      })),
      cityTop: cityTop.map((c) => ({
        id: c.id,
        name: c.name,
        province: c.province,
        heat: c.heat,
        spotCount: c._count.spots,
      })),
      recentShares: recentShares.map((s) => ({
        id: s.id,
        content: s.content,
        spotName: s.spot?.name,
        spotId: s.spot?.id,
        nickname: s.user?.nickname,
        likeCount: s.likeCount,
        status: s.status,
        createdAt: s.createdAt,
      })),
    };
  }

  /* ==================== 城市管理 ==================== */

  async listCities(query: QueryCityAdminDto) {
    const { page, pageSize, keyword } = query;
    const where: any = {};
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { province: { contains: keyword } },
        { pinyin: { contains: keyword } },
      ];
    }

    const [total, list] = await this.prisma.$transaction([
      this.prisma.city.count({ where }),
      this.prisma.city.findMany({
        where,
        include: { _count: { select: { spots: true } } },
        orderBy: [{ isHot: 'desc' }, { heat: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      list: list.map((c) => ({ ...c, spotCount: c._count.spots })),
    };
  }

  /** 下拉选项：城市精简列表，一次给全 */
  async cityOptions() {
    const list = await this.prisma.city.findMany({
      select: { id: true, name: true, province: true },
      orderBy: [{ isHot: 'desc' }, { name: 'asc' }],
    });
    return list;
  }

  async createCity(dto: CreateCityDto) {
    const exists = await this.prisma.city.findUnique({ where: { code: dto.code } });
    if (exists) throw new ConflictException(`城市代码 ${dto.code} 已存在`);
    return this.prisma.city.create({ data: { ...dto } });
  }

  async updateCity(id: number, dto: UpdateCityDto) {
    const city = await this.prisma.city.findUnique({ where: { id } });
    if (!city) throw new NotFoundException('城市不存在');
    if (dto.code && dto.code !== city.code) {
      const dup = await this.prisma.city.findUnique({ where: { code: dto.code } });
      if (dup) throw new ConflictException(`城市代码 ${dto.code} 已存在`);
    }
    return this.prisma.city.update({ where: { id }, data: { ...dto } });
  }

  async removeCity(id: number) {
    const city = await this.prisma.city.findUnique({
      where: { id },
      include: { _count: { select: { spots: true } } },
    });
    if (!city) throw new NotFoundException('城市不存在');
    if (city._count.spots > 0) {
      throw new BadRequestException(`该城市下还有 ${city._count.spots} 个景点，请先删除或转移景点`);
    }
    await this.prisma.city.delete({ where: { id } });
    return { success: true };
  }

  /* ==================== 景点管理 ==================== */

  async listSpots(query: QuerySpotAdminDto) {
    const { page, pageSize, keyword, cityId, category, status, sort = 'heat' } = query;
    const where: any = {};
    if (cityId) where.cityId = cityId;
    if (category) where.category = category;
    if (status === 0 || status === 1) where.status = status;
    if (keyword) {
      where.OR = [{ name: { contains: keyword } }, { address: { contains: keyword } }];
    }

    const orderBy: any[] =
      sort === 'new'
        ? [{ createdAt: 'desc' }]
        : sort === 'view'
          ? [{ viewCount: 'desc' }]
          : [{ heat: 'desc' }, { createdAt: 'desc' }];

    const [total, list] = await this.prisma.$transaction([
      this.prisma.scenicSpot.count({ where }),
      this.prisma.scenicSpot.findMany({
        where,
        include: { city: { select: { id: true, name: true, province: true } } },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      list: list.map((s) => ({
        ...s,
        images: parseArray(s.images),
        tags: parseArray(s.tags),
      })),
    };
  }

  async getSpot(id: number) {
    const spot = await this.prisma.scenicSpot.findUnique({
      where: { id },
      include: { city: { select: { id: true, name: true, province: true } } },
    });
    if (!spot) throw new NotFoundException('景点不存在');
    return { ...spot, images: parseArray(spot.images), tags: parseArray(spot.tags) };
  }

  async createSpot(dto: CreateSpotDto) {
    const city = await this.prisma.city.findUnique({ where: { id: dto.cityId } });
    if (!city) throw new BadRequestException('所属城市不存在');

    const { images, tags, ...rest } = dto;
    const spot = await this.prisma.scenicSpot.create({
      data: {
        ...rest,
        address: rest.address ?? '',
        intro: rest.intro ?? '',
        images: toJsonArray(images),
        tags: toJsonArray(tags),
      },
    });
    return { ...spot, images: parseArray(spot.images), tags: parseArray(spot.tags) };
  }

  async updateSpot(id: number, dto: UpdateSpotDto) {
    const spot = await this.prisma.scenicSpot.findUnique({ where: { id } });
    if (!spot) throw new NotFoundException('景点不存在');
    if (dto.cityId) {
      const city = await this.prisma.city.findUnique({ where: { id: dto.cityId } });
      if (!city) throw new BadRequestException('所属城市不存在');
    }

    const { images, tags, ...rest } = dto;
    const data: any = { ...rest };
    if (images !== undefined) data.images = toJsonArray(images);
    if (tags !== undefined) data.tags = toJsonArray(tags);

    const updated = await this.prisma.scenicSpot.update({ where: { id }, data });
    return { ...updated, images: parseArray(updated.images), tags: parseArray(updated.tags) };
  }

  async setSpotStatus(id: number, status: number) {
    const spot = await this.prisma.scenicSpot.findUnique({ where: { id } });
    if (!spot) throw new NotFoundException('景点不存在');
    await this.prisma.scenicSpot.update({ where: { id }, data: { status } });
    return { success: true, status };
  }

  /** 删除景点：连带软删该景点下的分享，避免留下孤儿数据 */
  async removeSpot(id: number) {
    const spot = await this.prisma.scenicSpot.findUnique({ where: { id } });
    if (!spot) throw new NotFoundException('景点不存在');

    await this.prisma.$transaction([
      this.prisma.share.updateMany({ where: { spotId: id }, data: { status: 0 } }),
      this.prisma.scenicSpot.delete({ where: { id } }),
    ]);
    return { success: true };
  }

  /* ==================== 景点批量导入 ==================== */

  /**
   * 批量导入景点（客户端解析 CSV/Excel 成 JSON 行后提交）
   * - 逐行校验，坏行不阻断其它行，最后统一返回错误清单
   * - 同名 + 同城视为重复：mode=skip 跳过，mode=update 覆盖
   * - dryRun=true 只校验不写库，前端用来做导入前预览
   */
  async importSpots(dto: ImportSpotsDto) {
    const rows = dto.rows || [];
    if (!rows.length) throw new BadRequestException('没有可导入的数据');
    const mode = dto.mode ?? 'skip';

    const cities = await this.prisma.city.findMany({ select: { id: true, name: true, code: true } });
    const byCode = new Map(cities.map((c) => [c.code, c]));
    // 「南京市」和「南京」都能匹配上
    const byName = new Map<string, (typeof cities)[number]>();
    cities.forEach((c) => {
      byName.set(c.name, c);
      byName.set(c.name.replace(/市$/, ''), c);
    });

    const errors: { row: number; name: string; message: string }[] = [];
    const preview: {
      row: number;
      name: string;
      cityName: string;
      category: string;
      level: string;
      heat: number;
      action: 'create' | 'update' | 'skip' | 'error';
      message?: string;
    }[] = [];

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const seen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i];
      const rowNo = i + 1;
      const name = String(raw?.name ?? '').trim();

      const fail = (message: string) => {
        errors.push({ row: rowNo, name, message });
        preview.push({
          row: rowNo,
          name,
          cityName: raw?.city ? String(raw.city) : '',
          category: '',
          level: '',
          heat: 0,
          action: 'error',
          message,
        });
      };

      if (!name) {
        fail('景点名称为空');
        continue;
      }

      const cityRaw = String(raw?.cityCode ?? '').trim();
      const cityNameRaw = String(raw?.city ?? '').trim();
      const city = (cityRaw && byCode.get(cityRaw)) || (cityNameRaw && byName.get(cityNameRaw));
      if (!city) {
        fail(`城市「${cityNameRaw || cityRaw}」不存在，请先在城市管理里添加`);
        continue;
      }

      const lat = Number(raw?.lat);
      const lng = Number(raw?.lng);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        fail('纬度缺失或不合法（-90 ~ 90 的数字）');
        continue;
      }
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        fail('经度缺失或不合法（-180 ~ 180 的数字）');
        continue;
      }

      const heatRaw = Number(raw?.heat);
      const heat = Number.isFinite(heatRaw) && heatRaw >= 0 ? Math.round(heatRaw) : 60;

      const key = `${city.id}::${name}`;
      if (seen.has(key)) {
        errors.push({ row: rowNo, name, message: '文件内重复（同名同城），已忽略' });
        skipped++;
        preview.push({ row: rowNo, name, cityName: city.name, category: '', level: '', heat, action: 'skip', message: '文件内重复' });
        continue;
      }
      seen.add(key);

      const exist = await this.prisma.scenicSpot.findFirst({
        where: { cityId: city.id, name },
        select: { id: true },
      });

      const cover = String(raw?.cover ?? '').trim();
      const tags = parseTags(raw?.tags);
      const data: any = {
        name,
        cityId: city.id,
        lat,
        lng,
        address: String(raw?.address ?? '').trim(),
        category: String(raw?.category ?? '').trim(),
        level: String(raw?.level ?? '').trim(),
        ticket: String(raw?.ticket ?? '').trim(),
        openTime: String(raw?.openTime ?? '').trim(),
        intro: String(raw?.intro ?? '').trim(),
        cover,
        images: toJsonArray(cover ? [cover] : []),
        tags: toJsonArray(tags),
        heat,
        status: raw?.status === 0 ? 0 : 1,
      };

      if (exist && mode === 'skip') {
        skipped++;
        preview.push({ row: rowNo, name, cityName: city.name, category: data.category, level: data.level, heat, action: 'skip', message: '已存在，跳过' });
        continue;
      }

      // 覆盖模式下没传封面就保留原封面，避免把已有图片刷掉
      if (exist && mode === 'update' && !cover) {
        delete data.cover;
        delete data.images;
      }

      if (dto.dryRun) {
        const action = exist ? 'update' : 'create';
        if (action === 'create') created++;
        else updated++;
        preview.push({ row: rowNo, name, cityName: city.name, category: data.category, level: data.level, heat, action });
        continue;
      }

      try {
        if (exist) {
          await this.prisma.scenicSpot.update({ where: { id: exist.id }, data });
          updated++;
          preview.push({ row: rowNo, name, cityName: city.name, category: data.category, level: data.level, heat, action: 'update' });
        } else {
          await this.prisma.scenicSpot.create({ data });
          created++;
          preview.push({ row: rowNo, name, cityName: city.name, category: data.category, level: data.level, heat, action: 'create' });
        }
      } catch (e: any) {
        errors.push({ row: rowNo, name, message: e?.message || '写入失败' });
        preview.push({ row: rowNo, name, cityName: city.name, category: data.category, level: data.level, heat, action: 'error', message: '写入失败' });
      }
    }

    this.logger.log(
      `批量导入景点：共 ${rows.length} 行，新建 ${created}，更新 ${updated}，跳过 ${skipped}，失败 ${errors.length}${dto.dryRun ? '（预览）' : ''}`,
    );

    return {
      dryRun: !!dto.dryRun,
      mode,
      total: rows.length,
      created,
      updated,
      skipped,
      failed: errors.length,
      errors: errors.slice(0, 100),
      preview: preview.slice(0, 200),
    };
  }

  /* ==================== 分享审核 ==================== */

  async listShares(query: QueryShareAdminDto) {
    const { page, pageSize, keyword, spotId, status } = query;
    const where: any = {};
    if (spotId) where.spotId = spotId;
    if (status === 0 || status === 1) where.status = status;
    if (keyword) where.content = { contains: keyword };

    const [total, list] = await this.prisma.$transaction([
      this.prisma.share.count({ where }),
      this.prisma.share.findMany({
        where,
        include: {
          spot: { select: { id: true, name: true } },
          user: { select: { id: true, nickname: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      list: list.map((s) => ({
        ...s,
        images: parseArray(s.images),
        nickname: s.user?.nickname,
        phone: s.user?.phone,
        spotName: s.spot?.name,
      })),
    };
  }

  async setShareStatus(id: number, status: number) {
    const share = await this.prisma.share.findUnique({ where: { id } });
    if (!share) throw new NotFoundException('分享不存在');
    await this.prisma.share.update({ where: { id }, data: { status } });
    return { success: true, status };
  }

  async removeShare(id: number) {
    const share = await this.prisma.share.findUnique({ where: { id } });
    if (!share) throw new NotFoundException('分享不存在');
    await this.prisma.share.delete({ where: { id } });
    return { success: true };
  }

  /* ==================== 用户 ==================== */

  async listUsers(query: QueryUserAdminDto) {
    const { page, pageSize, keyword } = query;
    const where: any = {};
    if (keyword) {
      where.OR = [{ nickname: { contains: keyword } }, { phone: { contains: keyword } }];
    }

    const [total, list] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        include: { _count: { select: { shares: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      list: list.map((u) => ({
        id: u.id,
        nickname: u.nickname,
        phone: u.phone,
        avatar: u.avatar,
        shareCount: u._count.shares,
        createdAt: u.createdAt,
      })),
    };
  }
}