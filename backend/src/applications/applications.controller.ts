import { Controller, Get, Post, Body, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { Public } from '../auth/public.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ApplicationStatus } from '@prisma/client';

@ApiTags('申込管理')
@Controller('applications')
@UseGuards(RolesGuard)
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @Public()
  @ApiOperation({ summary: '診断申込を送信（顧客向け・認証不要）' })
  create(@Body() dto: CreateApplicationDto) {
    return this.applicationsService.create(dto);
  }

  @Get('stats/dashboard')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ダッシュボード統計' })
  getDashboardStats(@CurrentUser() user: any) {
    return this.applicationsService.getDashboardStats(user);
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: '申込一覧（フィルタ・検索対応）' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'staffId', required: false })
  findAll(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('staffId') staffId?: string,
  ) {
    return this.applicationsService.findAll(user, { page, limit, status, search, staffId });
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '申込詳細' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.applicationsService.findOne(id, user);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ステータス更新' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: ApplicationStatus,
    @CurrentUser() user: any,
  ) {
    return this.applicationsService.updateStatus(id, status, user);
  }
}
