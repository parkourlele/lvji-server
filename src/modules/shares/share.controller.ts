import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { ShareService } from './share.service';
import { CreateShareDto } from './dto/create-share.dto';
import { QueryShareDto } from './dto/query-share.dto';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OptionalAuthGuard } from '../../common/guards/optional-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('驴友分享')
@Controller('shares')
export class ShareController {
  constructor(private readonly shareService: ShareService) {}

  @Get()
  @UseGuards(OptionalAuthGuard)
  @ApiOperation({ summary: '分享列表（按景点 / 全站，支持最热、最新）' })
  list(@Query() query: QueryShareDto, @Req() req: Request) {
    return this.shareService.list(query, req.userId);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '我发布的分享' })
  mine(@Query() query: QueryShareDto, @CurrentUser() userId: number) {
    return this.shareService.mine(userId, query);
  }

  @Post()
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '发布分享' })
  create(@Body() dto: CreateShareDto, @CurrentUser() userId: number) {
    return this.shareService.create(userId, dto);
  }

  @Post(':id/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '点赞 / 取消点赞' })
  like(@Param('id', ParseIntPipe) id: number, @CurrentUser() userId: number) {
    return this.shareService.toggleLike(id, userId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除自己的分享' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() userId: number) {
    return this.shareService.remove(id, userId);
  }
}
