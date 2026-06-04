import { TestBed } from '@angular/core/testing';
import { InstitutionProfile } from './institution-profile';
import { InstitutionService } from './institution.service';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, ArrowLeft, Shield, MapPin, User, Wallet, XCircle } from 'lucide-angular';
import { of } from 'rxjs';
import { Router } from '@angular/router';

describe('InstitutionProfile', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getMyProfile: jasmine.createSpy('getMyProfile').and.returnValue(of({ id: 'i1', name: 'Inst' }))
    };

    TestBed.configureTestingModule({
      imports: [InstitutionProfile, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, Shield, MapPin, User, Wallet, XCircle })],
      providers: [{ provide: InstitutionService, useValue: mockService }]
    });
  });

  it('loads profile on init', () => {
    const fixture = TestBed.createComponent(InstitutionProfile);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getMyProfile).toHaveBeenCalled();
    expect(comp.profile()).toEqual(jasmine.objectContaining({ id: 'i1' }));
    expect(comp.isLoading()).toBeFalse();
  });

  it('navigates back on goBack', () => {
    const fixture = TestBed.createComponent(InstitutionProfile);
    const comp = fixture.componentInstance;

    const routerSvc = TestBed.inject(Router);
    spyOn(routerSvc, 'navigate');

    comp.goBack();
    expect(routerSvc.navigate).toHaveBeenCalledWith(['/institution-dashboard']);
  });
});
