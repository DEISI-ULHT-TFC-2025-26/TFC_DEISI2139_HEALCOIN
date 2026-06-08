import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AdminCampaignsService, AdminCampaignDto, ReviewCampaignDto } from './admin-campaigns.service';
import { environment } from '../../../../environments/environment';

describe('AdminCampaignsService', () => {
  let service: AdminCampaignsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AdminCampaignsService]
    });

    service = TestBed.inject(AdminCampaignsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getCampaignsForReview should call paginated endpoint with default params', () => {
    const mockResponse = { data: [] as AdminCampaignDto[], meta: { page: 1 } };

    service.getCampaignsForReview().subscribe((res) => expect(res).toEqual(mockResponse));

    const req = httpMock.expectOne((request) => request.url === `${environment.apiBase}/campaigns/paginated`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('5');
    expect(req.request.params.get('sort')).toBe('desc');
    req.flush(mockResponse);
  });

  it('reviewCampaign should post review payload', () => {
    const id = 'c1';
    const review: ReviewCampaignDto = { decision: 'APPROVED', decisionHash: '0xabc' };
    const mockResponse = { message: 'reviewed' };

    service.reviewCampaign(id, review).subscribe((res) => expect(res).toEqual(mockResponse));

    const req = httpMock.expectOne(`${environment.apiBase}/campaigns/${id}/review`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(review);
    req.flush(mockResponse);
  });

  it('releaseCampaign should post empty body to release endpoint', () => {
    const id = 'c2';
    const mockResponse = { message: 'released' };

    service.releaseCampaign(id).subscribe((res) => expect(res).toEqual(mockResponse));

    const req = httpMock.expectOne(`${environment.apiBase}/campaigns/${id}/release`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush(mockResponse);
  });
});
