import { TestBed } from '@angular/core/testing';
import { DonorDashboard } from './donor-dashboard';
import { of, throwError } from 'rxjs';
import { DonorService } from './services/donor.service';
import { WalletService } from './services/wallet.service';
import { DonationService } from './services/donation.service';
import { DepositService } from './services/deposit.service';
import { FiscalService } from './services/fiscal.service';
import { CampaignService } from '../../campaigns/campaign.service';
import { Router } from '@angular/router';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';

describe('DonorDashboard', () => {
  let mockDonorService: any;
  let mockWalletService: any;
  let mockDonationService: any;
  let mockDepositService: any;
  let mockFiscalService: any;
  let mockCampaignService: any;
  let mockRouter: any;

  beforeEach(() => {
    mockDonorService = { getProfile: jasmine.createSpy('getProfile').and.returnValue(of(null)) };
    mockWalletService = { getBalance: jasmine.createSpy('getBalance').and.returnValue(of(null)) };
    mockDonationService = { getDonations: jasmine.createSpy('getDonations').and.returnValue(of([])) };
    mockDepositService = { getRecentDeposits: jasmine.createSpy('getRecentDeposits').and.returnValue(of([])), requestDeposit: jasmine.createSpy('requestDeposit').and.returnValue(of({})) };
    mockFiscalService = { getMyReports: jasmine.createSpy('getMyReports').and.returnValue(of([])), generateReport: jasmine.createSpy('generateReport').and.returnValue(of({})) };
    mockCampaignService = { getCampaigns: jasmine.createSpy('getCampaigns').and.returnValue(of([])) };
    mockRouter = { navigate: jasmine.createSpy('navigate') };

    TestBed.configureTestingModule({
      imports: [DonorDashboard],
      providers: [
        { provide: DonorService, useValue: mockDonorService },
        { provide: WalletService, useValue: mockWalletService },
        { provide: DonationService, useValue: mockDonationService },
        { provide: DepositService, useValue: mockDepositService },
        { provide: FiscalService, useValue: mockFiscalService },
        { provide: CampaignService, useValue: mockCampaignService },
        { provide: Router, useValue: mockRouter },
      ]
    });
    // Silence expected console.error calls from error-path tests
    spyOn(console, 'error').and.stub();
  });

  it('loads recent campaigns and flips loading flag', () => {
    const campaigns: CampaignDto[] = [{
      id: '1',
      title: 'C1',
      description: 'Desc',
      photoUrl: null,
      status: 'ACTIVE',
      contractAddress: '0x123',
      targetAmount: 100,
      createdAt: '2026-05-18T00:00:00.000Z',
      institution: { id: 'inst-1', name: 'Institution' },
      raisedAmount: 25,
      progressPercent: 25,
      remainingAmount: 75,
      exceededAmount: 0,
    }];
    mockCampaignService.getCampaigns.and.returnValue(of(campaigns));

    const fixture = TestBed.createComponent(DonorDashboard);
    const comp = fixture.componentInstance;

    comp.loadRecentCampaigns();

    expect(mockCampaignService.getCampaigns).toHaveBeenCalledWith({ limit: 3, sort: 'desc' });
    expect(comp.recentCampaigns()).toEqual(campaigns);
    expect(comp.isLoadingCampaigns()).toBeFalse();
  });

  it('setTopUpAmount parses strings and numbers correctly', () => {
    const fixture = TestBed.createComponent(DonorDashboard);
    const comp = fixture.componentInstance;

    comp.setTopUpAmount('250');
    expect(comp.topUpAmount()).toBe(250);

    comp.setTopUpAmount(123);
    expect(comp.topUpAmount()).toBe(123);

    comp.setTopUpAmount('abc');
    expect(comp.topUpAmount()).toBe(0);
  });

  it('confirmTopUp posts deposit and refreshes deposits', () => {
    const fixture = TestBed.createComponent(DonorDashboard);
    const comp = fixture.componentInstance;

    spyOn(comp, 'loadDeposits');

    comp.topUpAmount.set(150);
    comp.isTopUpModalOpen.set(true);

    comp.confirmTopUp();

    expect((TestBed.inject(DepositService) as any).requestDeposit).toHaveBeenCalledWith({ fiatAmount: 150 });
    expect(comp.isTopUpModalOpen()).toBeFalse();
    expect(comp.loadDeposits).toHaveBeenCalled();
  });

  it('generateFiscalReport handles error and sets errorMessage', () => {
    (TestBed.inject(FiscalService) as any).generateReport.and.returnValue(throwError(() => ({ error: { message: 'no donations' } })));
    const fixture = TestBed.createComponent(DonorDashboard);
    const comp = fixture.componentInstance;

    comp.fiscalYear.set(2024);

    comp.generateFiscalReport();

    expect(comp.isGeneratingFiscal()).toBeFalse();
    expect(comp.errorMessage()).toContain('no donations');
  });
});
