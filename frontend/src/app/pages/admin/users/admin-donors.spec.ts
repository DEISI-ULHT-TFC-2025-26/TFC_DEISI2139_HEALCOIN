import { TestBed } from '@angular/core/testing';
import { AdminDonorsComponent } from './admin-donors';
import { AdminUsersService } from '../services/admin-users.service';
import { of } from 'rxjs';

describe('AdminDonorsComponent', () => {
  let mockUsersService: any;

  beforeEach(() => {
    mockUsersService = { getDonors: jasmine.createSpy('getDonors').and.returnValue(of([])) };

    TestBed.configureTestingModule({
      imports: [AdminDonorsComponent],
      providers: [
        { provide: AdminUsersService, useValue: mockUsersService }
      ]
    });
  });

  it('loads donors on init', () => {
    const fixture = TestBed.createComponent(AdminDonorsComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockUsersService.getDonors).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
    expect(comp.donors().length).toBe(0);
  });
});
