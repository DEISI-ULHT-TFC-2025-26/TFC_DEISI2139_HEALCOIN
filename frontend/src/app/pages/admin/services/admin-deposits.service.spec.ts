import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AdminDepositsService, AdminDepositDto } from './admin-deposits.service';
import { environment } from '../../../../environments/environment';

describe('AdminDepositsService', () => {
  let service: AdminDepositsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AdminDepositsService]
    });

    service = TestBed.inject(AdminDepositsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getPendingDeposits should call correct endpoint', () => {
    const mock: AdminDepositDto[] = [];

    service.getPendingDeposits().subscribe((res) => expect(res).toEqual(mock));

    const req = httpMock.expectOne(`${environment.apiBase}/deposits/pending`);
    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });

  it('approveDeposit should post to approve endpoint', () => {
    const id = 'd1';
    const mockResp = { message: 'ok', deposit: { id } as AdminDepositDto };

    service.approveDeposit(id).subscribe((res) => expect(res).toEqual(mockResp));

    const req = httpMock.expectOne(`${environment.apiBase}/deposits/${id}/approve`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush(mockResp);
  });

  it('rejectDeposit should post to reject endpoint', () => {
    const id = 'd2';
    const mockResp = { message: 'rejected', deposit: { id } as AdminDepositDto };

    service.rejectDeposit(id).subscribe((res) => expect(res).toEqual(mockResp));

    const req = httpMock.expectOne(`${environment.apiBase}/deposits/${id}/reject`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush(mockResp);
  });
});
