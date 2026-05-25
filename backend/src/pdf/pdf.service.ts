import { Injectable } from '@nestjs/common';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';

@Injectable()
export class PdfService {
  // 請求書PDF生成
  async generateInvoicePdf(invoice: any): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4サイズ
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const { width, height } = page.getSize();
    const margin = 50;

    // ヘッダー背景
    page.drawRectangle({
      x: 0,
      y: height - 80,
      width,
      height: 80,
      color: rgb(0.12, 0.27, 0.55),
    });

    // タイトル
    page.drawText('INVOICE', {
      x: margin,
      y: height - 55,
      size: 28,
      font: boldFont,
      color: rgb(1, 1, 1),
    });

    // 請求書番号
    page.drawText(`No. ${invoice.invoiceNumber}`, {
      x: width - margin - 150,
      y: height - 40,
      size: 11,
      font,
      color: rgb(1, 1, 1),
    });

    // 発行日
    page.drawText(`発行日: ${this.formatDate(invoice.createdAt)}`, {
      x: width - margin - 150,
      y: height - 58,
      size: 10,
      font,
      color: rgb(0.9, 0.9, 0.9),
    });

    let y = height - 110;

    // 宛先
    page.drawText('請求先', { x: margin, y, size: 9, font, color: rgb(0.5, 0.5, 0.5) });
    y -= 18;
    page.drawText(invoice.application.companyName + ' 御中', {
      x: margin, y, size: 14, font: boldFont, color: rgb(0.1, 0.1, 0.1),
    });
    y -= 20;
    page.drawText(invoice.application.repName + ' 様', {
      x: margin, y, size: 11, font, color: rgb(0.3, 0.3, 0.3),
    });

    // 発行元（テナント情報）
    const rightX = width / 2 + 20;
    let rightY = height - 110;
    page.drawText('発行元', { x: rightX, y: rightY, size: 9, font, color: rgb(0.5, 0.5, 0.5) });
    rightY -= 18;
    page.drawText(invoice.tenant.name, { x: rightX, y: rightY, size: 13, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
    rightY -= 17;
    page.drawText(invoice.tenant.address, { x: rightX, y: rightY, size: 9, font, color: rgb(0.3, 0.3, 0.3) });
    rightY -= 14;
    page.drawText(`Tel: ${invoice.tenant.phone}`, { x: rightX, y: rightY, size: 9, font, color: rgb(0.3, 0.3, 0.3) });
    rightY -= 14;
    page.drawText(`適格請求書番号: ${invoice.tenant.taxNumber}`, { x: rightX, y: rightY, size: 9, font, color: rgb(0.3, 0.3, 0.3) });

    y -= 40;

    // 区切り線
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.8),
    });
    y -= 30;

    // 金額テーブルヘッダー
    this.drawTableHeader(page, font, boldFont, margin, y, width);
    y -= 25;

    // 内容行
    this.drawTableRow(page, font, margin, y, width, '人事診断サービス', '1', this.formatAmount(invoice.amount));
    y -= 50;

    // 区切り線
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.8),
    });
    y -= 20;

    // 小計・税額・合計
    this.drawAmountRow(page, font, boldFont, margin, y, width, '小計', invoice.amount);
    y -= 20;
    this.drawAmountRow(page, font, boldFont, margin, y, width, `消費税（${Math.round(Number(invoice.taxRate) * 100)}%）`, invoice.taxAmount);
    y -= 5;

    // 合計背景
    page.drawRectangle({
      x: margin,
      y: y - 30,
      width: width - margin * 2,
      height: 35,
      color: rgb(0.12, 0.27, 0.55),
    });
    y -= 18;
    this.drawAmountRowColored(page, font, boldFont, margin, y, width, '合計（税込）', invoice.totalAmount);
    y -= 50;

    // 支払期限
    page.drawText(`お支払い期限: ${this.formatDate(invoice.dueDate)}`, {
      x: margin, y, size: 11, font: boldFont, color: rgb(0.8, 0.2, 0.2),
    });
    y -= 30;

    // 振込先情報
    page.drawRectangle({
      x: margin, y: y - 70, width: width - margin * 2, height: 80,
      color: rgb(0.95, 0.97, 1),
      borderColor: rgb(0.7, 0.8, 0.9),
      borderWidth: 1,
    });
    y -= 15;
    page.drawText('お振込先', { x: margin + 15, y, size: 10, font: boldFont, color: rgb(0.12, 0.27, 0.55) });
    y -= 18;
    page.drawText(`${invoice.tenant.bankName} ${invoice.tenant.bankBranch}支店`, { x: margin + 15, y, size: 10, font });
    y -= 15;
    page.drawText(`${invoice.tenant.bankAccountType}　${invoice.tenant.bankAccountNumber}　${invoice.tenant.bankAccountName}`, {
      x: margin + 15, y, size: 10, font,
    });

    return pdfDoc.save();
  }

  // 診断書PDF生成
  async generateDiagnosisPdf(diagnosis: any, application: any, tenant: any): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // 表紙ページ
    const coverPage = pdfDoc.addPage([595, 842]);
    const { width, height } = coverPage.getSize();

    // グラデーション風背景（上部）
    coverPage.drawRectangle({
      x: 0, y: height - 200, width, height: 200,
      color: rgb(0.08, 0.18, 0.38),
    });

    if (tenant.logoUrl) {
      // ロゴがある場合は埋め込む（URLからフェッチが必要）
    }

    coverPage.drawText('人事診断レポート', {
      x: 60, y: height - 100,
      size: 32, font: boldFont, color: rgb(1, 1, 1),
    });
    coverPage.drawText('HR Diagnosis Report', {
      x: 60, y: height - 130,
      size: 14, font, color: rgb(0.7, 0.8, 0.95),
    });

    // 企業情報
    coverPage.drawText(application.companyName, {
      x: 60, y: height - 270,
      size: 20, font: boldFont, color: rgb(0.1, 0.1, 0.1),
    });
    coverPage.drawText(`診断実施日: ${this.formatDate(diagnosis.createdAt)}`, {
      x: 60, y: height - 300,
      size: 11, font, color: rgb(0.4, 0.4, 0.4),
    });

    // 総合スコア
    const totalScore = diagnosis.totalScore || 0;
    coverPage.drawText('総合スコア', { x: 60, y: height - 360, size: 12, font, color: rgb(0.5, 0.5, 0.5) });
    coverPage.drawText(`${totalScore}点`, {
      x: 60, y: height - 400,
      size: 48, font: boldFont,
      color: totalScore >= 70 ? rgb(0.2, 0.6, 0.2) : totalScore >= 50 ? rgb(0.8, 0.5, 0.0) : rgb(0.7, 0.1, 0.1),
    });

    // 発行元
    coverPage.drawText(`発行: ${tenant.name}`, {
      x: 60, y: 60,
      size: 10, font, color: rgb(0.5, 0.5, 0.5),
    });

    // 詳細ページ
    const detailPage = pdfDoc.addPage([595, 842]);
    let y = height - 60;
    const margin = 50;

    detailPage.drawText('カテゴリ別スコア', {
      x: margin, y, size: 18, font: boldFont, color: rgb(0.08, 0.18, 0.38),
    });
    y -= 40;

    const scores = diagnosis.scores as Record<string, any>;
    for (const [, data] of Object.entries(scores)) {
      const score = (data as any).score || 0;
      const barWidth = Math.round(((width - margin * 2 - 120) * score) / 100);

      detailPage.drawText((data as any).name, { x: margin, y, size: 11, font: boldFont });
      y -= 16;

      // スコアバー背景
      detailPage.drawRectangle({ x: margin, y: y - 2, width: width - margin * 2 - 120, height: 12, color: rgb(0.9, 0.9, 0.9) });

      // スコアバー
      const barColor = score >= 70 ? rgb(0.2, 0.6, 0.2) : score >= 50 ? rgb(0.8, 0.5, 0.0) : rgb(0.7, 0.1, 0.1);
      detailPage.drawRectangle({ x: margin, y: y - 2, width: barWidth, height: 12, color: barColor });

      detailPage.drawText(`${score}点`, { x: width - margin - 110, y, size: 11, font: boldFont });
      y -= 28;
    }

    y -= 20;

    // 課題
    if (diagnosis.issues && Array.isArray(diagnosis.issues) && diagnosis.issues.length > 0) {
      detailPage.drawText('主な課題', { x: margin, y, size: 15, font: boldFont, color: rgb(0.08, 0.18, 0.38) });
      y -= 25;
      for (const issue of diagnosis.issues as any[]) {
        detailPage.drawText(`• ${issue.description}`, { x: margin + 10, y, size: 10, font });
        y -= 16;
      }
      y -= 10;
    }

    // 提案
    if (diagnosis.proposals && Array.isArray(diagnosis.proposals) && diagnosis.proposals.length > 0) {
      detailPage.drawText('ご提案', { x: margin, y, size: 15, font: boldFont, color: rgb(0.08, 0.18, 0.38) });
      y -= 25;
      for (const proposal of diagnosis.proposals as any[]) {
        detailPage.drawText(`• ${proposal.title}: ${proposal.description}`, { x: margin + 10, y, size: 10, font });
        y -= 16;
      }
    }

    return pdfDoc.save();
  }

  private drawTableHeader(page: any, font: any, boldFont: any, margin: number, y: number, width: number) {
    page.drawRectangle({ x: margin, y: y - 5, width: width - margin * 2, height: 22, color: rgb(0.93, 0.95, 0.98) });
    page.drawText('内容', { x: margin + 10, y, size: 10, font: boldFont, color: rgb(0.3, 0.3, 0.3) });
    page.drawText('数量', { x: width - margin - 150, y, size: 10, font: boldFont, color: rgb(0.3, 0.3, 0.3) });
    page.drawText('金額', { x: width - margin - 70, y, size: 10, font: boldFont, color: rgb(0.3, 0.3, 0.3) });
  }

  private drawTableRow(page: any, font: any, margin: number, y: number, width: number, desc: string, qty: string, amount: string) {
    page.drawText(desc, { x: margin + 10, y, size: 11, font });
    page.drawText(qty, { x: width - margin - 150, y, size: 11, font });
    page.drawText(amount, { x: width - margin - 80, y, size: 11, font });
  }

  private drawAmountRow(page: any, font: any, boldFont: any, margin: number, y: number, width: number, label: string, amount: any) {
    page.drawText(label, { x: width - margin - 200, y, size: 10, font, color: rgb(0.4, 0.4, 0.4) });
    page.drawText(this.formatAmount(amount), { x: width - margin - 80, y, size: 10, font });
  }

  private drawAmountRowColored(page: any, font: any, boldFont: any, margin: number, y: number, width: number, label: string, amount: any) {
    page.drawText(label, { x: width - margin - 200, y, size: 11, font: boldFont, color: rgb(1, 1, 1) });
    page.drawText(this.formatAmount(amount), { x: width - margin - 80, y, size: 13, font: boldFont, color: rgb(1, 1, 1) });
  }

  private formatAmount(amount: any): string {
    return `¥${Number(amount).toLocaleString('ja-JP')}`;
  }

  private formatDate(date: Date | string): string {
    const d = new Date(date);
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  }
}
