import { TestBed } from '@angular/core/testing';
import { DepositService } from './deposit.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('DepositService', () => {
  let service: DepositService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DepositService]
    });

    service = TestBed.inject(DepositService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requestDeposit posts to /deposits/request', () => {
    const payload = { amount: 200 } as any;
    service.requestDeposit(payload).subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/deposits/request');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({});
  });

  it('getRecentDeposits uses limit param', () => {
    service.getRecentDeposits(3).subscribe();
    const req = httpMock.expectOne(r => r.url === environment.apiBase + '/deposits');
    expect(req.request.params.get('limit')).toBe('3');
    req.flush([]);
  });

  it('getAllDeposits calls base /deposits', () => {
    service.getAllDeposits().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/deposits');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
