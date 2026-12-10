import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { WechatService } from '../../common/wechat/wechat.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { NotFoundException } from '@nestjs/common';

class UpdateProfileDto {
  @IsString()
  @MaxLength(20)
  @IsOptional()
  nickname?: string;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  avatar?: string;
}

@ApiTags('用户')
@Controller('users')
export class UserController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wechat: WechatService,
  ) {}

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '当前用户信息' })
  async me(@CurrentUser() userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { _count: { select: { shares: { where: { status: 1 } } } } },
    });
    if (!user) throw new NotFoundException('用户不存在');
    const { _count, openid, ...rest } = user as any;
    return { ...rest, shareCount: _count.shares };
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新昵称 / 头像' })
  async update(@CurrentUser() userId: number, @Body() dto: UpdateProfileDto) {
    if (dto.nickname) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { openid: true },
      });
      // scene 1 = 资料（昵称走资料场景，命中策略更严）
      await this.wechat.assertTextSafe(dto.nickname, user?.openid, 1, '昵称');
    }
    return this.prisma.user.update({
      where: { id: userId },
      data: { nickname: dto.nickname, avatar: dto.avatar },
      select: { id: true, nickname: true, avatar: true },
    });
  }
}
