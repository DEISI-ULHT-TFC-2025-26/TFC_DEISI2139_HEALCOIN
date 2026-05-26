import { TestBed } from '@angular/core/testing';
import { DonationList } from './donation-list';
import { DonationListService } from './services/donation-list.service';
import { of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, Wallet, Search, ArrowLeft, Info } from 'lucide-angular';

describe('DonationList', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getDonationsPaginated: jasmine.createSpy('getDonationsPaginated').and.returnValue(of({ data: [], total: 0, lastPage: 1 })),
    };

    TestBed.configureTestingModule({
      imports: [DonationList, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, Wallet, Search, Info })],
      providers: [
        { provide: DonationListService, useValue: mockService }
      ]
    });
  });

  it('loads donations on init', () => {
    const fixture = TestBed.createComponent(DonationList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getDonationsPaginated).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
  });
});
