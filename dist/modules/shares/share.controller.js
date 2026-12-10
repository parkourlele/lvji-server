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
exports.ShareController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const share_service_1 = require("./share.service");
const create_share_dto_1 = require("./dto/create-share.dto");
const query_share_dto_1 = require("./dto/query-share.dto");
const auth_guard_1 = require("../../common/guards/auth.guard");
const optional_auth_guard_1 = require("../../common/guards/optional-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let ShareController = class ShareController {
    shareService;
    constructor(shareService) {
        this.shareService = shareService;
    }
    list(query, req) {
        return this.shareService.list(query, req.userId);
    }
    mine(query, userId) {
        return this.shareService.mine(userId, query);
    }
    create(dto, userId) {
        return this.shareService.create(userId, dto);
    }
    like(id, userId) {
        return this.shareService.toggleLike(id, userId);
    }
    remove(id, userId) {
        return this.shareService.remove(id, userId);
    }
};
exports.ShareController = ShareController;
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(optional_auth_guard_1.OptionalAuthGuard),
    (0, swagger_1.ApiOperation)({ summary: '分享列表（按景点 / 全站，支持最热、最新）' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_share_dto_1.QueryShareDto, Object]),
    __metadata("design:returntype", void 0)
], ShareController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('mine'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '我发布的分享' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_share_dto_1.QueryShareDto, Number]),
    __metadata("design:returntype", void 0)
], ShareController.prototype, "mine", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '发布分享' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_share_dto_1.CreateShareDto, Number]),
    __metadata("design:returntype", void 0)
], ShareController.prototype, "create", null);
__decorate([
    (0, common_1.Post)(':id/like'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '点赞 / 取消点赞' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], ShareController.prototype, "like", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: '删除自己的分享' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], ShareController.prototype, "remove", null);
exports.ShareController = ShareController = __decorate([
    (0, swagger_1.ApiTags)('驴友分享'),
    (0, common_1.Controller)('shares'),
    __metadata("design:paramtypes", [share_service_1.ShareService])
], ShareController);
//# sourceMappingURL=share.controller.js.map