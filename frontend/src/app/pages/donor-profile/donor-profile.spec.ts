import { TestBed } from '@angular/core/testing';
import { DonorProfile } from './donor-profile';
import { DonorService } from '../donor-dashboard/services/donor.service';
import { WalletService } from '../donor-dashboard/services/wallet.service';
import { of } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, ArrowLeft, XCircle, User, MapPin, Shield, Wallet } from 'lucide-angular';

describe('DonorProfile', () => {
  let mockDonorService: any;
  let mockWalletService: any;

  beforeEach(() => {
    mockDonorService = {
      getProfile: jasmine.createSpy('getProfile').and.returnValue(of({
        userId: 'u1', firstName: 'Ana', lastName: 'Silva', email: 'a@b.com', initials: 'AS', role: 'DONOR', createdAt: new Date().toISOString()
      }))
    };

    mockWalletService = {
      getBalance: jasmine.createSpy('getBalance').and.returnValue(of({ address: '0xabc' }))
    };

    TestBed.configureTestingModule({
      imports: [DonorProfile, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, XCircle, User, MapPin, Shield, Wallet })],
      providers: [
        { provide: DonorService, useValue: mockDonorService },
        { provide: WalletService, useValue: mockWalletService }
      ]
    });
  });

  it('loads profile and wallet on init', () => {
    const fixture = TestBed.createComponent(DonorProfile);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockDonorService.getProfile).toHaveBeenCalled();
    expect(mockWalletService.getBalance).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
    expect(comp.isLoadingWallet()).toBeFalse();
    expect(comp.profile()!.email).toBe('a@b.com');
    expect(comp.wallet()!.address).toBe('0xabc');
  });
});
