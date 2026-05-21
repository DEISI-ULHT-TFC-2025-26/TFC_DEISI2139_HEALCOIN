import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LandingPageComponent } from './landing-page';
import { CampaignService } from '../../campaigns/campaign.service';
import { AuthSessionService } from '../../auth/auth-session.service';
import { of } from 'rxjs';
import { LucideAngularModule, Search, Heart } from 'lucide-angular';
import { RouterTestingModule } from '@angular/router/testing';

describe('LandingPageComponent', () => {
  let mockCampaignService: any;
  let mockAuth: any;

  beforeEach(() => {
    mockCampaignService = { getCampaigns: jasmine.createSpy('getCampaigns').and.returnValue(of([])) };
    mockAuth = { isAuthenticated$: of(true), role$: of('donor') };

    TestBed.configureTestingModule({
      imports: [LandingPageComponent, RouterTestingModule, LucideAngularModule.pick({ Search, Heart })],
      providers: [
        { provide: CampaignService, useValue: mockCampaignService },
        { provide: AuthSessionService, useValue: mockAuth }
      ]
    });
  });

  it('initializes and loads campaigns', fakeAsync(() => {
    const fixture = TestBed.createComponent(LandingPageComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();
    tick(401);

    expect(mockCampaignService.getCampaigns).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
  }));
});
