import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FiscalReport } from './entities/fiscal-report.entity';

// Important: use pdfmake/js/Printer and .default as found in previous runtime crash fixes
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PdfPrinter = require('pdfmake/js/Printer').default;

@Injectable()
export class PdfReceiptService {
  constructor(private readonly configService: ConfigService) {}

  async generateReceipt(report: FiscalReport): Promise<Buffer> {
    const fonts = {
      Helvetica: {
        normal: 'Helvetica',
        bold: 'Helvetica-Bold',
        italics: 'Helvetica-Oblique',
        bolditalics: 'Helvetica-BoldOblique',
      },
    };

    const printer = new PdfPrinter(fonts);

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

    const docDefinition = {
      defaultStyle: {
        font: 'Helvetica',
        fontSize: 10,
        lineHeight: 1.5,
      },
      content: [
        // 1. HEADER
        {
          columns: [
            {
              text: issuerDetails,
              width: '*',
            },
            {
              text: [
                {
                  text: 'Comprovativo de Donativo / Recibo de Mecenato\n',
                  style: 'header',
                  alignment: 'right',
                },
                { text: `Declaração N.º: ${report.id}\n`, alignment: 'right' },
                {
                  text: `Ano Fiscal: ${report.year}\n`,
                  alignment: 'right',
                },
                {
                  text: `Data de Emissão: ${emissionDate}`,
                  alignment: 'right',
                },
              ],
              width: 'auto',
            },
          ],
          margin: [0, 0, 0, 40] as const,
        },

        // 2. DONOR DETAILS
        { text: 'DADOS DO DOADOR', style: 'sectionHeader' },
        {
          table: {
            widths: ['30%', '70%'],
            body: [
              [
                'Nome:',
                `${report.donor?.firstName || ''} ${report.donor?.lastName || ''}`.trim() ||
                  'N/A',
              ],
              ['NIF:', report.donorNif || report.donor?.fiscalId || 'N/A'],
              [
                'Morada Fiscal:',
                `${report.donor?.address || 'N/A'}, ${report.donor?.zipCode || ''} ${report.donor?.district || ''}`.trim(),
              ],
            ],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 20] as const,
        },

        // 3. TRANSACTION DETAILS
        { text: 'DETALHES DAS TRANSAÇÕES (SNAPSHOT)', style: 'sectionHeader' },
        {
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto', 'auto'],
            body: [
              [
                { text: 'Data/Hora', bold: true },
                { text: 'Campanha', bold: true },
                { text: 'Hash (Polygon TX)', bold: true },
                {
                  text: 'Valor Fiduciário (EUR)',
                  bold: true,
                  alignment: 'right',
                },
              ],
              ...(report.details || []).map((d: any) => [
                new Date(d.date).toLocaleString('pt-PT'),
                d.campaignTitle || 'N/A',
                d.txHash || 'N/A',
                {
                  text: `${Number(d.amount || 0).toFixed(2)} €`,
                  alignment: 'right',
                },
              ]),
              [
                {
                  text: 'TOTAL DOADO',
                  colSpan: 3,
                  alignment: 'right',
                  bold: true,
                },
                {},
                {},
                {
                  text: `${Number(report.totalDonated || 0).toFixed(2)} €`,
                  alignment: 'right',
                  bold: true,
                },
              ],
            ],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 40] as const,
        },

        // 4. LEGAL FOOTER
        {
          text: 'O presente documento serve de comprovativo para efeitos do Estatuto dos Benefícios Fiscais, o donativo é concedido sem contrapartidas nos termos do Estatuto do Mecenato.',
          style: 'footer',
          alignment: 'justify',
        },
      ],
      styles: {
        header: {
          fontSize: 14,
          bold: true,
          margin: [0, 0, 0, 5],
        },
        sectionHeader: {
          fontSize: 12,
          bold: true,
          color: '#444444',
          margin: [0, 0, 0, 10],
        },
        footer: {
          fontSize: 9,
          italics: true,
          color: '#666666',
        },
      },
    };

    const pdfDoc = printer.createPdfKitDocument(docDefinition);

    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
      pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
      pdfDoc.on('error', (err: Error) => reject(err));
      pdfDoc.end();
    });
  }
}
