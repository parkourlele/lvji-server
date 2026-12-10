import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

/* ==================== 登录 ==================== */

export class AdminLoginDto {
  @ApiProperty({ description: '管理员账号' })
  @IsString()
  @IsNotEmpty({ message: '账号不能为空' })
  @MaxLength(50)
  username: string;

  @ApiProperty({ description: '密码' })
  @IsString()
  @IsNotEmpty({ message: '密码不能为空' })
  @MaxLength(100)
  password: string;
}

export class ChangePasswordDto {
  @ApiProperty({ description: '原密码' })
  @IsString()
  @IsNotEmpty({ message: '原密码不能为空' })
  oldPassword: string;

  @ApiProperty({ description: '新密码，至少 6 位' })
  @IsString()
  @MinLength(6, { message: '新密码至少 6 位' })
  @MaxLength(100)
  newPassword: string;
}

/* ==================== 城市 ==================== */

export class CreateCityDto {
  @ApiProperty({ description: '城市名' })
  @IsString()
  @IsNotEmpty({ message: '城市名不能为空' })
  @MaxLength(30)
  name: string;

  @ApiProperty({ description: '省份' })
  @IsString()
  @IsNotEmpty({ message: '省份不能为空' })
  @MaxLength(30)
  province: string;

  @ApiProperty({ description: '行政区划代码，全局唯一' })
  @IsString()
  @IsNotEmpty({ message: '城市代码不能为空' })
  @MaxLength(20)
  code: string;

  @ApiPropertyOptional({ description: '拼音（排序用）' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  pinyin?: string;

  @ApiProperty({ description: '纬度' })
  @Type(() => Number)
  @IsNumber({}, { message: '纬度必须是数字' })
  lat: number;

  @ApiProperty({ description: '经度' })
  @Type(() => Number)
  @IsNumber({}, { message: '经度必须是数字' })
  lng: number;

  @ApiPropertyOptional({ description: '热度' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  heat?: number;

  @ApiPropertyOptional({ description: '是否热门城市' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isHot?: boolean;
}

export class UpdateCityDto extends PartialType(CreateCityDto) {}

export class QueryCityAdminDto extends PaginationDto {
  @ApiPropertyOptional({ description: '关键词（城市名/省份/拼音）' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

/* ==================== 景点 ==================== */

export class CreateSpotDto {
  @ApiProperty({ description: '景点名' })
  @IsString()
  @IsNotEmpty({ message: '景点名不能为空' })
  @MaxLength(60)
  name: string;

  @ApiProperty({ description: '所属城市 id' })
  @Type(() => Number)
  @IsInt({ message: 'cityId 必须是整数' })
  cityId: number;

  @ApiPropertyOptional({ description: '地址' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string;

  @ApiProperty({ description: '纬度' })
  @Type(() => Number)
  @IsNumber({}, { message: '纬度必须是数字' })
  lat: number;

  @ApiProperty({ description: '经度' })
  @Type(() => Number)
  @IsNumber({}, { message: '经度必须是数字' })
  lng: number;

  @ApiPropertyOptional({ description: '等级 5A/4A/3A' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  level?: string;

  @ApiPropertyOptional({ description: '分类：山水/古镇/海岛/城市地标/历史古迹/园林/雪山大漠/主题乐园' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  category?: string;

  @ApiPropertyOptional({ description: '封面图 URL' })
  @IsOptional()
  @IsString()
  cover?: string;

  @ApiPropertyOptional({ description: '图集 URL 数组', type: [String] })
  @IsOptional()
  @IsArray()
  images?: string[];

  @ApiPropertyOptional({ description: '标签数组', type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional({ description: '简介' })
  @IsOptional()
  @IsString()
  intro?: string;

  @ApiPropertyOptional({ description: '门票，如「免费」「60元起」' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ticket?: string;

  @ApiPropertyOptional({ description: '开放时间' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  openTime?: string;

  @ApiPropertyOptional({ description: '热度' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  heat?: number;

  @ApiPropertyOptional({ description: '1 上线 0 下线', enum: [0, 1] })
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  status?: number;
}

export class UpdateSpotDto extends PartialType(CreateSpotDto) {}

export class QuerySpotAdminDto extends PaginationDto {
  @ApiPropertyOptional({ description: '关键词（名称/地址）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '城市 id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cityId?: number;

  @ApiPropertyOptional({ description: '分类' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: '状态：1 上线 0 下线，不传为全部', enum: [0, 1] })
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  status?: number;

  @ApiPropertyOptional({ description: '排序：heat 热度 / new 最新 / view 浏览', enum: ['heat', 'new', 'view'] })
  @IsOptional()
  @IsIn(['heat', 'new', 'view'])
  sort?: 'heat' | 'new' | 'view';
}

export class UpdateSpotStatusDto {
  @ApiProperty({ description: '1 上线 0 下线', enum: [0, 1] })
  @Type(() => Number)
  @IsInt()
  @IsIn([0, 1])
  status: number;
}

/* ==================== 景点批量导入 ==================== */

export class ImportSpotRowDto {
  @ApiProperty({ description: '景点名（必填）' })
  @IsString()
  @IsNotEmpty({ message: '景点名不能为空' })
  @MaxLength(60)
  name: string;

  @ApiPropertyOptional({ description: '城市名，如「南京」' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: '城市行政区划代码，如「320100」，与城市名二选一' })
  @IsOptional()
  @IsString()
  cityCode?: string;

  @ApiPropertyOptional({ description: '纬度' })
  @IsOptional()
  lat?: number | string;

  @ApiPropertyOptional({ description: '经度' })
  @IsOptional()
  lng?: number | string;

  @ApiPropertyOptional({ description: '分类' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: '等级 5A/4A/3A' })
  @IsOptional()
  @IsString()
  level?: string;

  @ApiPropertyOptional({ description: '地址' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: '门票' })
  @IsOptional()
  @IsString()
  ticket?: string;

  @ApiPropertyOptional({ description: '开放时间' })
  @IsOptional()
  @IsString()
  openTime?: string;

  @ApiPropertyOptional({ description: '热度' })
  @IsOptional()
  heat?: number | string;

  @ApiPropertyOptional({ description: '封面图 URL' })
  @IsOptional()
  @IsString()
  cover?: string;

  @ApiPropertyOptional({ description: '标签，字符串（顿号/分号/逗号分隔）或数组' })
  @IsOptional()
  tags?: string | string[];

  @ApiPropertyOptional({ description: '简介' })
  @IsOptional()
  @IsString()
  intro?: string;

  @ApiPropertyOptional({ description: '1 上线 0 下线', enum: [0, 1] })
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  status?: number;
}

export class ImportSpotsDto {
  @ApiProperty({ description: '待导入行（最多 1000 行）', type: [ImportSpotRowDto] })
  @IsArray()
  @ArrayMaxSize(1000, { message: '单次最多导入 1000 条' })
  @ValidateNested({ each: true })
  @Type(() => ImportSpotRowDto)
  rows: ImportSpotRowDto[];

  @ApiPropertyOptional({ description: '重复处理：skip 跳过 / update 覆盖', enum: ['skip', 'update'] })
  @IsOptional()
  @IsIn(['skip', 'update'])
  mode?: 'skip' | 'update';

  @ApiPropertyOptional({ description: '只做校验不写库（预览用）' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  dryRun?: boolean;
}

/* ==================== 分享 ==================== */

export class QueryShareAdminDto extends PaginationDto {
  @ApiPropertyOptional({ description: '关键词（内容）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '景点 id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  spotId?: number;

  @ApiPropertyOptional({ description: '状态：1 展示 0 隐藏', enum: [0, 1] })
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  status?: number;
}

export class UpdateShareStatusDto {
  @ApiProperty({ description: '1 展示 0 隐藏', enum: [0, 1] })
  @Type(() => Number)
  @IsInt()
  @IsIn([0, 1])
  status: number;
}

/* ==================== 用户 ==================== */

export class QueryUserAdminDto extends PaginationDto {
  @ApiPropertyOptional({ description: '关键词（昵称/手机号）' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

/* ==================== 通用 ==================== */

export class BatchIdsDto {
  @ApiProperty({ description: 'id 数组', type: [Number] })
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  ids: number[];
}

export class StatsQueryDto {
  @ApiPropertyOptional({ description: '趋势统计天数', default: 7 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  days?: number = 7;
}