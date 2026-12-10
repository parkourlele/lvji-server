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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const admin_service_1 = require("./admin.service");
const admin_guard_1 = require("../../common/guards/admin.guard");
const current_admin_decorator_1 = require("../../common/decorators/current-admin.decorator");
const admin_dto_1 = require("./dto/admin.dto");
let AdminController = class AdminController {
    adminService;
    constructor(adminService) {
        this.adminService = adminService;
    }
    login(dto) {
        return this.adminService.login(dto);
    }
    profile(adminId) {
        return this.adminService.profile(adminId);
    }
    changePassword(adminId, dto) {
        return this.adminService.changePassword(adminId, dto);
    }
    stats(query) {
        return this.adminService.stats(query.days);
    }
    listCities(query) {
        return this.adminService.listCities(query);
    }
    cityOptions() {
        return this.adminService.cityOptions();
    }
    createCity(dto) {
        return this.adminService.createCity(dto);
    }
    updateCity(id, dto) {
        return this.adminService.updateCity(id, dto);
    }
    removeCity(id) {
        return this.adminService.removeCity(id);
    }
    listSpots(query) {
        return this.adminService.listSpots(query);
    }
    getSpot(id) {
        return this.adminService.getSpot(id);
    }
    createSpot(dto) {
        return this.adminService.createSpot(dto);
    }
    importSpots(dto) {
        return this.adminService.importSpots(dto);
    }
    updateSpot(id, dto) {
        return this.adminService.updateSpot(id, dto);
    }
    setSpotStatus(id, dto) {
        return this.adminService.setSpotStatus(id, dto.status);
    }
    removeSpot(id) {
        return this.adminService.removeSpot(id);
    }
    listShares(query) {
        return this.adminService.listShares(query);
    }
    setShareStatus(id, dto) {
        return this.adminService.setShareStatus(id, dto.status);
    }
    removeShare(id) {
        return this.adminService.removeShare(id);
    }
    listUsers(query) {
        return this.adminService.listUsers(query);
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Post)('login'),
    (0, swagger_1.ApiOperation)({ summary: '管理员登录' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.AdminLoginDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "login", null);
__decorate([
    (0, common_1.Get)('profile'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '当前管理员信息' }),
    __param(0, (0, current_admin_decorator_1.CurrentAdmin)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "profile", null);
__decorate([
    (0, common_1.Patch)('password'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '修改密码' }),
    __param(0, (0, current_admin_decorator_1.CurrentAdmin)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, admin_dto_1.ChangePasswordDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "changePassword", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '数据看板' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.StatsQueryDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "stats", null);
__decorate([
    (0, common_1.Get)('cities'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '城市列表（含已下线景点计数）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.QueryCityAdminDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listCities", null);
__decorate([
    (0, common_1.Get)('cities/options'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '城市下拉选项' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "cityOptions", null);
__decorate([
    (0, common_1.Post)('cities'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '新增城市' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.CreateCityDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createCity", null);
__decorate([
    (0, common_1.Put)('cities/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '编辑城市' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, admin_dto_1.UpdateCityDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateCity", null);
__decorate([
    (0, common_1.Delete)('cities/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '删除城市（有景点时拒绝）' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "removeCity", null);
__decorate([
    (0, common_1.Get)('spots'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '景点列表（含下线，支持关键词/城市/分类/状态）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.QuerySpotAdminDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listSpots", null);
__decorate([
    (0, common_1.Get)('spots/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '景点详情' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSpot", null);
__decorate([
    (0, common_1.Post)('spots'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '新增景点' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.CreateSpotDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createSpot", null);
__decorate([
    (0, common_1.Post)('spots/import'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '批量导入景点（dryRun 预览 / mode 处理重复）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.ImportSpotsDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "importSpots", null);
__decorate([
    (0, common_1.Put)('spots/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '编辑景点' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, admin_dto_1.UpdateSpotDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSpot", null);
__decorate([
    (0, common_1.Patch)('spots/:id/status'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '上架 / 下架景点' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, admin_dto_1.UpdateSpotStatusDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "setSpotStatus", null);
__decorate([
    (0, common_1.Delete)('spots/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '删除景点（连带隐藏其分享）' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "removeSpot", null);
__decorate([
    (0, common_1.Get)('shares'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '分享列表（审核用）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.QueryShareAdminDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listShares", null);
__decorate([
    (0, common_1.Patch)('shares/:id/status'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '显示 / 隐藏分享' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, admin_dto_1.UpdateShareStatusDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "setShareStatus", null);
__decorate([
    (0, common_1.Delete)('shares/:id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '彻底删除分享' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "removeShare", null);
__decorate([
    (0, common_1.Get)('users'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '用户列表' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_dto_1.QueryUserAdminDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listUsers", null);
exports.AdminController = AdminController = __decorate([
    (0, swagger_1.ApiTags)('后台管理'),
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map