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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpotController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const spot_service_1 = require("./spot.service");
const query_spot_dto_1 = require("./dto/query-spot.dto");
let SpotController = class SpotController {
    spotService;
    constructor(spotService) {
        this.spotService = spotService;
    }
    list(query) {
        return this.spotService.list(query);
    }
    recommend(dto) {
        return this.spotService.recommend(dto);
    }
    hot(limit) {
        return this.spotService.hot(limit ?? 10);
    }
    detail(id) {
        return this.spotService.detail(id);
    }
};
exports.SpotController = SpotController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: '景点列表（城市筛选 / 关键词 / 分类 / 排序）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_spot_dto_1.QuerySpotDto]),
    __metadata("design:returntype", void 0)
], SpotController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('recommend'),
    (0, swagger_1.ApiOperation)({ summary: '推荐（定位周边 / 指定城市 / 全国热门）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_spot_dto_1.RecommendDto]),
    __metadata("design:returntype", void 0)
], SpotController.prototype, "recommend", null);
__decorate([
    (0, common_1.Get)('hot'),
    (0, swagger_1.ApiOperation)({ summary: '热门景点榜' }),
    __param(0, (0, common_1.Query)('limit', new common_1.ParseIntPipe({ optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], SpotController.prototype, "hot", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: '景点详情（含浏览计数）' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], SpotController.prototype, "detail", null);
exports.SpotController = SpotController = __decorate([
    (0, swagger_1.ApiTags)('景点'),
    (0, common_1.Controller)('spots'),
    __metadata("design:paramtypes", [spot_service_1.SpotService])
], SpotController);
//# sourceMappingURL=spot.controller.js.map