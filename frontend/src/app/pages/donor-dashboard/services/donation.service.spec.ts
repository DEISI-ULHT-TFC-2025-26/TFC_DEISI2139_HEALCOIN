import { TestBed } from '@angular/core/testing';
import { DonationService } from './donation.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';

describe('DonationService', () => {
  let service: DonationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DonationService]
    });

    service = TestBed.inject(DonationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getDonations without limit calls /donations/my', () => {
    service.getDonations().subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/donations/my');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush([]);
  });

  it('getDonations with limit sets param', () => {
    service.getDonations(5).subscribe();
    const req = httpMock.expectOne(r => r.url === environment.apiBase + '/donations/my');
    expect(req.request.params.get('limit')).toBe('5');
    req.flush([]);
  });

  it('createDonation posts to /donations', () => {
    service.createDonation('c1', 100).subscribe();
    const req = httpMock.expectOne(environment.apiBase + '/donations');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ campaignId: 'c1', amount: 100 });
    req.flush({});
  });
});
