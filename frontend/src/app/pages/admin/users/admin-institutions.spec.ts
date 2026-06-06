import { TestBed } from '@angular/core/testing';
import { AdminInstitutionsComponent } from './admin-institutions';
import { AdminUsersService } from '../services/admin-users.service';
import { of, throwError } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';

describe('AdminInstitutionsComponent', () => {
  let mockUsersService: any;

  beforeEach(() => {
    mockUsersService = { getInstitutions: jasmine.createSpy('getInstitutions').and.returnValue(of([])) };

    TestBed.configureTestingModule({
      imports: [AdminInstitutionsComponent, RouterTestingModule],
      providers: [{ provide: AdminUsersService, useValue: mockUsersService }]
    });
  });

  it('loads institutions and clears loading flag', () => {
    const items = [{ id: 'i1', name: 'Inst' }];
    mockUsersService.getInstitutions.and.returnValue(of(items));

    const fixture = TestBed.createComponent(AdminInstitutionsComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockUsersService.getInstitutions).toHaveBeenCalled();
    expect(comp.institutions().length).toBe(1);
    expect(comp.institutions()[0].name).toBe('Inst');
    expect(comp.isLoading()).toBeFalse();
  });

  it('handles error and clears loading flag', () => {
    mockUsersService.getInstitutions.and.returnValue(throwError(() => new Error('fail')));

    const fixture = TestBed.createComponent(AdminInstitutionsComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(comp.institutions()).toEqual([]);
    expect(comp.isLoading()).toBeFalse();
  });
});
