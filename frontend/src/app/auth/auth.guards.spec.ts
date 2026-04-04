import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { publicOnlyGuard, roleGuard } from './auth.guards';
import { AuthSessionService } from './auth-session.service';

describe('Auth Guards', () => {
  let authService: jasmine.SpyObj<AuthSessionService>;
  let router: jasmine.SpyObj<Router>;
  let mockRoute: ActivatedRouteSnapshot;
  let mockState: RouterStateSnapshot;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthSessionService', [
      'isAuthenticated',
      'getRole',
      'getDashboardPathByRole'
    ]);
    const routerSpy = jasmine.createSpyObj('Router', ['createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthSessionService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    authService = TestBed.inject(AuthSessionService) as jasmine.SpyObj<AuthSessionService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    mockRoute = {} as ActivatedRouteSnapshot;
    mockState = { url: '/' } as RouterStateSnapshot;
  });

  describe('publicOnlyGuard', () => {
    it('should allow access for unauthenticated users', () => {
      authService.isAuthenticated.and.returnValue(false);

      const result = TestBed.runInInjectionContext(() => publicOnlyGuard(mockRoute, mockState));

      expect(result).toBe(true);
    });

    it('should redirect authenticated donors to dashboard', () => {
      authService.isAuthenticated.and.returnValue(true);
      authService.getRole.and.returnValue('donor');
      authService.getDashboardPathByRole.and.returnValue('/dashboard');

      const mockUrlTree = {} as UrlTree;
      router.createUrlTree.and.returnValue(mockUrlTree);

      const result = TestBed.runInInjectionContext(() => publicOnlyGuard(mockRoute, mockState));

      expect(authService.isAuthenticated).toHaveBeenCalled();
      expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
      expect(result).toBe(mockUrlTree);
    });

    it('should redirect authenticated institutions to institution-dashboard', () => {
      authService.isAuthenticated.and.returnValue(true);
      authService.getRole.and.returnValue('institution');
      authService.getDashboardPathByRole.and.returnValue('/institution-dashboard');

      const mockUrlTree = {} as UrlTree;
      router.createUrlTree.and.returnValue(mockUrlTree);

      const result = TestBed.runInInjectionContext(() => publicOnlyGuard(mockRoute, mockState));

      expect(authService.getDashboardPathByRole).toHaveBeenCalledWith('institution');
      expect(router.createUrlTree).toHaveBeenCalledWith(['/institution-dashboard']);
      expect(result).toBe(mockUrlTree);
    });

    it('should prevent access for authenticated users', () => {
      authService.isAuthenticated.and.returnValue(true);
      authService.getRole.and.returnValue('donor');
      authService.getDashboardPathByRole.and.returnValue('/dashboard');

      const mockUrlTree = {} as UrlTree;
      router.createUrlTree.and.returnValue(mockUrlTree);

      const result = TestBed.runInInjectionContext(() => publicOnlyGuard(mockRoute, mockState));

      expect(result).not.toBe(true);
      expect(router.createUrlTree).toHaveBeenCalled();
    });
  });

  describe('roleGuard', () => {
    describe('with donor role', () => {
      let donorGuard: any;

      beforeEach(() => {
        donorGuard = roleGuard('donor');
      });

      it('should allow donor access to donor-protected routes', () => {
        authService.isAuthenticated.and.returnValue(true);
        authService.getRole.and.returnValue('donor');

        const result = TestBed.runInInjectionContext(() => donorGuard(mockRoute, mockState));

        expect(result).toBe(true);
      });

      it('should deny institution access to donor-protected routes', () => {
        authService.isAuthenticated.and.returnValue(true);
        authService.getRole.and.returnValue('institution');
        authService.getDashboardPathByRole.and.returnValue('/institution-dashboard');

        const mockUrlTree = {} as UrlTree;
        router.createUrlTree.and.returnValue(mockUrlTree);

        const result = TestBed.runInInjectionContext(() => donorGuard(mockRoute, mockState));

        expect(result).not.toBe(true);
        expect(router.createUrlTree).toHaveBeenCalledWith(['/institution-dashboard']);
      });

      it('should redirect unauthenticated users to login', () => {
        authService.isAuthenticated.and.returnValue(false);

        const mockUrlTree = {} as UrlTree;
        router.createUrlTree.and.returnValue(mockUrlTree);

        const result = TestBed.runInInjectionContext(() => donorGuard(mockRoute, mockState));

        expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
        expect(result).toBe(mockUrlTree);
      });

      it('should check authentication status first', () => {
        authService.isAuthenticated.and.returnValue(false);

        const mockUrlTree = {} as UrlTree;
        router.createUrlTree.and.returnValue(mockUrlTree);

        TestBed.runInInjectionContext(() => donorGuard(mockRoute, mockState));

        expect(authService.isAuthenticated).toHaveBeenCalled();
        expect(router.createUrlTree).toHaveBeenCalled();
      });
    });

    describe('with institution role', () => {
      let institutionGuard: any;

      beforeEach(() => {
        institutionGuard = roleGuard('institution');
      });

      it('should allow institution access to institution-protected routes', () => {
        authService.isAuthenticated.and.returnValue(true);
        authService.getRole.and.returnValue('institution');

        const result = TestBed.runInInjectionContext(() => institutionGuard(mockRoute, mockState));

        expect(result).toBe(true);
      });

      it('should deny donor access to institution-protected routes', () => {
        authService.isAuthenticated.and.returnValue(true);
        authService.getRole.and.returnValue('donor');
        authService.getDashboardPathByRole.and.returnValue('/dashboard');

        const mockUrlTree = {} as UrlTree;
        router.createUrlTree.and.returnValue(mockUrlTree);

        const result = TestBed.runInInjectionContext(() => institutionGuard(mockRoute, mockState));

        expect(result).not.toBe(true);
        expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
      });

      it('should redirect unauthenticated users to login', () => {
        authService.isAuthenticated.and.returnValue(false);

        const mockUrlTree = {} as UrlTree;
        router.createUrlTree.and.returnValue(mockUrlTree);

        const result = TestBed.runInInjectionContext(() => institutionGuard(mockRoute, mockState));

        expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
        expect(result).toBe(mockUrlTree);
      });
    });
  });
});
