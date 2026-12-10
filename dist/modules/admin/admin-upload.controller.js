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
exports.AdminUploadController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = require("multer");
const path_1 = require("path");
const admin_guard_1 = require("../../common/guards/admin.guard");
const storage_service_1 = require("../../common/storage/storage.service");
const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
let AdminUploadController = class AdminUploadController {
    storage;
    constructor(storage) {
        this.storage = storage;
    }
    async upload(files) {
        if (!files?.length)
            throw new common_1.BadRequestException('请选择图片');
        const stored = [];
        for (const f of files) {
            const s = await this.storage.upload(f.buffer, f.originalname, f.mimetype);
            stored.push({ url: s.url, key: s.key, name: f.originalname, size: f.size });
        }
        return { files: stored, urls: stored.map((s) => s.url) };
    }
    async remove(key, url) {
        const target = key || this.storage.keyFromUrl(url || '');
        if (!target || target.includes('..') || target.startsWith('/') || target.includes('\\')) {
            throw new common_1.BadRequestException('文件名不合法');
        }
        const removed = await this.storage.remove(target);
        return { success: true, removed };
    }
    async selfTest() {
        const r = await this.storage.selfTest();
        return { ...r, driver: this.storage.driverName };
    }
};
exports.AdminUploadController = AdminUploadController;
__decorate([
    (0, common_1.Post)('images'),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: '后台图片上传（封面 / 图集，最多 9 张，单张 5MB）' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 9, {
        storage: (0, multer_1.memoryStorage)(),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            const ext = (0, path_1.extname)(file.originalname).toLowerCase();
            const ok = ALLOWED.includes(ext) || file.mimetype.startsWith('image/');
            cb(ok ? null : new common_1.BadRequestException('仅支持 jpg / png / webp / gif 图片'), ok);
        },
    })),
    __param(0, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array]),
    __metadata("design:returntype", Promise)
], AdminUploadController.prototype, "upload", null);
__decorate([
    (0, common_1.Delete)('images'),
    (0, swagger_1.ApiQuery)({ name: 'key', required: false, description: '文件名或对象 key' }),
    (0, swagger_1.ApiQuery)({ name: 'url', required: false, description: '上传时返回的完整 URL' }),
    (0, swagger_1.ApiOperation)({ summary: '删除已上传图片' }),
    __param(0, (0, common_1.Query)('key')),
    __param(1, (0, common_1.Query)('url')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdminUploadController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)('self-test'),
    (0, swagger_1.ApiOperation)({ summary: '存储自检（local / 七牛）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminUploadController.prototype, "selfTest", null);
exports.AdminUploadController = AdminUploadController = __decorate([
    (0, swagger_1.ApiTags)('后台-上传'),
    (0, common_1.Controller)('admin/uploads'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [storage_service_1.StorageService])
], AdminUploadController);
//# sourceMappingURL=admin-upload.controller.js.map