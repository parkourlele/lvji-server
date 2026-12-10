import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { WechatService } from '../../common/wechat/wechat.service';
import { CreateShareDto } from './dto/create-share.dto';
import { QueryShareDto } from './dto/query-share.dto';

/**
 * 热度算法（简单可解释，后续可替换成更复杂的权重）：
 * heat = 点赞数 * 3 + 时间衰减分（24 小时内最高 40 分，逐小时递减）
 */
function calcHeat(likeCount: number, createdAt: Date): number {
  const hours = (Date.now() - createdAt.getTime()) / 36e5;
  const fresh = Math.max(0, 40 - hours * 1.5);
  return Math.round(likeCount * 3 + fresh);
}

function shapeShare(share: any, liked = false) {
  return {
    ...share,
    images: safeArray(share.images),
    liked,
  };
}

function safeArray(v?: string | null): string[] {
  if (!v) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

@Injectable()
export class ShareService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wechat: WechatService,
    private readonly config: ConfigService,
  ) {}

  /** 分享列表：可按景点过滤，支持最热 / 最新 */
  async list(query: QueryShareDto, userId?: number) {
    const { page, pageSize, spotId, sort = 'hot' } = query;
    const where: any = { status: 1 };
    if (spotId) where.spotId = spotId;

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

  /** 发布分享：先过内容安全，再写入分享 + 景点分享数/热度自增 */
  async create(userId: number, dto: CreateShareDto) {
    const spot = await this.prisma.scenicSpot.findUnique({ where: { id: dto.spotId } });
    if (!spot || spot.status !== 1) throw new NotFoundException('景点不存在或已下线');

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

  /** 点赞 / 取消点赞（幂等切换） */
  async toggleLike(shareId: number, userId: number) {
    const share = await this.prisma.share.findUnique({ where: { id: shareId } });
    if (!share || share.status !== 1) throw new NotFoundException('分享不存在或已删除');

    const existing = await this.prisma.shareLike.findUnique({
      where: { shareId_userId: { shareId, userId } },
    });

    let liked: boolean;
    if (existing) {
      await this.prisma.$transaction([
        this.prisma.shareLike.delete({ where: { id: existing.id } }),
        this.prisma.share.update({
          where: { id: shareId },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);
      liked = false;
    } else {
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
    const heat = calcHeat(Math.max(0, fresh!.likeCount), fresh!.createdAt);
    await this.prisma.share.update({ where: { id: shareId }, data: { heat } });

    return { liked, likeCount: Math.max(0, fresh!.likeCount) };
  }

  /** 我发布的分享 */
  async mine(userId: number, query: QueryShareDto) {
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

  /** 删除自己的分享 */
  async remove(shareId: number, userId: number) {
    const share = await this.prisma.share.findUnique({ where: { id: shareId } });
    if (!share) throw new NotFoundException('分享不存在');
    if (share.userId !== userId) throw new ForbiddenException('只能删除自己的分享');

    await this.prisma.$transaction([
      this.prisma.share.update({ where: { id: shareId }, data: { status: 0 } }),
      this.prisma.scenicSpot.update({
        where: { id: share.spotId },
        data: { shareCount: { decrement: 1 } },
      }),
    ]);
    return { id: shareId, deleted: true };
  }

  /**
   * 发布前内容安全：正文走 msg_sec_check，图片走 img_sec_check。
   * 未配置真实 AppID 或关闭开关时整体放行（Mock），不阻塞本地开发。
   */
  private async assertContentSafe(userId: number, content: string, images: string[]) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { openid: true },
    });

    await this.wechat.assertTextSafe(content, user?.openid, 2, '分享内容');

    if (!images.length || this.wechat.isMock()) return;

    const base = this.config.get<string>('PUBLIC_BASE_URL', '').replace(/\/$/, '');
    for (const url of images) {
      // 只检查本机 uploads 下的文件，外链图片交给后台人工审核
      if (!base || !url.startsWith(`${base}/uploads/`)) continue;
      const filename = url.slice(`${base}/uploads/`.length);
      if (filename.includes('/') || filename.includes('..')) continue;
      const result = await this.wechat.checkImage(join(process.cwd(), 'uploads', filename));
      if (!result.pass) {
        throw new BadRequestException('上传的图片含有违规信息，请更换后再发布');
      }
    }
  }

  private async getLikedSet(shareIds: number[], userId?: number) {
    if (!userId || !shareIds.length) return new Set<number>();
    const likes = await this.prisma.shareLike.findMany({
      where: { userId, shareId: { in: shareIds } },
      select: { shareId: true },
    });
    return new Set(likes.map((l) => l.shareId));
  }
}