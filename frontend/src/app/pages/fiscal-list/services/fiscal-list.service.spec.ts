import { TestBed } from '@angular/core/testing';
import { FiscalListService } from './fiscal-list.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('FiscalListService', () => {
  let service: FiscalListService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [FiscalListService]
    });

    service = TestBed.inject(FiscalListService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getAllReports calls /fiscal/my', () => {
    service.getAllReports().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/fiscal/my');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('generateReport posts year to /fiscal/generate', () => {
    service.generateReport(2025).subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/fiscal/generate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ year: 2025 });
    req.flush({});
  });

  it('getReportById calls /fiscal/:id', () => {
    service.getReportById('r1').subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/fiscal/r1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('downloadReportPdf calls /fiscal/:id/pdf with blob responseType', () => {
    service.downloadReportPdf('r1').subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/fiscal/r1/pdf');
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob());
  });
});
