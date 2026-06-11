import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FiscalReport } from './entities/fiscal-report.entity';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit');

@Injectable()
export class PdfReceiptService {
  constructor(private readonly configService: ConfigService) {}

  async generateReceipt(report: FiscalReport): Promise<Buffer> {
    const issuerName = this.configService.get<string>(
      'FISCAL_RECEIPT_ISSUER_NAME',
    );
    const issuerNif = this.configService.get<string>(
      'FISCAL_RECEIPT_ISSUER_NIF',
    );
    const issuerAddress = this.configService.get<string>(
      'FISCAL_RECEIPT_ISSUER_ADDRESS',
    );
    const issuerDetails =
      [issuerName, issuerNif ? `NIF: ${issuerNif}` : undefined, issuerAddress]
        .filter(Boolean)
        .join('\n') || 'N/A';

    const emissionDate = new Date(report.generatedAt).toLocaleDateString(
      'pt-PT',
    );

    const donorName =
      `${report.donor?.firstName || ''} ${report.donor?.lastName || ''}`.trim() ||
      'N/A';
    const donorNif = report.donorNif || report.donor?.fiscalId || 'N/A';
    const donorAddress =
      `${report.donor?.address || 'N/A'}, ${report.donor?.zipCode || ''} ${report.donor?.district || ''}`.trim();

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err: Error) => reject(err));

      // ── 1. HEADER ────────────────────────────────────────────────────────────

      // Left column: issuer details
      doc.font('Helvetica').fontSize(10).text(issuerDetails, 50, 50, {
        width: 250,
      });

      // Right column: document title & meta
      const rightX = 320;
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('Comprovativo de Donativo / Recibo de Mecenato', rightX, 50, {
          width: 225,
          align: 'right',
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Declaração N.º: ${report.id}`, rightX, doc.y + 4, {
          width: 225,
          align: 'right',
        })
        .text(`Ano Fiscal: ${report.year}`, rightX, doc.y + 2, {
          width: 225,
          align: 'right',
        })
        .text(`Data de Emissão: ${emissionDate}`, rightX, doc.y + 2, {
          width: 225,
          align: 'right',
        });

      doc.moveDown(4);

      // ── 2. DONOR DETAILS ─────────────────────────────────────────────────────

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#444444')
        .text('DADOS DO DOADOR');
      doc.moveDown(0.5);

      const labelX = 50;
      const valueX = 170;
      const rowHeight = 18;
      let rowY = doc.y;

      const donorRows = [
        ['Nome:', donorName],
        ['NIF:', donorNif],
        ['Morada Fiscal:', donorAddress],
      ];

      for (const [label, value] of donorRows) {
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#000000')
          .text(label, labelX, rowY);
        doc
          .font('Helvetica')
          .fontSize(10)
          .text(value, valueX, rowY, { width: 375 });
        rowY += rowHeight;
        doc.moveTo(50, rowY - 2).lineTo(545, rowY - 2).strokeColor('#cccccc').stroke();
      }

      doc.y = rowY + 20;

      // ── 3. TRANSACTION TABLE ─────────────────────────────────────────────────

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#444444')
        .text('DETALHES DAS TRANSAÇÕES (SNAPSHOT)', 50, doc.y);
      doc.moveDown(0.5);

      // Table header
      const col = { date: 50, campaign: 130, hash: 270, amount: 450 };
      const tableHeaderY = doc.y;

      doc.font('Helvetica-Bold').fontSize(9).fillColor('#000000');
      doc.text('Data/Hora', col.date, tableHeaderY, { width: 75 });
      doc.text('Campanha', col.campaign, tableHeaderY, { width: 135 });
      doc.text('Hash (Polygon TX)', col.hash, tableHeaderY, { width: 175 });
      doc.text('Valor (EUR)', col.amount, tableHeaderY, {
        width: 95,
        align: 'right',
      });

      let tableY = tableHeaderY + 16;
      doc
        .moveTo(50, tableY)
        .lineTo(545, tableY)
        .strokeColor('#999999')
        .stroke();
      tableY += 4;

      // Table rows
      const details: any[] = report.details || [];
      doc.font('Helvetica').fontSize(9).fillColor('#000000');

      for (const d of details) {
        const dateStr = new Date(d.date).toLocaleString('pt-PT');
        const campaign = d.campaignTitle || 'N/A';
        const hash = d.txHash || 'N/A';
        const amount = `${Number(d.amount || 0).toFixed(2)} €`;

        doc.text(dateStr, col.date, tableY, { width: 75 });
        doc.text(campaign, col.campaign, tableY, { width: 135 });
        doc.text(hash, col.hash, tableY, { width: 175 });
        doc.text(amount, col.amount, tableY, { width: 95, align: 'right' });

        tableY += 16;
        doc
          .moveTo(50, tableY - 2)
          .lineTo(545, tableY - 2)
          .strokeColor('#cccccc')
          .stroke();
      }

      // Total row
      tableY += 4;
      const total = `${Number(report.totalDonated || 0).toFixed(2)} €`;
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('TOTAL DOADO', col.date, tableY, {
          width: col.amount - col.date - 10,
          align: 'right',
        });
      doc.text(total, col.amount, tableY, { width: 95, align: 'right' });

      doc.moveDown(4);

      // ── 4. LEGAL FOOTER ──────────────────────────────────────────────────────

      doc
        .font('Helvetica-Oblique')
        .fontSize(9)
        .fillColor('#666666')
        .text(
          'O presente documento serve de comprovativo para efeitos do Estatuto dos Benefícios Fiscais, ' +
            'o donativo é concedido sem contrapartidas nos termos do Estatuto do Mecenato.',
          50,
          doc.y,
          { width: 495, align: 'justify' },
        );

      doc.end();
    });
  }
}
