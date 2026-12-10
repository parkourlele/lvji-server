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
exports.CreateShareDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class CreateShareDto {
    spotId;
    content;
    images;
}
exports.CreateShareDto = CreateShareDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '景点 ID' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'spotId 不合法' }),
    __metadata("design:type", Number)
], CreateShareDto.prototype, "spotId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '分享内容，1-500 字' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: '说点什么再发布吧' }),
    (0, class_validator_1.MaxLength)(500, { message: '分享内容最多 500 字' }),
    __metadata("design:type", String)
], CreateShareDto.prototype, "content", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '图片地址数组，最多 9 张', type: [String] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(9, { message: '最多 9 张图片' }),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Array)
], CreateShareDto.prototype, "images", void 0);
//# sourceMappingURL=create-share.dto.js.map