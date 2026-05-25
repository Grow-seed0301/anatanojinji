import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

  // 申込受付メール（顧客向け）
  async sendApplicationConfirmation(to: string, application: any, invoice: any) {
    await this.send({
      to,
      subject: '【人事診断DX】診断お申し込みを受け付けました',
      html: this.buildApplicationConfirmationHtml(application, invoice),
    });
  }

  // 申込通知メール（OEM担当者向け）
  async sendApplicationNotification(to: string, application: any) {
    await this.send({
      to,
      subject: `【人事診断DX】新しい申込が届きました - ${application.companyName}`,
      html: this.buildApplicationNotificationHtml(application),
    });
  }

  // 請求書送付メール
  async sendInvoice(to: string, invoice: any, pdfBuffer: Buffer) {
    await this.send({
      to,
      subject: `【人事診断DX】請求書をお送りします（No. ${invoice.invoiceNumber}）`,
      html: this.buildInvoiceHtml(invoice),
      attachments: [
        {
          filename: `invoice_${invoice.invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  // 診断書送付メール
  async sendDiagnosis(to: string, application: any, pdfBuffer: Buffer) {
    await this.send({
      to,
      subject: '【人事診断DX】診断書をお送りします',
      html: this.buildDiagnosisHtml(application),
      attachments: [
        {
          filename: `diagnosis_${application.companyName}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  // 領収書送付メール
  async sendReceipt(to: string, receipt: any, pdfBuffer: Buffer) {
    await this.send({
      to,
      subject: `【人事診断DX】領収書をお送りします（No. ${receipt.receiptNumber}）`,
      html: this.buildReceiptHtml(receipt),
      attachments: [
        {
          filename: `receipt_${receipt.receiptNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  private async send(options: {
    to: string;
    subject: string;
    html: string;
    attachments?: any[];
  }) {
    try {
      await this.transporter.sendMail({
        from: process.env.MAIL_FROM,
        ...options,
      });
      this.logger.log(`メール送信成功: ${options.to} - ${options.subject}`);
    } catch (error) {
      this.logger.error(`メール送信失敗: ${options.to}`, error);
      throw error;
    }
  }

  private buildApplicationConfirmationHtml(application: any, invoice: any): string {
    return `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e3a6e; padding: 24px; color: white;">
          <h1 style="margin: 0; font-size: 20px;">診断お申し込みを受け付けました</h1>
        </div>
        <div style="padding: 24px; background: #fff;">
          <p>${application.repName} 様</p>
          <p>この度は人事診断サービスにお申し込みいただきありがとうございます。</p>
          <div style="background: #f5f7ff; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 0 0 8px;"><strong>申込企業名:</strong> ${application.companyName}</p>
            <p style="margin: 0 0 8px;"><strong>申込日時:</strong> ${new Date(application.submittedAt).toLocaleString('ja-JP')}</p>
            <p style="margin: 0;"><strong>請求金額（税込）:</strong> ¥${Number(invoice.totalAmount).toLocaleString()} 円</p>
          </div>
          <p>別途、請求書をお送りいたします。ご入金確認後、診断書を作成いたします。</p>
        </div>
      </div>
    `;
  }

  private buildApplicationNotificationHtml(application: any): string {
    return `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e3a6e; padding: 24px; color: white;">
          <h1 style="margin: 0; font-size: 20px;">新しい申込が届きました</h1>
        </div>
        <div style="padding: 24px;">
          <div style="background: #f5f7ff; padding: 16px; border-radius: 8px;">
            <p><strong>企業名:</strong> ${application.companyName}</p>
            <p><strong>担当者:</strong> ${application.repName} 様</p>
            <p><strong>メール:</strong> ${application.email}</p>
            <p><strong>電話:</strong> ${application.phone}</p>
            <p><strong>申込日時:</strong> ${new Date(application.submittedAt).toLocaleString('ja-JP')}</p>
          </div>
          <p><a href="${process.env.FRONTEND_URL}/oem/applications/${application.id}" style="background: #1e3a6e; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">管理画面で確認する</a></p>
        </div>
      </div>
    `;
  }

  private buildInvoiceHtml(invoice: any): string {
    return `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e3a6e; padding: 24px; color: white;">
          <h1 style="margin: 0; font-size: 20px;">請求書をお送りします</h1>
        </div>
        <div style="padding: 24px;">
          <p>請求書（No. ${invoice.invoiceNumber}）を添付いたします。</p>
          <p><strong>お支払い期限:</strong> ${new Date(invoice.dueDate).toLocaleDateString('ja-JP')}</p>
          <p><strong>合計金額（税込）:</strong> ¥${Number(invoice.totalAmount).toLocaleString()} 円</p>
        </div>
      </div>
    `;
  }

  private buildDiagnosisHtml(application: any): string {
    return `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e3a6e; padding: 24px; color: white;">
          <h1 style="margin: 0; font-size: 20px;">診断書をお送りします</h1>
        </div>
        <div style="padding: 24px;">
          <p>${application.repName} 様</p>
          <p>お待たせいたしました。${application.companyName} 様の人事診断書が完成いたしましたので、添付いたします。</p>
        </div>
      </div>
    `;
  }

  private buildReceiptHtml(receipt: any): string {
    return `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e3a6e; padding: 24px; color: white;">
          <h1 style="margin: 0; font-size: 20px;">領収書をお送りします</h1>
        </div>
        <div style="padding: 24px;">
          <p>領収書（No. ${receipt.receiptNumber}）を添付いたします。</p>
          <p><strong>金額:</strong> ¥${Number(receipt.amount).toLocaleString()} 円</p>
        </div>
      </div>
    `;
  }
}
