import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AdminMetricsService, AdminMetricsDto } from './admin-metrics.service';
import { environment } from '../../../../environments/environment';

describe('AdminMetricsService', () => {
  let service: AdminMetricsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AdminMetricsService]
    });

    service = TestBed.inject(AdminMetricsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getDashboardMetrics calls correct endpoint', () => {
    const mock: AdminMetricsDto = { pendingDeposits: 1, activeCampaigns: 2, activeDonors: 3, activeInstitutions: 4 };

    service.getDashboardMetrics().subscribe((res) => expect(res).toEqual(mock));

    const req = httpMock.expectOne(`${environment.apiBase}/admins/metrics`);
    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });
});
