import { TestBed } from '@angular/core/testing';
import { InstitutionCampaignList } from './institution-campaign-list';
import { InstitutionCampaignListService } from './services/institution-campaign-list.service';
import { of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, ChevronDown, Plus, ArrowLeft, Heart } from 'lucide-angular';

describe('InstitutionCampaignList', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getMyCampaignsPaginated: jasmine.createSpy('getMyCampaignsPaginated').and.returnValue(of({ data: [], total: 0 }))
    };

    TestBed.configureTestingModule({
      imports: [InstitutionCampaignList, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, ChevronDown, Plus, Heart })],
      providers: [
        { provide: InstitutionCampaignListService, useValue: mockService }
      ]
    });
  });

  it('loads campaigns on init', () => {
    const fixture = TestBed.createComponent(InstitutionCampaignList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getMyCampaignsPaginated).toHaveBeenCalled();
    expect(comp.campaigns().length).toBe(0);
  });
});
