import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QuerySpotDto extends PaginationDto {
  @ApiPropertyOptional({ description: '城市 ID' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  cityId?: number;

  @ApiPropertyOptional({ description: '关键词（景点名 / 地址 / 标签）' })
  @IsString()
  @IsOptional()
  keyword?: string;

  @ApiPropertyOptional({ description: '分类：山水 / 古镇 / 海岛 / 城市地标 / 寺庙古迹 / 园林 / 雪山大漠' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ description: '等级：5A / 4A / 3A' })
  @IsString()
  @IsOptional()
  level?: string;

  @ApiPropertyOptional({ description: '排序：heat 热度（默认）/ new 最新', enum: ['heat', 'new'] })
  @IsIn(['heat', 'new'])
  @IsOptional()
  sort?: 'heat' | 'new';
}

export class RecommendDto {
  @ApiPropertyOptional({ description: '当前纬度' })
  @Type(() => Number)
  @IsOptional()
  lat?: number;

  @ApiPropertyOptional({ description: '当前经度' })
  @Type(() => Number)
  @IsOptional()
  lng?: number;

  @ApiPropertyOptional({ description: '指定城市 ID（优先级高于定位）' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  cityId?: number;

  @ApiPropertyOptional({ description: '返回数量，默认 10', default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  limit?: number = 10;
}
