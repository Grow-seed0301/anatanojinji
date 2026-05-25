import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('担当者管理')
@ApiBearerAuth()
@Controller('users')
@UseGuards(RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: 'テナント担当者一覧' })
  findAll(@CurrentUser() user: any) {
    return this.usersService.findByTenant(user.tenantId);
  }

  @Post()
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '担当者を追加・招待' })
  create(@Body() dto: CreateUserDto, @CurrentUser() user: any) {
    return this.usersService.create(user.tenantId, dto);
  }

  @Patch(':id/role')
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '権限変更' })
  updateRole(@Param('id') id: string, @Body('role') role: UserRole, @CurrentUser() user: any) {
    return this.usersService.updateRole(id, role, user);
  }

  @Patch(':id/deactivate')
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '担当者を停止' })
  deactivate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.deactivate(id, user);
  }

  @Patch(':id/reactivate')
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '担当者を再有効化' })
  reactivate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.reactivate(id, user);
  }

  @Patch(':id/profile')
  @ApiOperation({ summary: 'プロフィール更新（本人のみ）' })
  updateProfile(@Param('id') id: string, @Body('name') name: string, @CurrentUser() user: any) {
    return this.usersService.updateProfile(id, name, user);
  }
}
