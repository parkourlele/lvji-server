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
exports.CityController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const city_service_1 = require("./city.service");
let CityController = class CityController {
    cityService;
    constructor(cityService) {
        this.cityService = cityService;
    }
    list(keyword, hot) {
        return this.cityService.list({
            keyword: keyword?.trim(),
            hot: hot === 'true' || hot === '1',
            withSpotCount: true,
        });
    }
    hot() {
        return this.cityService.hotCities();
    }
    nearest(lat, lng) {
        return this.cityService.nearest(lat, lng);
    }
};
exports.CityController = CityController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: '城市列表（支持关键词、热门筛选）' }),
    (0, swagger_1.ApiQuery)({ name: 'keyword', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'hot', required: false, type: Boolean }),
    __param(0, (0, common_1.Query)('keyword')),
    __param(1, (0, common_1.Query)('hot')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CityController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('hot'),
    (0, swagger_1.ApiOperation)({ summary: '热门城市' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CityController.prototype, "hot", null);
__decorate([
    (0, common_1.Get)('nearest'),
    (0, swagger_1.ApiOperation)({ summary: '根据当前定位返回最近城市' }),
    (0, swagger_1.ApiQuery)({ name: 'lat', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'lng', required: false, type: Number }),
    __param(0, (0, common_1.Query)('lat', new common_1.ParseFloatPipe({ optional: true }))),
    __param(1, (0, common_1.Query)('lng', new common_1.ParseFloatPipe({ optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], CityController.prototype, "nearest", null);
exports.CityController = CityController = __decorate([
    (0, swagger_1.ApiTags)('城市'),
    (0, common_1.Controller)('cities'),
    __metadata("design:paramtypes", [city_service_1.CityService])
], CityController);
//# sourceMappingURL=city.controller.js.map