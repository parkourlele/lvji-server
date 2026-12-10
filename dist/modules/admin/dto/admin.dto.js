"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatsQueryDto = exports.BatchIdsDto = exports.QueryUserAdminDto = exports.UpdateShareStatusDto = exports.QueryShareAdminDto = exports.ImportSpotsDto = exports.ImportSpotRowDto = exports.UpdateSpotStatusDto = exports.QuerySpotAdminDto = exports.UpdateSpotDto = exports.CreateSpotDto = exports.QueryCityAdminDto = exports.UpdateCityDto = exports.CreateCityDto = exports.ChangePasswordDto = exports.AdminLoginDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pagination_dto_1 = require("../../../common/dto/pagination.dto");
class AdminLoginDto {
    username;
    password;
}
exports.AdminLoginDto = AdminLoginDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '管理员账号' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '账号不能为空' }),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], AdminLoginDto.prototype, "username", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '密码' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '密码不能为空' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], AdminLoginDto.prototype, "password", void 0);
class ChangePasswordDto {
    oldPassword;
    newPassword;
}
exports.ChangePasswordDto = ChangePasswordDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '原密码' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '原密码不能为空' }),
    __metadata("design:type", String)
], ChangePasswordDto.prototype, "oldPassword", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '新密码，至少 6 位' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(6, { message: '新密码至少 6 位' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], ChangePasswordDto.prototype, "newPassword", void 0);
class CreateCityDto {
    name;
    province;
    code;
    pinyin;
    lat;
    lng;
    heat;
    isHot;
}
exports.CreateCityDto = CreateCityDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '城市名' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '城市名不能为空' }),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], CreateCityDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '省份' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '省份不能为空' }),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], CreateCityDto.prototype, "province", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '行政区划代码，全局唯一' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '城市代码不能为空' }),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CreateCityDto.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '拼音（排序用）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], CreateCityDto.prototype, "pinyin", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '纬度' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({}, { message: '纬度必须是数字' }),
    __metadata("design:type", Number)
], CreateCityDto.prototype, "lat", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '经度' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({}, { message: '经度必须是数字' }),
    __metadata("design:type", Number)
], CreateCityDto.prototype, "lng", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '热度' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateCityDto.prototype, "heat", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '是否热门城市' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Boolean),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateCityDto.prototype, "isHot", void 0);
class UpdateCityDto extends (0, swagger_1.PartialType)(CreateCityDto) {
}
exports.UpdateCityDto = UpdateCityDto;
class QueryCityAdminDto extends pagination_dto_1.PaginationDto {
    keyword;
}
exports.QueryCityAdminDto = QueryCityAdminDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '关键词（城市名/省份/拼音）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryCityAdminDto.prototype, "keyword", void 0);
class CreateSpotDto {
    name;
    cityId;
    address;
    lat;
    lng;
    level;
    category;
    cover;
    images;
    tags;
    intro;
    ticket;
    openTime;
    heat;
    status;
}
exports.CreateSpotDto = CreateSpotDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '景点名' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '景点名不能为空' }),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '所属城市 id' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'cityId 必须是整数' }),
    __metadata("design:type", Number)
], CreateSpotDto.prototype, "cityId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '地址' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '纬度' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({}, { message: '纬度必须是数字' }),
    __metadata("design:type", Number)
], CreateSpotDto.prototype, "lat", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '经度' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({}, { message: '经度必须是数字' }),
    __metadata("design:type", Number)
], CreateSpotDto.prototype, "lng", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '等级 5A/4A/3A' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(10),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "level", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '分类：山水/古镇/海岛/城市地标/历史古迹/园林/雪山大漠/主题乐园' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '封面图 URL' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "cover", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '图集 URL 数组', type: [String] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateSpotDto.prototype, "images", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '标签数组', type: [String] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateSpotDto.prototype, "tags", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '简介' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "intro", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '门票，如「免费」「60元起」' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '开放时间' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreateSpotDto.prototype, "openTime", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '热度' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSpotDto.prototype, "heat", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '1 上线 0 下线', enum: [0, 1] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], CreateSpotDto.prototype, "status", void 0);
class UpdateSpotDto extends (0, swagger_1.PartialType)(CreateSpotDto) {
}
exports.UpdateSpotDto = UpdateSpotDto;
class QuerySpotAdminDto extends pagination_dto_1.PaginationDto {
    keyword;
    cityId;
    category;
    status;
    sort;
}
exports.QuerySpotAdminDto = QuerySpotAdminDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '关键词（名称/地址）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QuerySpotAdminDto.prototype, "keyword", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '城市 id' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], QuerySpotAdminDto.prototype, "cityId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '分类' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QuerySpotAdminDto.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '状态：1 上线 0 下线，不传为全部', enum: [0, 1] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], QuerySpotAdminDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '排序：heat 热度 / new 最新 / view 浏览', enum: ['heat', 'new', 'view'] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['heat', 'new', 'view']),
    __metadata("design:type", String)
], QuerySpotAdminDto.prototype, "sort", void 0);
class UpdateSpotStatusDto {
    status;
}
exports.UpdateSpotStatusDto = UpdateSpotStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '1 上线 0 下线', enum: [0, 1] }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], UpdateSpotStatusDto.prototype, "status", void 0);
class ImportSpotRowDto {
    name;
    city;
    cityCode;
    lat;
    lng;
    category;
    level;
    address;
    ticket;
    openTime;
    heat;
    cover;
    tags;
    intro;
    status;
}
exports.ImportSpotRowDto = ImportSpotRowDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '景点名（必填）' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '景点名不能为空' }),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '城市名，如「南京」' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '城市行政区划代码，如「320100」，与城市名二选一' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "cityCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '纬度' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], ImportSpotRowDto.prototype, "lat", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '经度' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], ImportSpotRowDto.prototype, "lng", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '分类' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '等级 5A/4A/3A' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "level", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '地址' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '门票' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '开放时间' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "openTime", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '热度' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], ImportSpotRowDto.prototype, "heat", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '封面图 URL' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "cover", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '标签，字符串（顿号/分号/逗号分隔）或数组' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], ImportSpotRowDto.prototype, "tags", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '简介' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ImportSpotRowDto.prototype, "intro", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '1 上线 0 下线', enum: [0, 1] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], ImportSpotRowDto.prototype, "status", void 0);
class ImportSpotsDto {
    rows;
    mode;
    dryRun;
}
exports.ImportSpotsDto = ImportSpotsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '待导入行（最多 1000 行）', type: [ImportSpotRowDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(1000, { message: '单次最多导入 1000 条' }),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ImportSpotRowDto),
    __metadata("design:type", Array)
], ImportSpotsDto.prototype, "rows", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '重复处理：skip 跳过 / update 覆盖', enum: ['skip', 'update'] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['skip', 'update']),
    __metadata("design:type", String)
], ImportSpotsDto.prototype, "mode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '只做校验不写库（预览用）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Boolean),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ImportSpotsDto.prototype, "dryRun", void 0);
class QueryShareAdminDto extends pagination_dto_1.PaginationDto {
    keyword;
    spotId;
    status;
}
exports.QueryShareAdminDto = QueryShareAdminDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '关键词（内容）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryShareAdminDto.prototype, "keyword", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '景点 id' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], QueryShareAdminDto.prototype, "spotId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '状态：1 展示 0 隐藏', enum: [0, 1] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], QueryShareAdminDto.prototype, "status", void 0);
class UpdateShareStatusDto {
    status;
}
exports.UpdateShareStatusDto = UpdateShareStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '1 展示 0 隐藏', enum: [0, 1] }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsIn)([0, 1]),
    __metadata("design:type", Number)
], UpdateShareStatusDto.prototype, "status", void 0);
class QueryUserAdminDto extends pagination_dto_1.PaginationDto {
    keyword;
}
exports.QueryUserAdminDto = QueryUserAdminDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '关键词（昵称/手机号）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryUserAdminDto.prototype, "keyword", void 0);
class BatchIdsDto {
    ids;
}
exports.BatchIdsDto = BatchIdsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'id 数组', type: [Number] }),
    (0, class_validator_1.IsArray)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], BatchIdsDto.prototype, "ids", void 0);
class StatsQueryDto {
    days = 7;
}
exports.StatsQueryDto = StatsQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '趋势统计天数', default: 7 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(30),
    __metadata("design:type", Number)
], StatsQueryDto.prototype, "days", void 0);
//# sourceMappingURL=admin.dto.js.map