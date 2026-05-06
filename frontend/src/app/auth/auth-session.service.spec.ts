import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthSessionService } from './auth-session.service';
import { STORAGE_KEYS } from '../shared/storage-keys';

describe('AuthSessionService', () => {
  let service: AuthSessionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthSessionService],
    });

    service = TestBed.inject(AuthSessionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('sends login request and stores session data', () => {
    service.login({ email: 'john@example.com', password: 'password123' }).subscribe((response) => {
      expect(response.access_token).toBe('jwt-token');
      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe('jwt-token');
      expect(localStorage.getItem(STORAGE_KEYS.AUTH_ROLE)).toBe('donor');
      expect(service.isAuthenticated()).toBeTrue();
      expect(service.getRole()).toBe('donor');
    });

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'john@example.com', password: 'password123' });

    req.flush({ access_token: 'jwt-token', role: 'donor' });
  });

  it('sends donor signup request', () => {
    const donor = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'password123',
      address: 'Rua A',
      country: 'PT',
      fiscalId: '123456789',
    };

    service.signup(donor).subscribe((response) => {
      expect(response.id).toBe('1');
    });

    const req = httpMock.expectOne('/api/v1/donors');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(donor);
    req.flush({ id: '1' });
  });

  it('clears storage on signOut', () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'x');
    localStorage.setItem(STORAGE_KEYS.AUTH_ROLE, 'donor');

    service.signOut();

    expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.AUTH_ROLE)).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.getRole()).toBeNull();
  });

  it('returns dashboard path by role', () => {
    expect(service.getDashboardPathByRole('donor')).toBe('/dashboard');
    expect(service.getDashboardPathByRole('institution')).toBe('/institution-dashboard');
    expect(service.getDashboardPathByRole(null)).toBe('/login');
  });

  it('extracts user id from jwt token', () => {
    const payload = btoa(JSON.stringify({ sub: 'user-123' }));
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, `header.${payload}.signature`);

    expect(service.getUserIdFromToken()).toBe('user-123');
  });
});
