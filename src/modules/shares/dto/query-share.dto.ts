import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryShareDto extends PaginationDto {
  @ApiPropertyOptional({ description: '景点 ID，不传则查全站' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  spotId?: number;

  @ApiPropertyOptional({ description: 'hot 最热（默认）/ new 最新', enum: ['hot', 'new'] })
  @IsIn(['hot', 'new'])
  @IsOptional()
  sort?: 'hot' | 'new';
}
