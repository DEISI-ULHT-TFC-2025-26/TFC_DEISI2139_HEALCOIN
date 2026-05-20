import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Navbar } from './navbar';
import { AuthSessionService } from '../../auth/auth-session.service';
import { DonorService } from '../../pages/donor-dashboard/services/donor.service';
import { InstitutionService } from '../../pages/institution-profile/institution.service';
import { BehaviorSubject } from 'rxjs';
import { of } from 'rxjs';

describe('Navbar Component', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let authService: jasmine.SpyObj<AuthSessionService>;
  let donorService: jasmine.SpyObj<DonorService>;
  let institutionService: jasmine.SpyObj<InstitutionService>;
  let router: Router;
  let authState$: BehaviorSubject<boolean>;

  beforeEach(async () => {
    authState$ = new BehaviorSubject<boolean>(false);

    const authServiceSpy = jasmine.createSpyObj('AuthSessionService', [
      'getDashboardPathByRole',
      'getRole',
      'signOut',
      'getInitials',
      'setInitials',
      'getInitialsFromEmail'
    ], {
      isAuthenticated$: authState$.asObservable()
    });
    const donorServiceSpy = jasmine.createSpyObj('DonorService', ['getProfile']);
    donorServiceSpy.getProfile.and.returnValue(of({ initials: 'JS' } as any));

    const institutionServiceSpy = jasmine.createSpyObj('InstitutionService', ['getMyProfile']);
    institutionServiceSpy.getMyProfile.and.returnValue(of({ initials: 'IS' } as any));

    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authServiceSpy },
        { provide: DonorService, useValue: donorServiceSpy },
        { provide: InstitutionService, useValue: institutionServiceSpy }
      ]
    }).compileComponents();

    authService = TestBed.inject(AuthSessionService) as jasmine.SpyObj<AuthSessionService>;
    donorService = TestBed.inject(DonorService) as jasmine.SpyObj<DonorService>;
    institutionService = TestBed.inject(InstitutionService) as jasmine.SpyObj<InstitutionService>;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    authState$.complete();
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize menu as closed', () => {
      expect(component.isMenuOpen()).toBe(false);
    });

    it('should initialize dark mode as off', () => {
      expect(component.isDark()).toBe(false);
    });
  });

  describe('Theme Toggle', () => {
    it('should toggle theme', () => {
      expect(component.isDark()).toBe(false);
      component.toggleTheme();
      expect(component.isDark()).toBe(true);
      component.toggleTheme();
      expect(component.isDark()).toBe(false);
    });

    it('should add dark class to document when enabling dark mode', () => {
      component.toggleTheme();
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      component.toggleTheme();
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('Menu Toggle', () => {
    it('should toggle menu open/closed', () => {
      expect(component.isMenuOpen()).toBe(false);
      component.toggleMenu();
      expect(component.isMenuOpen()).toBe(true);
      component.toggleMenu();
      expect(component.isMenuOpen()).toBe(false);
    });
  });

  describe('Navigation Links - Unauthenticated Users', () => {
    beforeEach(() => {
      authState$.next(false);
      fixture.detectChanges();
    });

    it('should display Login link pointing to /login', () => {
      const compiled = fixture.nativeElement;
      const loginLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Login')
      );

      expect(loginLinks.length).toBe(1);
      loginLinks.forEach((link: any) => {
        expect(link.getAttribute('routerLink')).toBe('/login');
      });
    });

    it('should display Registar link pointing to /donor-signup', () => {
      const compiled = fixture.nativeElement;
      const registarLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Registar')
      );

      expect(registarLinks.length).toBe(1);
      registarLinks.forEach((link: any) => {
        expect(link.getAttribute('routerLink')).toBe('/donor-signup');
      });
    });

    it('should have Registar button styled as primary (blue background)', () => {
      const compiled = fixture.nativeElement;
      const registarLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Registar')
      );

      expect(registarLinks.length).toBe(1);
      registarLinks.forEach((link: any) => {
        expect(link.classList.contains('bg-blue-600')).toBe(true);
      });
    });

    it('should have correct number of auth links (desktop and mobile)', () => {
      const compiled = fixture.nativeElement;
      // Each link appears in desktop and mobile versions
      const loginLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Login')
      );
      const registarLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Registar')
      );

      expect(loginLinks.length).toBe(1);
      expect(registarLinks.length).toBe(1);
    });
  });

  describe('Navigation Links - Authenticated Users', () => {
    beforeEach(() => {
      authService.getRole.and.returnValue('donor');
      authService.getDashboardPathByRole.and.returnValue('/dashboard');
      authState$.next(true);
      fixture.detectChanges();
    });

    it('should display Dashboard link instead of Login/Registar', () => {
      const compiled = fixture.nativeElement;

      // Dashboard link should exist
      const dashboardLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Dashboard')
      );
      expect(dashboardLinks.length).toBeGreaterThan(0);

      // Login/Registar links should not show
      const loginLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Login')
      );
      const registarLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Registar')
      );

      expect(loginLinks.length).toBe(0);
      expect(registarLinks.length).toBe(0);
    });

    it('should display Logout button instead of Login/Registar', () => {
      const compiled = fixture.nativeElement;

      // Logout button should exist
      // open avatar dropdown to reveal logout
      const avatarBtn = compiled.querySelector('#navbar-avatar-btn') as HTMLElement;
      if (avatarBtn) {
        avatarBtn.click();
        fixture.detectChanges();
      }

      const logoutButtons = Array.from(compiled.querySelectorAll('button')).filter(
        (btn: any) => btn.textContent.includes('Sair')
      );

      expect(logoutButtons.length).toBe(1);
    });

    it('should call signOut and navigate to login on logout', () => {
      component.logout();

      expect(authService.signOut).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('Logo and Branding', () => {
    it('should have logo linking to home', () => {
      const compiled = fixture.nativeElement;
      const logoLink = compiled.querySelector('a[routerLink="/"]');

      expect(logoLink).toBeTruthy();
      expect(logoLink.textContent).toContain('Smile Step Foundation');
    });
  });

  describe('Mobile vs Desktop Layout', () => {
    it('should have both desktop and mobile auth sections', () => {
      const compiled = fixture.nativeElement;

      // Desktop section (hidden md:flex)
      const desktopSection = compiled.querySelector('.hidden.md\\:flex');
      expect(desktopSection).toBeTruthy();

      // Mobile section (flex md:hidden)
      const mobileToggle = compiled.querySelector('.md\\:hidden');
      expect(mobileToggle).toBeTruthy();
    });

    it('should toggle mobile menu', () => {
      expect(component.isMenuOpen()).toBe(false);

      component.toggleMenu();
      fixture.detectChanges();

      expect(component.isMenuOpen()).toBe(true);

      component.toggleMenu();
      fixture.detectChanges();

      expect(component.isMenuOpen()).toBe(false);
    });
  });

  describe('Dark Mode Toggle Button', () => {
    it('should have theme toggle button', () => {
      const compiled = fixture.nativeElement;
      const themeButtons = Array.from(compiled.querySelectorAll('button')).filter(
        (btn: any) => btn.getAttribute('aria-label')?.includes('Alternar tema')
      );

      expect(themeButtons.length).toBeGreaterThan(0);
    });

    it('should toggle dark mode class on document', () => {
      document.documentElement.classList.remove('dark');

      component.toggleTheme();
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      component.toggleTheme();
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('Link Routes Correctness', () => {
    it('should redirect Registar users to donor signup page', () => {
      authState$.next(false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const registarLinks = Array.from(compiled.querySelectorAll('a[routerLink="/donor-signup"]'));

      expect(registarLinks.length).toBe(1);
      registarLinks.forEach((link: any) => {
        expect(link.textContent.trim()).toContain('Registar');
      });
    });

    it('should NOT link Registar to login page', () => {
      authState$.next(false);
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const registarLinks = Array.from(compiled.querySelectorAll('a')).filter(
        (link: any) => link.textContent.includes('Registar')
      );

      registarLinks.forEach((link: any) => {
        expect(link.getAttribute('routerLink')).toBe('/donor-signup');
        expect(link.getAttribute('routerLink')).not.toBe('/login');
      });
    });

    it('should link Dashboard to correct path based on user role', () => {
      authService.getRole.and.returnValue('donor');
      authService.getDashboardPathByRole.and.returnValue('/dashboard');
      authState$.next(true);
      fixture.detectChanges();

      expect(component.dashboardPath).toBe('/dashboard');
    });
  });
});
