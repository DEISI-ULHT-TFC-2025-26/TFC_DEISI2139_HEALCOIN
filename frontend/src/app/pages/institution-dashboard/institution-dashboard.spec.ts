import { TestBed } from '@angular/core/testing';
import { InstitutionDashboard } from './institution-dashboard';
import { InstitutionDashboardService } from './services/institution-dashboard.service';
import { of } from 'rxjs';
import { LucideAngularModule, LayoutDashboard, Plus, Heart, ArrowRight } from 'lucide-angular';
import { RouterTestingModule } from '@angular/router/testing';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import { CreateCampaignModal } from '../shared/create-campaign-modal/create-campaign-modal';

describe('InstitutionDashboard', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getMyCampaigns: jasmine.createSpy('getMyCampaigns').and.returnValue(of([]))
    };

    TestBed.configureTestingModule({
      imports: [InstitutionDashboard, RouterTestingModule, CampaignCard, CreateCampaignModal, LucideAngularModule.pick({ LayoutDashboard, Plus, Heart, ArrowRight })],
      providers: [
        { provide: InstitutionDashboardService, useValue: mockService }
      ]
    });
  });

  it('loads campaigns on init', () => {
    const fixture = TestBed.createComponent(InstitutionDashboard);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getMyCampaigns).toHaveBeenCalledWith(5);
    expect(comp.isLoading()).toBeFalse();
    expect(comp.campaigns().length).toBe(0);
  });
});
