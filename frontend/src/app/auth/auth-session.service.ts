import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { STORAGE_KEYS } from '../shared/storage-keys';

export type UserRole = 'donor' | 'institution' | 'admin';

@Injectable({
  providedIn: 'root'
})
export class AuthSessionService {
  private http = inject(HttpClient);
  private readonly tokenKey = STORAGE_KEYS.AUTH_TOKEN;
  private readonly roleKey = STORAGE_KEYS.AUTH_ROLE;
  private readonly initialsKey = STORAGE_KEYS.AUTH_INITIALS;

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasToken());
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private roleSubject = new BehaviorSubject<UserRole | null>(this.getRoleFromStorage());
  public role$ = this.roleSubject.asObservable();

  private hasToken(): boolean {
    return Boolean(localStorage.getItem(this.tokenKey));
  }

  private getRoleFromStorage(): UserRole | null {
    const role = localStorage.getItem(this.roleKey);
    if (role === 'donor' || role === 'institution') {
      return role as UserRole;
    }
    return null;
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  getRole(): UserRole | null {
    return this.roleSubject.value;
  }

  // Example of login using proper HTTP Client and REST API flow
  // Note: DTO expects email/password
  login(credentials: any): Observable<any> {
    return this.http.post<any>(`${environment.apiBase}/auth/login`, credentials).pipe(
      tap(response => {
        if (response && response.access_token) {
          localStorage.setItem(this.tokenKey, response.access_token);
          // The backend returns role for convenience in redirection
          const role = response.role || 'donor';
          localStorage.setItem(this.roleKey, role);

          this.roleSubject.next(role as UserRole);
          this.isAuthenticatedSubject.next(true);
        }
      })
    );
  }

  // Signup for new donor accounts
  signup(donorData: any): Observable<any> {
    return this.http.post<any>(`${environment.apiBase}/donors`, donorData);
  }

  signInAs(role: UserRole): void {
    localStorage.setItem(this.tokenKey, 'placeholder-session-token');
    localStorage.setItem(this.roleKey, role);
    this.roleSubject.next(role);
    this.isAuthenticatedSubject.next(true);
  }

  signOut(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
    localStorage.removeItem(this.initialsKey);
    this.isAuthenticatedSubject.next(false);
    this.roleSubject.next(null);
  }

  /** Store user initials (called after profile is fetched) */
  setInitials(initials: string): void {
    localStorage.setItem(this.initialsKey, initials);
  }

  /** Read cached initials — returns stored value or a fallback from email */
  getInitials(): string {
    const stored = localStorage.getItem(this.initialsKey);
    if (stored) return stored;
    return this.getInitialsFromEmail();
  }

  /** Derive two-letter initials from the email in the JWT payload */
  getInitialsFromEmail(): string {
    try {
      const token = localStorage.getItem(this.tokenKey);
      if (!token) return '?';
      const payloadBase64 = token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64));
      const email: string = payload.email ?? '';
      const parts = email.split('@')[0].split(/[._-]/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return email.slice(0, 2).toUpperCase();
    } catch {
      return '?';
    }
  }

  getDashboardPathByRole(role: UserRole | null): string {
    if (role === 'donor') {
      return '/dashboard'; // As required
    }
    if (role === 'institution') {
      return '/institution-dashboard';
    }
    if (role === 'admin') {
      return '/admin';
    }
    return '/login';
  }

  getUserIdFromToken(): string | null {
    const token = localStorage.getItem(this.tokenKey);
    if (!token) return null;

    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJson = atob(payloadBase64);
      const payload = JSON.parse(payloadJson);
      return payload.sub || null;
    } catch (e) {
      console.error('Error decoding JWT token:', e);
      return null;
    }
  }
}
