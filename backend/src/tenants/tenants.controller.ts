import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('OEM企業管理')
@ApiBearerAuth()
@Controller('tenants')
@UseGuards(RolesGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @Roles(UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'OEM企業を登録' })
  create(@Body() dto: CreateTenantDto) {
    return this.tenantsService.create(dto);
  }

  @Get()
  @Roles(UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '全OEM企業一覧を取得（システム管理者のみ）' })
  findAll() {
    return this.tenantsService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.SYSTEM_ADMIN, UserRole.OEM_ADMIN)
  @ApiOperation({ summary: 'OEM企業詳細を取得' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tenantsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.SYSTEM_ADMIN, UserRole.OEM_ADMIN)
  @ApiOperation({ summary: 'OEM企業情報を更新' })
  update(@Param('id') id: string, @Body() dto: UpdateTenantDto, @CurrentUser() user: any) {
    return this.tenantsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'OEM企業を無効化（システム管理者のみ）' })
  deactivate(@Param('id') id: string) {
    return this.tenantsService.deactivate(id);
  }
}
