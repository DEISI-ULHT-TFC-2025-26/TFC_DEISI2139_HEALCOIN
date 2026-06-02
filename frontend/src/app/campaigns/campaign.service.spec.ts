import { TestBed } from '@angular/core/testing';
import { CampaignService } from './campaign.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';

describe('CampaignService', () => {
  let service: CampaignService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CampaignService]
    });

    service = TestBed.inject(CampaignService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('builds params for getCampaigns', () => {
    service.getCampaigns({ limit: 5, search: 'test', sort: 'desc' }).subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.apiBase}/campaigns`);
    expect(req.request.params.get('limit')).toBe('5');
    expect(req.request.params.get('search')).toBe('test');
    expect(req.request.params.get('sort')).toBe('desc');

    req.flush([]);
  });
});
