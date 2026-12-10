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
exports.UploadController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = require("multer");
const path_1 = require("path");
const auth_guard_1 = require("../../common/guards/auth.guard");
const storage_service_1 = require("../../common/storage/storage.service");
const wechat_service_1 = require("../../common/wechat/wechat.service");
const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
let UploadController = class UploadController {
    storage;
    wechat;
    constructor(storage, wechat) {
        this.storage = storage;
        this.wechat = wechat;
    }
    async upload(files) {
        if (!files?.length)
            throw new common_1.BadRequestException('请选择图片');
        for (const f of files) {
            const r = await this.wechat.checkImageBuffer(f.buffer, f.originalname);
            if (!r.pass)
                throw new common_1.BadRequestException(`图片含${r.label}信息，请更换后再上传`);
        }
        const urls = [];
        for (const f of files) {
            const s = await this.storage.upload(f.buffer, f.originalname, f.mimetype);
            urls.push(s.url);
        }
        return { urls };
    }
};
exports.UploadController = UploadController;
__decorate([
    (0, common_1.Post)('images'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: '上传图片（最多 9 张，单张 5MB）' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 9, {
        storage: (0, multer_1.memoryStorage)(),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            const ext = (0, path_1.extname)(file.originalname).toLowerCase();
            const ok = ALLOWED.includes(ext) || file.mimetype.startsWith('image/');
            cb(ok ? null : new common_1.BadRequestException('仅支持 jpg/png/webp/gif 图片'), ok);
        },
    })),
    __param(0, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "upload", null);
exports.UploadController = UploadController = __decorate([
    (0, swagger_1.ApiTags)('上传'),
    (0, common_1.Controller)('uploads'),
    __metadata("design:paramtypes", [storage_service_1.StorageService,
        wechat_service_1.WechatService])
], UploadController);
//# sourceMappingURL=upload.controller.js.map