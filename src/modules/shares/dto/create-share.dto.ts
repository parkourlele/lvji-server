import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateShareDto {
  @ApiProperty({ description: '景点 ID' })
  @Type(() => Number)
  @IsInt({ message: 'spotId 不合法' })
  spotId: number;

  @ApiProperty({ description: '分享内容，1-500 字' })
  @IsString()
  @IsNotEmpty({ message: '说点什么再发布吧' })
  @MaxLength(500, { message: '分享内容最多 500 字' })
  content: string;

  @ApiPropertyOptional({ description: '图片地址数组，最多 9 张', type: [String] })
  @IsArray()
  @ArrayMaxSize(9, { message: '最多 9 张图片' })
  @IsString({ each: true })
  @IsOptional()
  images?: string[];
}
