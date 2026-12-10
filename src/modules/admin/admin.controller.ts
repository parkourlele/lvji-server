import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminGuard } from '../../common/guards/admin.guard';
import { CurrentAdmin } from '../../common/decorators/current-admin.decorator';
import {
  AdminLoginDto,
  ChangePasswordDto,
  CreateCityDto,
  CreateSpotDto,
  ImportSpotsDto,
  QueryCityAdminDto,
  QueryShareAdminDto,
  QuerySpotAdminDto,
  QueryUserAdminDto,
  StatsQueryDto,
  UpdateCityDto,
  UpdateShareStatusDto,
  UpdateSpotDto,
  UpdateSpotStatusDto,
} from './dto/admin.dto';

@ApiTags('后台管理')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /* ---------- 登录（无守卫） ---------- */

  @Post('login')
  @ApiOperation({ summary: '管理员登录' })
  login(@Body() dto: AdminLoginDto) {
    return this.adminService.login(dto);
  }

  /* ---------- 以下全部需要管理员 token ---------- */

  @Get('profile')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '当前管理员信息' })
  profile(@CurrentAdmin() adminId: number) {
    return this.adminService.profile(adminId);
  }

  @Patch('password')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '修改密码' })
  changePassword(@CurrentAdmin() adminId: number, @Body() dto: ChangePasswordDto) {
    return this.adminService.changePassword(adminId, dto);
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '数据看板' })
  stats(@Query() query: StatsQueryDto) {
    return this.adminService.stats(query.days);
  }

  /* ---------- 城市 ---------- */

  @Get('cities')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '城市列表（含已下线景点计数）' })
  listCities(@Query() query: QueryCityAdminDto) {
    return this.adminService.listCities(query);
  }

  @Get('cities/options')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '城市下拉选项' })
  cityOptions() {
    return this.adminService.cityOptions();
  }

  @Post('cities')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '新增城市' })
  createCity(@Body() dto: CreateCityDto) {
    return this.adminService.createCity(dto);
  }

  @Put('cities/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '编辑城市' })
  updateCity(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCityDto) {
    return this.adminService.updateCity(id, dto);
  }

  @Delete('cities/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除城市（有景点时拒绝）' })
  removeCity(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.removeCity(id);
  }

  /* ---------- 景点 ---------- */

  @Get('spots')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '景点列表（含下线，支持关键词/城市/分类/状态）' })
  listSpots(@Query() query: QuerySpotAdminDto) {
    return this.adminService.listSpots(query);
  }

  @Get('spots/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '景点详情' })
  getSpot(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.getSpot(id);
  }

  @Post('spots')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '新增景点' })
  createSpot(@Body() dto: CreateSpotDto) {
    return this.adminService.createSpot(dto);
  }

  @Post('spots/import')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '批量导入景点（dryRun 预览 / mode 处理重复）' })
  importSpots(@Body() dto: ImportSpotsDto) {
    return this.adminService.importSpots(dto);
  }

  @Put('spots/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '编辑景点' })
  updateSpot(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSpotDto) {
    return this.adminService.updateSpot(id, dto);
  }

  @Patch('spots/:id/status')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '上架 / 下架景点' })
  setSpotStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSpotStatusDto) {
    return this.adminService.setSpotStatus(id, dto.status);
  }

  @Delete('spots/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除景点（连带隐藏其分享）' })
  removeSpot(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.removeSpot(id);
  }

  /* ---------- 分享 ---------- */

  @Get('shares')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '分享列表（审核用）' })
  listShares(@Query() query: QueryShareAdminDto) {
    return this.adminService.listShares(query);
  }

  @Patch('shares/:id/status')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '显示 / 隐藏分享' })
  setShareStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateShareStatusDto) {
    return this.adminService.setShareStatus(id, dto.status);
  }

  @Delete('shares/:id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '彻底删除分享' })
  removeShare(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.removeShare(id);
  }

  /* ---------- 用户 ---------- */

  @Get('users')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '用户列表' })
  listUsers(@Query() query: QueryUserAdminDto) {
    return this.adminService.listUsers(query);
  }
}