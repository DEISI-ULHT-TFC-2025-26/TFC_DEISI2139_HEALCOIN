import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Login } from '../pages/login/login';
import { AuthSessionService } from '../auth/auth-session.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authService: jasmine.SpyObj<AuthSessionService>;
  let router: Router;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthSessionService', [
      'login',
      'getRole',
      'getDashboardPathByRole',
    ]);

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthSessionService, useValue: authServiceSpy }],
    }).compileComponents();

    authService = TestBed.inject(AuthSessionService) as jasmine.SpyObj<AuthSessionService>;
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates component and starts in donor tab', () => {
    expect(component).toBeTruthy();
    expect(component.activeTab()).toBe('donor');
  });

  it('switches tab with setTab', () => {
    component.setTab('institution');
    expect(component.activeTab()).toBe('institution');
  });

  it('does not submit when form is invalid', () => {
    component.onSubmit();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('marks controls as touched when trying to submit invalid form', () => {
    component.onSubmit();

    expect(component.emailControl.touched).toBeTrue();
    expect(component.passwordControl.touched).toBeTrue();
  });

  it('tracks submit attempt state when form submit is invalid', () => {
    expect(component.hasSubmitAttempt()).toBeFalse();

    component.onSubmit();

    expect(component.hasSubmitAttempt()).toBeTrue();
  });

  it('submits login and navigates on success', async () => {
    authService.login.and.returnValue(of({ access_token: 'jwt', role: 'donor' }));
    authService.getRole.and.returnValue('donor');
    authService.getDashboardPathByRole.and.returnValue('/dashboard');

    component.form.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.onSubmit();

    await Promise.resolve();

    expect(authService.login).toHaveBeenCalledWith({ email: 'john@example.com', password: 'password123' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('sets user-friendly message on 401', () => {
    authService.login.and.returnValue(throwError(() => ({ status: 401 })));

    component.form.setValue({
      email: 'john@example.com',
      password: 'badpass1',
    });

    component.onSubmit();

    expect(component.errorMessage()).toContain('incorretos');
  });
});
