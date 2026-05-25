import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DiagnosisStatus, UserRole } from '@prisma/client';

@Injectable()
export class DiagnosesService {
  constructor(private readonly prisma: PrismaService) {}

  // 診断書一覧（テナント内）
  async findAll(requestUser: any, status?: string) {
    const where: any = requestUser.role === UserRole.SYSTEM_ADMIN
      ? {}
      : { tenantId: requestUser.tenantId };
    if (status) where.status = status;

    return this.prisma.diagnosis.findMany({
      where,
      include: {
        application: {
          select: { companyName: true, repName: true, email: true, status: true, submittedAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // 回答データからスコアを自動計算して診断書を生成
  async generateFromApplication(applicationId: string, requestUser: any) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        answers: {
          include: {
            question: { include: { category: true } },
          },
        },
      },
    });

    if (!application) throw new NotFoundException('申込が見つかりません');
    this.checkTenantAccess(application.tenantId, requestUser);

    // カテゴリ別スコア計算
    const scores = this.calculateScores(application.answers);
    const totalScore = Object.values(scores as Record<string, number>).reduce((a: number, b: number) => a + b, 0);

    // 課題と提案の自動生成（スコアベース）
    const issues = this.generateIssues(scores as Record<string, { name: string; score: number; maxScore: number }>);
    const proposals = this.generateProposals(scores as Record<string, { name: string; score: number; maxScore: number }>);

    return this.prisma.diagnosis.create({
      data: {
        applicationId,
        tenantId: application.tenantId,
        scores,
        totalScore,
        issues,
        proposals,
        status: DiagnosisStatus.DRAFT,
      },
    });
  }

  async findOne(id: string, requestUser: any) {
    const diagnosis = await this.prisma.diagnosis.findUnique({
      where: { id },
      include: { application: true },
    });
    if (!diagnosis) throw new NotFoundException('診断書が見つかりません');
    this.checkTenantAccess(diagnosis.tenantId, requestUser);
    return diagnosis;
  }

  async findByApplication(applicationId: string, requestUser: any) {
    const diagnosis = await this.prisma.diagnosis.findUnique({
      where: { applicationId },
    });
    if (!diagnosis) throw new NotFoundException('診断書が見つかりません');
    this.checkTenantAccess(diagnosis.tenantId, requestUser);
    return diagnosis;
  }

  // 担当者による手動編集
  async update(id: string, updateData: {
    summary?: string;
    issues?: any;
    proposals?: any;
    price?: number;
  }, requestUser: any) {
    const diagnosis = await this.findOne(id, requestUser);

    return this.prisma.diagnosis.update({
      where: { id: diagnosis.id },
      data: {
        ...updateData,
        status: DiagnosisStatus.EDITING,
        editedBy: requestUser.id,
        editedAt: new Date(),
      },
    });
  }

  async markCompleted(id: string, requestUser: any) {
    await this.findOne(id, requestUser);
    return this.prisma.diagnosis.update({
      where: { id },
      data: { status: DiagnosisStatus.COMPLETED },
    });
  }

  async updatePdfUrl(id: string, pdfUrl: string, sentUrl: string) {
    return this.prisma.diagnosis.update({
      where: { id },
      data: { pdfUrl, sentUrl, status: DiagnosisStatus.SENT },
    });
  }

  private checkTenantAccess(tenantId: string, user: any) {
    if (user.role !== UserRole.SYSTEM_ADMIN && user.tenantId !== tenantId) {
      throw new ForbiddenException('アクセス権限がありません');
    }
  }

  private calculateScores(answers: any[]): Record<string, any> {
    const categoryScores: Record<string, { name: string; score: number; maxScore: number; count: number }> = {};

    for (const answer of answers) {
      const category = answer.question.category;
      if (!categoryScores[category.id]) {
        categoryScores[category.id] = {
          name: category.name,
          score: 0,
          maxScore: 0,
          count: 0,
        };
      }
      if (answer.scaleValue !== null && answer.scaleValue !== undefined) {
        categoryScores[category.id].score += answer.scaleValue;
        categoryScores[category.id].maxScore += 5;
        categoryScores[category.id].count++;
      }
    }

    // 百分率に変換
    const result: Record<string, any> = {};
    for (const [id, data] of Object.entries(categoryScores)) {
      result[id] = {
        name: data.name,
        score: data.maxScore > 0 ? Math.round((data.score / data.maxScore) * 100) : 0,
        rawScore: data.score,
        maxScore: data.maxScore,
      };
    }

    return result;
  }

  private generateIssues(scores: Record<string, { name: string; score: number; maxScore: number }>): any[] {
    const issues = [];
    for (const [, data] of Object.entries(scores)) {
      if ((data as any).score < 50) {
        issues.push({
          category: (data as any).name,
          level: 'high',
          description: `${(data as any).name}の整備が不十分です（スコア: ${(data as any).score}点）`,
        });
      } else if ((data as any).score < 70) {
        issues.push({
          category: (data as any).name,
          level: 'medium',
          description: `${(data as any).name}に改善の余地があります（スコア: ${(data as any).score}点）`,
        });
      }
    }
    return issues;
  }

  private generateProposals(scores: Record<string, { name: string; score: number; maxScore: number }>): any[] {
    const proposals = [];
    for (const [, data] of Object.entries(scores)) {
      if ((data as any).score < 70) {
        proposals.push({
          category: (data as any).name,
          title: `${(data as any).name}の強化支援`,
          description: `${(data as any).name}領域のコンサルティングサービスをご提案します`,
          priority: (data as any).score < 50 ? 'high' : 'medium',
        });
      }
    }
    return proposals;
  }
}
