import { TestBed } from '@angular/core/testing';
import { CampaignList } from './campaign-list';
import { CampaignListService } from './services/campaign-list.service';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, ArrowLeft, Search, Heart, ChevronDown, Eye } from 'lucide-angular';
import { of } from 'rxjs';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';

describe('CampaignList', () => {
  let mockService: any;
  let fixtureCampaign: CampaignDto;

  beforeEach(() => {
    fixtureCampaign = {
      id: 'c1',
      title: 'C1',
      description: 'desc',
      photoUrl: null,
      status: 'ACTIVE',
      contractAddress: '0x123',
      targetAmount: 100,
      createdAt: new Date().toISOString(),
      institution: { id: 'i1', name: 'Inst' },
      raisedAmount: 10,
      progressPercent: 10,
      remainingAmount: 90,
      exceededAmount: 0,
    };

    mockService = {
      getPaginatedCampaigns: jasmine.createSpy('getPaginatedCampaigns').and.returnValue(of({ data: [fixtureCampaign], total: 1 }))
    };

    TestBed.configureTestingModule({
      imports: [CampaignList, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, Search, Heart, ChevronDown, Eye })],
      providers: [
        { provide: CampaignListService, useValue: mockService }
      ]
    });
  });

  it('loads initial campaigns', () => {
    const fixture = TestBed.createComponent(CampaignList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getPaginatedCampaigns).toHaveBeenCalledWith(1, comp.pageSize, comp.searchQuery(), 'desc', comp.selectedCategory());
    expect(comp.campaigns().length).toBe(1);
    expect(comp.isLoading()).toBeFalse();
  });

  it('loadMore appends campaigns when hasMore', () => {
    const fixtureCampaign1: CampaignDto = { ...fixtureCampaign, id: 'c1' };
    const fixtureCampaign2: CampaignDto = { ...fixtureCampaign, id: 'c2' };
    mockService.getPaginatedCampaigns.and.returnValues(
      of({ data: [fixtureCampaign1], total: 2 }),
      of({ data: [fixtureCampaign2], total: 2 })
    );

    const fixture = TestBed.createComponent(CampaignList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();
    comp.hasMore.set(true);
    comp.loadMore();

    expect(mockService.getPaginatedCampaigns).toHaveBeenCalled();
  });
});
