import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { FiscalController } from '../src/fiscal/fiscal.controller';
import { FiscalService } from '../src/fiscal/fiscal.service';
import { PdfReceiptService } from '../src/fiscal/pdf-receipt.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';

jest.mock('pdfmake/js/printer', () => ({ default: jest.fn() }), {
  virtual: true,
});

describe('Fiscal PDF endpoint (e2e)', () => {
  let app: INestApplication<App>;

  const mockReport = {
    id: 'report-1',
    year: 2025,
    generatedAt: new Date('2025-12-31T10:00:00.000Z'),
    donor: {
      firstName: 'Ana',
      lastName: 'Silva',
      fiscalId: '123456789',
      address: 'Rua A',
      zipCode: '1000-001',
      district: 'Lisboa',
    },
    donorNif: '123456789',
    details: [],
    totalDonated: 150,
  };

  const mockPdfBuffer = Buffer.from('%PDF-1.4 mock receipt');

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [FiscalController],
      providers: [
        {
          provide: FiscalService,
          useValue: {
            findById: jest.fn().mockResolvedValue(mockReport),
            findCurrent: jest.fn(),
            findMyReports: jest.fn(),
            findAllReports: jest.fn(),
            generateReport: jest.fn(),
          },
        },
        {
          provide: PdfReceiptService,
          useValue: {
            generateReceipt: jest.fn().mockResolvedValue(mockPdfBuffer),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<{ user?: { userId: string } }>();
          req.user = { userId: 'donor-1' };
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const binaryParser = (res: any, callback: (error: Error | null, body: Buffer) => void) => {
    const data: Buffer[] = [];
    res.on('data', (chunk: Buffer) => data.push(chunk));
    res.on('end', () => callback(null, Buffer.concat(data)));
  };

  it('downloads PDF with attachment headers and non-empty body', async () => {
    const response = await request(app.getHttpServer())
      .get('/fiscal/report-1/pdf')
      .set('Authorization', 'Bearer test-token')
      .buffer(true)
      .parse(binaryParser)
      .expect(200);

    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename=recibo-mecenato-2025.pdf',
    );
    expect(response.headers['content-length']).toBe(String(mockPdfBuffer.length));
    expect(response.body).toBeInstanceOf(Buffer);
    expect(response.body.length).toBeGreaterThan(0);
  });
});
