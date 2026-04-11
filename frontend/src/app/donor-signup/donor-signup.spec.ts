import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DonorSignup } from '../pages/donor-signup/donor-signup';
import { AuthSessionService } from '../auth/auth-session.service';

describe('DonorSignup', () => {
  let component: DonorSignup;
  let fixture: ComponentFixture<DonorSignup>;
  let authService: jasmine.SpyObj<AuthSessionService>;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthSessionService', ['signup']);

    await TestBed.configureTestingModule({
      imports: [DonorSignup],
      providers: [provideRouter([]), { provide: AuthSessionService, useValue: authServiceSpy }],
    }).compileComponents();

    authService = TestBed.inject(AuthSessionService) as jasmine.SpyObj<AuthSessionService>;
    fixture = TestBed.createComponent(DonorSignup);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates component', () => {
    expect(component).toBeTruthy();
  });

  it('keeps form invalid when passwords do not match', () => {
    component.form.setValue({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'password123',
      confirmPassword: 'password456',
      address: 'Rua Principal 1',
      country: 'PT',
      fiscalId: '123456789',
    });

    expect(component.form.invalid).toBeTrue();
  });

  it('does not submit when form is invalid', () => {
    component.onSubmit();
    expect(authService.signup).not.toHaveBeenCalled();
  });

  it('marks controls as touched when trying to submit invalid form', () => {
    component.onSubmit();

    expect(component.firstNameControl.touched).toBeTrue();
    expect(component.emailControl.touched).toBeTrue();
    expect(component.passwordControl.touched).toBeTrue();
  });

  it('tracks submit attempt state when form submit is invalid', () => {
    expect(component.hasSubmitAttempt()).toBeFalse();

    component.onSubmit();

    expect(component.hasSubmitAttempt()).toBeTrue();
  });

  it('submits signup data and shows success message', () => {
    authService.signup.and.returnValue(of({ id: '1' }));

    component.form.setValue({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'password123',
      confirmPassword: 'password123',
      address: 'Rua Principal 1',
      country: 'PT',
      fiscalId: '123456789',
    });

    component.onSubmit();

    expect(authService.signup).toHaveBeenCalledWith({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'password123',
      address: 'Rua Principal 1',
      country: 'PT',
      fiscalId: '123456789',
    });
    expect(component.successMessage()).toContain('Conta criada');
  });

  it('shows duplicate email message on 409', () => {
    authService.signup.and.returnValue(throwError(() => ({ status: 409 })));

    component.form.setValue({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'password123',
      confirmPassword: 'password123',
      address: 'Rua Principal 1',
      country: 'PT',
      fiscalId: '123456789',
    });

    component.onSubmit();

    expect(component.errorMessage()).toContain('registado');
  });
});
