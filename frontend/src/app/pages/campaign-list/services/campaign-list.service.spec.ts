import { TestBed } from '@angular/core/testing';
import { CampaignListService } from './campaign-list.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('CampaignListService', () => {
  let service: CampaignListService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CampaignListService]
    });

    service = TestBed.inject(CampaignListService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('calls paginated endpoint with default params', () => {
    service.getPaginatedCampaigns().subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.apiBase}/campaigns/paginated`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('9');
    expect(req.request.params.get('sort')).toBe('desc');

    req.flush({ data: [], total: 0 });
  });

  it('includes search param when provided', () => {
    service.getPaginatedCampaigns(2, 5, 'needle', 'asc').subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.apiBase}/campaigns/paginated`);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('5');
    expect(req.request.params.get('search')).toBe('needle');
    expect(req.request.params.get('sort')).toBe('asc');

    req.flush({ data: [], total: 0 });
  });
});
