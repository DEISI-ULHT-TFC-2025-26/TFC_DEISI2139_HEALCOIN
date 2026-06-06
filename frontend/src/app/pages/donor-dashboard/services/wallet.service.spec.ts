import { TestBed } from '@angular/core/testing';
import { WalletService } from './wallet.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('WalletService', () => {
  let service: WalletService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [WalletService]
    });

    service = TestBed.inject(WalletService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getBalance calls /donors/balance', () => {
    service.getBalance().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/donors/balance');
    expect(req.request.method).toBe('GET');
    req.flush({ balance: 10 });
  });
});
