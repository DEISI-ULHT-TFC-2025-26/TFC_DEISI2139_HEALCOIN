import { TestBed } from '@angular/core/testing';
import { AdminCampaignsComponent } from './admin-campaigns';
import { of } from 'rxjs';
import { AdminCampaignsService } from '../services/admin-campaigns.service';

describe('AdminCampaignsComponent', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getCampaignsForReview: jasmine.createSpy('getCampaignsForReview').and.returnValue(of({ data: [{ id: '1', title: 'C' }], meta: {} })),
      releaseCampaign: jasmine.createSpy('releaseCampaign').and.returnValue(of({})),
      reviewCampaign: jasmine.createSpy('reviewCampaign').and.returnValue(of({})),
    };

    TestBed.configureTestingModule({
      imports: [AdminCampaignsComponent],
      providers: [
        { provide: AdminCampaignsService, useValue: mockService }
      ]
    });
  });

  it('loads campaigns on init', () => {
    const fixture = TestBed.createComponent(AdminCampaignsComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges(); // triggers ngOnInit

    expect(mockService.getCampaignsForReview).toHaveBeenCalled();
    expect(comp.campaigns().length).toBe(1);
    expect(comp.isLoading()).toBeFalse();
  });

  it('openModal and confirm release action calls service', (done) => {
    const fixture = TestBed.createComponent(AdminCampaignsComponent);
    const comp = fixture.componentInstance;

    const campaign = { id: '1' } as any;
    comp.openModal(campaign, 'RELEASE');
    expect(comp.selectedCampaign()).toBe(campaign);
    expect(comp.modalAction()).toBe('RELEASE');

    comp.confirmAction();

    setTimeout(() => {
      expect(mockService.releaseCampaign).toHaveBeenCalledWith('1');
      expect(comp.notification()?.type).toBe('success');
      done();
    }, 50);
  });
});
