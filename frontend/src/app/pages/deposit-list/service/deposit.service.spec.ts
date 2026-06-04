import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { DepositListService } from './deposit.service';
import { environment } from '../../../../environments/environment';

describe('DepositListService', () => {
  let service: DepositListService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DepositListService]
    });

    service = TestBed.inject(DepositListService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getDeposits without limit calls API', () => {
    service.getDeposits().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/deposits');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('getDeposits with limit sets param', () => {
    service.getDeposits(10).subscribe();
    const req = httpMock.expectOne(r => r.url === environment.apiBase + '/deposits');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush([]);
  });

  it('requestTopUp posts to /request', () => {
    const payload = { amount: 100 } as any;
    service.requestTopUp(payload).subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/deposits/request');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true });
  });
});
