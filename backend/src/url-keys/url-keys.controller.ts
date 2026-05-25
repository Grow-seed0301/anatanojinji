import { Controller, Get, Post, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UrlKeysService } from './url-keys.service';
import { CreateUrlKeyDto } from './dto/create-url-key.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('URL発行管理')
@Controller('url-keys')
@UseGuards(RolesGuard)
export class UrlKeysController {
  constructor(private readonly urlKeysService: UrlKeysService) {}

  @Post()
  @ApiBearerAuth()
  @Roles(UserRole.OEM_ADMIN, UserRole.OEM_STAFF, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'フォームURLを発行' })
  create(@Body() dto: CreateUrlKeyDto, @CurrentUser() user: any) {
    return this.urlKeysService.create(user.tenantId, dto);
  }

  @Get()
  @ApiBearerAuth()
  @Roles(UserRole.OEM_ADMIN, UserRole.OEM_STAFF, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '発行済みURL一覧を取得' })
  findAll(@CurrentUser() user: any) {
    return this.urlKeysService.findByTenant(user.tenantId);
  }

  // 公開エンドポイント：フォーム表示用
  @Get('form/:slug')
  @Public()
  @ApiOperation({ summary: 'スラッグからフォーム情報を取得（公開）' })
  findBySlug(@Param('slug') slug: string) {
    return this.urlKeysService.findBySlug(slug);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'URLを無効化' })
  deactivate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.urlKeysService.deactivate(id, user.tenantId);
  }
}
