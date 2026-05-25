import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ApplicationStatus, UserRole } from '@prisma/client';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateApplicationDto) {
    const urlKey = await this.prisma.urlKey.findUnique({
      where: { slug: dto.urlSlug, isActive: true },
    });
    if (!urlKey) throw new NotFoundException('フォームURLが無効です');

    return this.prisma.application.create({
      data: {
        tenantId: urlKey.tenantId,
        urlKeyId: urlKey.id,
        userId: urlKey.userId,
        companyName: dto.companyName,
        companyAddress: dto.companyAddress,
        repName: dto.repName,
        repTitle: dto.repTitle,
        email: dto.email,
        phone: dto.phone,
        employeeCount: dto.employeeCount,
        industry: dto.industry,
        answers: {
          create: dto.answers.map((a) => ({
            questionId: a.questionId,
            scaleValue: a.scaleValue,
            textValue: a.textValue,
            selectedOptions: a.selectedOptions,
          })),
        },
      },
      include: { answers: true, tenant: true, urlKey: true },
    });
  }

  async findAll(
    requestUser: any,
    options: { page?: number; limit?: number; status?: string; search?: string; staffId?: string } = {},
  ) {
    const { page = 1, limit = 20, status, search, staffId } = options;
    const baseWhere = this.buildWhereClause(requestUser);

    const where: any = { ...baseWhere };
    if (status) where.status = status;
    if (staffId) where.userId = staffId;
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { repName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.application.count({ where }),
      this.prisma.application.findMany({
        where,
        include: {
          urlKey: { include: { user: { select: { id: true, name: true } } } },
          invoice: { select: { status: true, totalAmount: true, invoiceNumber: true } },
          diagnosis: { select: { status: true, totalScore: true } },
          receipt: { select: { id: true, receiptNumber: true } },
        },
        orderBy: { submittedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { total, page, limit, items };
  }

  async findOne(id: string, requestUser: any) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        answers: { include: { question: { include: { category: true } } } },
        invoice: true,
        diagnosis: true,
        receipt: true,
        urlKey: { include: { user: true } },
        tenant: true,
      },
    });

    if (!application) throw new NotFoundException('申込が見つかりません');
    this.checkAccess(application, requestUser);
    return application;
  }

  async updateStatus(id: string, status: ApplicationStatus, requestUser: any) {
    const application = await this.findOne(id, requestUser);
    return this.prisma.application.update({
      where: { id: application.id },
      data: { status },
    });
  }

  // ダッシュボード統計
  async getDashboardStats(requestUser: any) {
    const where = this.buildWhereClause(requestUser);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalApplications,
      thisMonthApplications,
      byStatus,
      invoiceStats,
    ] = await Promise.all([
      this.prisma.application.count({ where }),
      this.prisma.application.count({ where: { ...where, submittedAt: { gte: startOfMonth } } }),
      this.prisma.application.groupBy({ by: ['status'], where, _count: { status: true } }),
      this.prisma.invoice.aggregate({
        where: { tenantId: where.tenantId, status: 'PAID' },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
    ]);

    const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, s._count.status]));

    return {
      totalApplications,
      thisMonthApplications,
      pendingReview: (statusMap['SUBMITTED'] || 0) + (statusMap['INVOICE_SENT'] || 0),
      paymentPending: statusMap['INVOICE_SENT'] || 0,
      diagnosisInProgress: (statusMap['PAYMENT_CONFIRMED'] || 0) + (statusMap['DIAGNOSIS_DRAFT'] || 0),
      completed: statusMap['COMPLETED'] || 0,
      totalRevenue: Number(invoiceStats._sum.totalAmount || 0),
      paidCount: invoiceStats._count.id,
      byStatus: statusMap,
    };
  }

  private buildWhereClause(user: any) {
    if (user.role === UserRole.SYSTEM_ADMIN) return {};
    if (user.role === UserRole.OEM_ADMIN) return { tenantId: user.tenantId };
    return { tenantId: user.tenantId, userId: user.id };
  }

  private checkAccess(application: any, user: any) {
    if (user.role === UserRole.SYSTEM_ADMIN) return;
    if (application.tenantId !== user.tenantId) throw new ForbiddenException('アクセス権限がありません');
    if (user.role === UserRole.OEM_STAFF && application.userId !== user.id) {
      throw new ForbiddenException('この申込へのアクセス権限がありません');
    }
  }
}
