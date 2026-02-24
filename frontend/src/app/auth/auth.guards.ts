import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthSessionService, UserRole } from './auth-session.service';

export const publicOnlyGuard: CanActivateFn = () => {
  const authSession = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSession.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([authSession.getDashboardPathByRole(authSession.getRole())]);
};

export const roleGuard = (requiredRole: UserRole): CanActivateFn => {
  return () => {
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
