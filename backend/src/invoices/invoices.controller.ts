import { Controller, Get, Post, Body, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InvoicesService } from './invoices.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('請求書管理')
@ApiBearerAuth()
@Controller('invoices')
@UseGuards(RolesGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post('application/:applicationId')
  @Roles(UserRole.OEM_ADMIN, UserRole.OEM_STAFF, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '申込に対して請求書を生成' })
  create(
    @Param('applicationId') applicationId: string,
    @Body('amount') amount: number,
    @CurrentUser() user: any,
  ) {
    return this.invoicesService.createForApplication(applicationId, amount, user);
  }

  @Get()
  @ApiOperation({ summary: '請求書一覧を取得' })
  findAll(@CurrentUser() user: any) {
    return this.invoicesService.findAll(user);
  }

  @Get(':id')
  @ApiOperation({ summary: '請求書詳細を取得' })
  findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  @Patch(':id/payment-confirm')
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '入金確認' })
  confirmPayment(@Param('id') id: string) {
    return this.invoicesService.confirmPayment(id);
  }
}
