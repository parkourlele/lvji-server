import { Controller, Get, ParseFloatPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CityService } from './city.service';

@ApiTags('城市')
@Controller('cities')
export class CityController {
  constructor(private readonly cityService: CityService) {}

  @Get()
  @ApiOperation({ summary: '城市列表（支持关键词、热门筛选）' })
  @ApiQuery({ name: 'keyword', required: false })
  @ApiQuery({ name: 'hot', required: false, type: Boolean })
  list(@Query('keyword') keyword?: string, @Query('hot') hot?: string) {
    return this.cityService.list({
      keyword: keyword?.trim(),
      hot: hot === 'true' || hot === '1',
      withSpotCount: true,
    });
  }

  @Get('hot')
  @ApiOperation({ summary: '热门城市' })
  hot() {
    return this.cityService.hotCities();
  }

  @Get('nearest')
  @ApiOperation({ summary: '根据当前定位返回最近城市' })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  nearest(
    @Query('lat', new ParseFloatPipe({ optional: true })) lat?: number,
    @Query('lng', new ParseFloatPipe({ optional: true })) lng?: number,
  ) {
    return this.cityService.nearest(lat, lng);
  }
}
