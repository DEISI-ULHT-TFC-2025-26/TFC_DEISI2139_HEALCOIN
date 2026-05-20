import { TestBed } from '@angular/core/testing';
import { AdminLoginComponent } from './admin-login';
import { FormBuilder } from '@angular/forms';
import { AuthSessionService } from '../../auth/auth-session.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';

describe('AdminLoginComponent', () => {
  let mockAuth: any;
  let mockRouter: any;

  beforeEach(() => {
    mockAuth = {
      login: jasmine.createSpy('login').and.returnValue(of({})),
      getRole: jasmine.createSpy('getRole').and.returnValue('admin'),
      signOut: jasmine.createSpy('signOut'),
      getDashboardPathByRole: jasmine.createSpy('getDashboardPathByRole').and.returnValue('/admin')
    };
    mockRouter = { navigateByUrl: jasmine.createSpy('navigateByUrl').and.returnValue(Promise.resolve(true)) };

    TestBed.configureTestingModule({
      imports: [AdminLoginComponent, RouterTestingModule],
      providers: [
        FormBuilder,
        { provide: AuthSessionService, useValue: mockAuth }
      ]
    });
  });

  it('shows validation error when form invalid on submit', () => {
    const fixture = TestBed.createComponent(AdminLoginComponent);
    const comp = fixture.componentInstance;

    comp.onSubmit();
    expect(comp.hasSubmitAttempt()).toBeTrue();
    expect(comp.isLoading()).toBeFalse();
  });

  it('successful login navigates to admin dashboard', (done) => {
    const fixture = TestBed.createComponent(AdminLoginComponent);
    const comp = fixture.componentInstance;

    comp.form.patchValue({ email: 'a@b.com', password: 'password1' });
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    comp.onSubmit();

    setTimeout(() => {
      expect(mockAuth.login).toHaveBeenCalled();
      expect(router.navigateByUrl).toHaveBeenCalled();
      done();
    }, 20);
  });

  it('login failure sets error message', (done) => {
    mockAuth.login.and.returnValue(throwError({ status: 401 }));
    const fixture = TestBed.createComponent(AdminLoginComponent);
    const comp = fixture.componentInstance;

    comp.form.patchValue({ email: 'a@b.com', password: 'password1' });
    comp.onSubmit();

    setTimeout(() => {
      expect(comp.errorMessage()).toBe('Email ou palavra-passe incorretos.');
      done();
    }, 20);
  });
});
