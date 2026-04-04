import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';

import { AuthSessionService, UserRole } from './auth-session.service';

export const publicOnlyGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authSession = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSession.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([authSession.getDashboardPathByRole(authSession.getRole())]);
};

export const roleGuard = (requiredRole: UserRole): CanActivateFn => {
  return (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const authSession = inject(AuthSessionService);
    const router = inject(Router);

    if (!authSession.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (authSession.getRole() === requiredRole) {
      return true;
    }

    return router.createUrlTree([authSession.getDashboardPathByRole(authSession.getRole())]);
  };
};
