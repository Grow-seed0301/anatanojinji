import { Controller, Get, Post, Body, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DiagnosesService } from './diagnoses.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('診断書管理')
@ApiBearerAuth()
@Controller('diagnoses')
@UseGuards(RolesGuard)
export class DiagnosesController {
  constructor(private readonly diagnosesService: DiagnosesService) {}

  @Get()
  @ApiOperation({ summary: '診断書一覧' })
  @ApiQuery({ name: 'status', required: false })
  findAll(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.diagnosesService.findAll(user, status);
  }

  @Post('generate/:applicationId')
  @ApiOperation({ summary: '申込回答から診断書を自動生成' })
  generate(@Param('applicationId') applicationId: string, @CurrentUser() user: any) {
    return this.diagnosesService.generateFromApplication(applicationId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: '診断書詳細を取得' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.diagnosesService.findOne(id, user);
  }

  @Get('application/:applicationId')
  @ApiOperation({ summary: '申込IDで診断書を取得' })
  findByApplication(@Param('applicationId') applicationId: string, @CurrentUser() user: any) {
    return this.diagnosesService.findByApplication(applicationId, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: '診断書を手動編集（コメント・提案・金額）' })
  update(
    @Param('id') id: string,
    @Body() body: { summary?: string; issues?: any; proposals?: any; price?: number },
    @CurrentUser() user: any,
  ) {
    return this.diagnosesService.update(id, body, user);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: '診断書を完成状態にする' })
  markCompleted(@Param('id') id: string, @CurrentUser() user: any) {
    return this.diagnosesService.markCompleted(id, user);
  }
}
