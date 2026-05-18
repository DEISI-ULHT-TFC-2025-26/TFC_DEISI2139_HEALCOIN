import { TestBed } from '@angular/core/testing';
import { CampaignCard } from './campaign-card';
import { of } from 'rxjs';
import { DonationService } from '../../pages/donor-dashboard/services/donation.service';

describe('CampaignCard', () => {
  let mockDonationService: any;

  beforeEach(() => {
    mockDonationService = { createDonation: jasmine.createSpy('createDonation').and.returnValue(of({})) };

    TestBed.configureTestingModule({
      imports: [CampaignCard],
      providers: [
        { provide: DonationService, useValue: mockDonationService }
      ]
    });
  });

  it('computes progressWidth and status labels', () => {
    const fixture = TestBed.createComponent(CampaignCard);
    const comp = fixture.componentInstance;

    comp.campaign = { id: 'c1', progressPercent: 45, status: 'ACTIVE' } as any;
    expect(comp.progressWidth).toBe('45%');
    expect(comp.statusLabel).toBe('Ativa');

    comp.campaign.progressPercent = 150;
    expect(comp.progressWidth).toBe('100%');

    comp.campaign.status = 'UNKNOWN_STATUS';
    expect(comp.statusLabel).toBe('UNKNOWN_STATUS');
  });

  it('opens and closes donation modal and confirms donation', (done) => {
    const fixture = TestBed.createComponent(CampaignCard);
    const comp = fixture.componentInstance;
    comp.campaign = { id: 'c1', progressPercent: 0, status: 'ACTIVE' } as any;

    comp.openDonationModal();
    expect(comp.isDonationModalVisible()).toBeTrue();

    comp.donationAmount.set(10);
    comp.confirmDonation();

    expect(mockDonationService.createDonation).toHaveBeenCalledWith('c1', 10);

    // allow observable next handler to run
    setTimeout(() => {
      expect(comp.isSuccess()).toBeTrue();
      comp.closeDonationModal();
      expect(comp.isDonationModalVisible()).toBeFalse();
      done();
    }, 50);
  });
});
