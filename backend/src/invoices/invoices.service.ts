import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InvoiceStatus, UserRole } from '@prisma/client';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  // 申込から請求書を生成
  async createForApplication(applicationId: string, amount: number, requestUser: any) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { invoice: true, tenant: true },
    });

    if (!application) throw new NotFoundException('申込が見つかりません');
    if (application.invoice) throw new BadRequestException('既に請求書が存在します');

    const taxAmount = Math.floor(amount * 0.1);
    const totalAmount = amount + taxAmount;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30); // 30日後を支払期限

    const invoiceNumber = await this.generateInvoiceNumber(application.tenantId);

    return this.prisma.invoice.create({
      data: {
        applicationId,
        tenantId: application.tenantId,
        invoiceNumber,
        amount,
        taxRate: 0.1,
        taxAmount,
        totalAmount,
        dueDate,
        status: InvoiceStatus.PENDING,
      },
      include: { application: { include: { tenant: true } } },
    });
  }

  async findAll(requestUser: any) {
    const where = requestUser.role === UserRole.SYSTEM_ADMIN
      ? {}
      : { tenantId: requestUser.tenantId };

    return this.prisma.invoice.findMany({
      where,
      include: {
        application: { select: { companyName: true, repName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        application: true,
        tenant: true,
      },
    });
    if (!invoice) throw new NotFoundException('請求書が見つかりません');
    return invoice;
  }

  // 入金確認処理
  async confirmPayment(id: string) {
    const invoice = await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.invoice.update({
        where: { id },
        data: { status: InvoiceStatus.PAID, paidAt: new Date() },
      });

      // 申込ステータスも更新
      await tx.application.update({
        where: { id: invoice.applicationId },
        data: { status: 'PAYMENT_CONFIRMED' },
      });

      return updated;
    });
  }

  async updatePdfUrl(id: string, pdfUrl: string) {
    return this.prisma.invoice.update({ where: { id }, data: { pdfUrl } });
  }

  private async generateInvoiceNumber(tenantId: string): Promise<string> {
    const count = await this.prisma.invoice.count({ where: { tenantId } });
    const prefix = tenantId.substring(0, 4).toUpperCase();
    const date = new Date().toISOString().slice(0, 7).replace('-', '');
    return `INV-${prefix}-${date}-${String(count + 1).padStart(4, '0')}`;
  }
}
