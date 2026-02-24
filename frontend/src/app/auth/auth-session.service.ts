import { Injectable } from '@angular/core';

export type UserRole = 'donor' | 'institution';

@Injectable({
  providedIn: 'root'
})
export class AuthSessionService {
  private readonly tokenKey = 'healcoin_auth_token';
  private readonly roleKey = 'healcoin_user_role';

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem(this.tokenKey));
  }

  getRole(): UserRole | null {
    const role = localStorage.getItem(this.roleKey);

    if (role === 'donor' || role === 'institution') {
      return role;
    }

    return null;
  }

  signInAs(role: UserRole): void {
    localStorage.setItem(this.tokenKey, 'placeholder-session-token');
    localStorage.setItem(this.roleKey, role);
  }

  signOut(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
  }

  getDashboardPathByRole(role: UserRole | null): string {
    if (role === 'donor') {
      return '/donor-dashboard';
    }

    if (role === 'institution') {
      return '/institution-dashboard';
    }

    return '/login';
  }
}
