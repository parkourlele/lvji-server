import {
  BadRequestException,
  Controller,
  Delete,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { extname } from 'path';
import { AdminGuard } from '../../common/guards/admin.guard';
import { StorageService } from '../../common/storage/storage.service';

const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];

@ApiTags('后台-上传')
@Controller('admin/uploads')
@UseGuards(AdminGuard)
@ApiBearerAuth()
export class AdminUploadController {
  constructor(private readonly storage: StorageService) {}

  @Post('images')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '后台图片上传（封面 / 图集，最多 9 张，单张 5MB）' })
  @UseInterceptors(
    FilesInterceptor('files', 9, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        const ok = ALLOWED.includes(ext) || file.mimetype.startsWith('image/');
        cb(ok ? null : new BadRequestException('仅支持 jpg / png / webp / gif 图片'), ok);
      },
    }),
  )
  async upload(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('请选择图片');

    const stored: { url: string; key: string; name: string; size: number }[] = [];
    for (const f of files) {
      const s = await this.storage.upload(f.buffer, f.originalname, f.mimetype);
      stored.push({ url: s.url, key: s.key, name: f.originalname, size: f.size });
    }
    return { files: stored, urls: stored.map((s) => s.url) };
  }

  /** 删除：传 key 或 url 二选一，路径穿越一律拒绝 */
  @Delete('images')
  @ApiQuery({ name: 'key', required: false, description: '文件名或对象 key' })
  @ApiQuery({ name: 'url', required: false, description: '上传时返回的完整 URL' })
  @ApiOperation({ summary: '删除已上传图片' })
  async remove(@Query('key') key?: string, @Query('url') url?: string) {
    const target = key || this.storage.keyFromUrl(url || '');
    if (!target || target.includes('..') || target.startsWith('/') || target.includes('\\')) {
      throw new BadRequestException('文件名不合法');
    }
    const removed = await this.storage.remove(target);
    return { success: true, removed };
  }

  /** 自检：真实上传一张 1x1 图并回读、删除，确认 AK/SK/bucket/域名全通 */
  @Post('self-test')
  @ApiOperation({ summary: '存储自检（local / 七牛）' })
  async selfTest() {
    const r = await this.storage.selfTest();
    return { ...r, driver: this.storage.driverName };
  }
}
