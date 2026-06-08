import { TestBed } from '@angular/core/testing';
import { AdminLayoutComponent } from './admin-layout';
import { of } from 'rxjs';
import { AuthSessionService } from '../../auth/auth-session.service';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

describe('AdminLayoutComponent', () => {
  let mockAuth: any;
  let mockRouter: any;

  beforeEach(() => {
    mockAuth = {
      getInitialsFromEmail: jasmine.createSpy('getInitialsFromEmail').and.returnValue('AL'),
      signOut: jasmine.createSpy('signOut')
    };
    mockRouter = { navigate: jasmine.createSpy('navigate') };

    TestBed.configureTestingModule({
      imports: [AdminLayoutComponent, RouterTestingModule],
      providers: [
        { provide: AuthSessionService, useValue: mockAuth }
      ]
    });
  });

  it('initializes initials from auth service', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();
    expect(comp.userInitials()).toBe('AL');
  });

  it('logout calls auth signOut and navigates to admin/login', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    const comp = fixture.componentInstance;

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    comp.logout();
    expect(mockAuth.signOut).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('toggles sidebar and dropdown state', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    const comp = fixture.componentInstance;

    comp.toggleSidebar();
    expect(comp.isSidebarOpen()).toBeTrue();

    comp.toggleDropdown();
    expect(comp.isDropdownOpen()).toBeTrue();
  });

  it('closes the sidebar on outside click on small screens', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    const comp = fixture.componentInstance;

    Object.defineProperty(window, 'innerWidth', { value: 800, configurable: true });
    comp.isSidebarOpen.set(true);

    comp.onDocumentClick({ target: { closest: () => null } } as unknown as MouseEvent);

    expect(comp.isSidebarOpen()).toBeFalse();
  });
});
