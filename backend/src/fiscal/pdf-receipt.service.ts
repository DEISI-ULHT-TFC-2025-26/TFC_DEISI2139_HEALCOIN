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

      // ── Column layout ──────────────────────────────────────────────────────
      // date: wider (110px) to fit "11/06/2026, 17:45:30" without wrapping
      // hash: narrowed to 140px (truncated anyway); campaign: 130px; amount: 95px
      const col = { date: 50, campaign: 165, hash: 300, amount: 450 };
      const colW = { date: 110, campaign: 130, hash: 145, amount: 95 };
      const ROW_PAD = 6; // vertical padding between text and separator line
      const BOTTOM_MARGIN = 100; // min space at page bottom before adding a new page

      /** Truncate a hex hash to "0xABCDE...12345" format */
      const truncateHash = (hash: string): string => {
        if (!hash || hash === 'N/A' || hash.length <= 16) return hash;
        return `${hash.slice(0, 7)}...${hash.slice(-5)}`;
      };

      /** Draw the table header row at a given Y position */
      const drawTableHeader = (y: number): void => {
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#000000');
        doc.text('Data/Hora',         col.date,     y, { width: colW.date });
        doc.text('Campanha',          col.campaign, y, { width: colW.campaign });
        doc.text('Hash (Polygon TX)', col.hash,     y, { width: colW.hash });
        doc.text('Valor (EUR)',        col.amount,   y, { width: colW.amount, align: 'right' });
      };

      const tableHeaderY = doc.y;
      drawTableHeader(tableHeaderY);

      let tableY = tableHeaderY + 16;
      doc.moveTo(50, tableY).lineTo(545, tableY).strokeColor('#999999').stroke();
      tableY += 4;

      // ── Table rows ──────────────────────────────────────────────────────────
      const details: any[] = report.details || [];
      doc.font('Helvetica').fontSize(9).fillColor('#000000');

      for (const d of details) {
        const dateStr  = new Date(d.date).toLocaleString('pt-PT');
        const campaign = d.campaignTitle || 'N/A';
        const hash     = truncateHash(d.txHash || 'N/A');
        const amount   = `${Number(d.amount || 0).toFixed(2)} €`;

        // ── Dynamic row height: measure the tallest cell ───────────────────
        const cellHeightDate = doc.heightOfString(dateStr,  { width: colW.date });
        const cellHeightCamp = doc.heightOfString(campaign, { width: colW.campaign });
        const cellHeightHash = doc.heightOfString(hash,     { width: colW.hash });
        const cellHeightAmt  = doc.heightOfString(amount,   { width: colW.amount });
        const rowHeight = Math.max(cellHeightDate, cellHeightCamp, cellHeightHash, cellHeightAmt);

        // ── Auto-pagination: new page if next row would overflow ───────────
        if (tableY + rowHeight + ROW_PAD > doc.page.height - BOTTOM_MARGIN) {
          doc.addPage();
          tableY = 50;
          drawTableHeader(tableY);
          tableY += 16;
          doc.moveTo(50, tableY).lineTo(545, tableY).strokeColor('#999999').stroke();
          tableY += 4;
          doc.font('Helvetica').fontSize(9).fillColor('#000000');
        }

        // ── Render cells ──────────────────────────────────────────────────
        doc.text(dateStr,  col.date,     tableY, { width: colW.date,     lineBreak: true });
        doc.text(campaign, col.campaign, tableY, { width: colW.campaign, lineBreak: true });
        doc.text(hash,     col.hash,     tableY, { width: colW.hash,     lineBreak: true });
        doc.text(amount,   col.amount,   tableY, { width: colW.amount,   align: 'right', lineBreak: false });

        // ── Advance Y by row height + padding, draw separator ─────────────
        tableY += rowHeight + ROW_PAD;
        doc.moveTo(50, tableY).lineTo(545, tableY).strokeColor('#cccccc').stroke();
        tableY += 4;
      }

      // ── Total row ─────────────────────────────────────────────────────────
      tableY += 4;
      const total = `${Number(report.totalDonated || 0).toFixed(2)} €`;
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('TOTAL DOADO', col.date, tableY, {
          width: col.amount - col.date - 10,
          align: 'right',
        });
      doc.text(total, col.amount, tableY, { width: colW.amount, align: 'right' });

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
