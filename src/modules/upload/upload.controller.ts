import { BadRequestException, Controller, Post, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '../../common/guards/auth.guard';
import { StorageService } from '../../common/storage/storage.service';
import { WechatService } from '../../common/wechat/wechat.service';

const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

@ApiTags('上传')
@Controller('uploads')
export class UploadController {
  constructor(
    private readonly storage: StorageService,
    private readonly wechat: WechatService,
  ) {}

  @Post('images')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '上传图片（最多 9 张，单张 5MB）' })
  @UseInterceptors(
    FilesInterceptor('files', 9, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        const ok = ALLOWED.includes(ext) || file.mimetype.startsWith('image/');
        cb(ok ? null : new BadRequestException('仅支持 jpg/png/webp/gif 图片'), ok);
      },
    }),
  )
  async upload(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('请选择图片');

    // 换对象存储后图片不落本机，机审必须在上传前用内存 buffer 做
    for (const f of files) {
      const r = await this.wechat.checkImageBuffer(f.buffer, f.originalname);
      if (!r.pass) throw new BadRequestException(`图片含${r.label}信息，请更换后再上传`);
    }

    const urls: string[] = [];
    for (const f of files) {
      const s = await this.storage.upload(f.buffer, f.originalname, f.mimetype);
      urls.push(s.url);
    }
    return { urls };
  }
}
