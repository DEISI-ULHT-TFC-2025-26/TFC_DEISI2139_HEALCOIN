import { TestBed } from '@angular/core/testing';
import { AdminDashboardComponent } from './admin-dashboard';
import { AdminDepositsService } from '../services/admin-deposits.service';
import { AdminCampaignsService } from '../services/admin-campaigns.service';
import { AdminMetricsService } from '../services/admin-metrics.service';
import { of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';

describe('AdminDashboardComponent', () => {
  let mockDeposits: any;
  let mockCampaigns: any;
  let mockMetrics: any;

  beforeEach(() => {
    mockDeposits = { getPendingDeposits: jasmine.createSpy('getPendingDeposits').and.returnValue(of([{ id: 'd1' }] )) };
    mockCampaigns = { getCampaignsForReview: jasmine.createSpy('getCampaignsForReview').and.returnValue(of({ data: [], total: 0 })) };
    mockMetrics = { getDashboardMetrics: jasmine.createSpy('getDashboardMetrics').and.returnValue(of({ users: 1 })) };

    TestBed.configureTestingModule({
      imports: [AdminDashboardComponent, RouterTestingModule],
      providers: [
        { provide: AdminDepositsService, useValue: mockDeposits },
        { provide: AdminCampaignsService, useValue: mockCampaigns },
        { provide: AdminMetricsService, useValue: mockMetrics }
      ]
    });
  });

  it('initializes observables and loads data', () => {
    const fixture = TestBed.createComponent(AdminDashboardComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockMetrics.getDashboardMetrics).toHaveBeenCalled();
    expect(mockDeposits.getPendingDeposits).toHaveBeenCalled();
    expect(mockCampaigns.getCampaignsForReview).toHaveBeenCalledWith(1, 5);
    expect(comp.isLoading()).toBeFalse();
  });
});
