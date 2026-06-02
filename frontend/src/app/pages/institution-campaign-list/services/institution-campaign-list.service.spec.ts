import { TestBed } from '@angular/core/testing';
import { InstitutionCampaignListService } from './institution-campaign-list.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('InstitutionCampaignListService', () => {
  let service: InstitutionCampaignListService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [InstitutionCampaignListService]
    });

    service = TestBed.inject(InstitutionCampaignListService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls the paginated API with params', () => {
    service.getMyCampaignsPaginated({ page: 1, limit: 10, status: 'ALL' }).subscribe();

    const req = httpMock.expectOne(r => r.url.endsWith('/campaigns/my/paginated'));
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('10');
    expect(req.request.params.get('status')).toBe('ALL');

    req.flush({ data: [], total: 0, page: 1, limit: 10 });
  });
});
