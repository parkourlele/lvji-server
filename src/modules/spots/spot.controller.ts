import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SpotService } from './spot.service';
import { QuerySpotDto, RecommendDto } from './dto/query-spot.dto';

@ApiTags('景点')
@Controller('spots')
export class SpotController {
  constructor(private readonly spotService: SpotService) {}

  @Get()
  @ApiOperation({ summary: '景点列表（城市筛选 / 关键词 / 分类 / 排序）' })
  list(@Query() query: QuerySpotDto) {
    return this.spotService.list(query);
  }

  @Get('recommend')
  @ApiOperation({ summary: '推荐（定位周边 / 指定城市 / 全国热门）' })
  recommend(@Query() dto: RecommendDto) {
    return this.spotService.recommend(dto);
  }

  @Get('hot')
  @ApiOperation({ summary: '热门景点榜' })
  hot(@Query('limit', new ParseIntPipe({ optional: true })) limit?: number) {
    return this.spotService.hot(limit ?? 10);
  }

  @Get(':id')
  @ApiOperation({ summary: '景点详情（含浏览计数）' })
  detail(@Param('id', ParseIntPipe) id: number) {
    return this.spotService.detail(id);
  }
}
