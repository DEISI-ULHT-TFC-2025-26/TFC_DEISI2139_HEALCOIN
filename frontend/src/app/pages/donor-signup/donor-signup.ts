import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  ReactiveFormsModule,
  FormBuilder,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { AuthSessionService } from '../../auth/auth-session.service';
import { HttpClientModule } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

function validateNIF(nif: string): boolean {
  const validationSets = {
    one: ['1', '2', '3', '5', '6', '8'],
    two: ['45', '70', '71', '72', '74', '75', '77', '79', '90', '91', '98', '99']
  };
  if (nif.length !== 9) return false;
  if (!validationSets.one.includes(nif.substring(0, 1)) && !validationSets.two.includes(nif.substring(0, 2))) return false;
  const nifNumbers = nif.split('').map(c => Number.parseInt(c));
  const total = nifNumbers[0] * 9 + 
    nifNumbers[1] * 8 + 
    nifNumbers[2] * 7 + 
    nifNumbers[3] * 6 + 
    nifNumbers[4] * 5 + 
    nifNumbers[5] * 4 +
    nifNumbers[6] * 3 +
    nifNumbers[7] * 2;
  const modulo11 = (Number(total) % 11);
  const checkDigit = modulo11 < 2 ? 0 : 11 - modulo11;
  return checkDigit === Number(nif[8]);
}
type CountryRule = {
  code: string;
  name: string;
  fiscalIdLabel: string;
  fiscalIdDigits: number;
  fiscalPattern: RegExp;
};

@Component({
  selector: 'app-donor-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, HttpClientModule],
  templateUrl: './donor-signup.html',
  styleUrl: './donor-signup.css',
})
export class DonorSignup {
  private fb = inject(FormBuilder);
  private authSession = inject(AuthSessionService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  // Country-specific fiscal rules are centralized here to make future expansion easy.
  private readonly countryRules: CountryRule[] = [
    {
      code: 'PT',
      name: 'Portugal',
      fiscalIdLabel: 'NIF',
      fiscalIdDigits: 9,
      fiscalPattern: /^\d{9}$/,
    },
  ];

  readonly countryOptions = this.countryRules.map(({ code, name }) => ({ code, name }));

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  showPassword = signal(false);
  showConfirmPassword = signal(false);
  hasSubmitAttempt = signal(false);

  form = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    country: ['PT', [Validators.required]],
    fiscalId: ['', [Validators.required, (control: AbstractControl) => this.fiscalIdByCountryValidator(control)]],
  }, { validators: this.passwordMatchValidator });

  constructor() {
    this.countryControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.fiscalIdControl.updateValueAndValidity();
      });
  }

  get firstNameControl() { return this.form.get('firstName')!; }
  get lastNameControl() { return this.form.get('lastName')!; }
  get emailControl() { return this.form.get('email')!; }
  get passwordControl() { return this.form.get('password')!; }
  get confirmPasswordControl() { return this.form.get('confirmPassword')!; }
  get addressControl() { return this.form.get('address')!; }
  get countryControl() { return this.form.get('country')!; }
  get fiscalIdControl() { return this.form.get('fiscalId')!; }

  private getCountryRule(countryCode: string | null | undefined): CountryRule {
    return this.countryRules.find((rule) => rule.code === countryCode) ?? this.countryRules[0];
  }

  fiscalIdLabel(): string {
    return this.getCountryRule(this.countryControl.value).fiscalIdLabel;
  }

  fiscalIdPlaceholder(): string {
    const rule = this.getCountryRule(this.countryControl.value);
    return '0'.repeat(rule.fiscalIdDigits);
  }

  fiscalIdHint(): string {
    const rule = this.getCountryRule(this.countryControl.value);
    return `O ${rule.fiscalIdLabel} deve ter exatamente ${rule.fiscalIdDigits} digitos.`;
  }

  private passwordMatchValidator(group: any) {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  private fiscalIdByCountryValidator(
    control: AbstractControl,
  ): ValidationErrors | null {
    const fiscalId = String(control.value ?? '').trim();
    if (!fiscalId) return null;

    const countryCode = control.parent?.get('country')?.value;
    const rule = this.getCountryRule(countryCode);

    if (!rule.fiscalPattern.test(fiscalId)) {
      return { fiscalIdFormat: true };
    }

    if (countryCode === 'PT' && !validateNIF(fiscalId)) {
      return { fiscalIdInvalid: true };
    }

    return null;
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update(v => !v);
  }

  shouldShowControlError(controlName: string): boolean {
    const control = this.form.get(controlName);
    return !!control && this.hasSubmitAttempt() && control.invalid;
  }

  shouldShowPasswordMismatch(): boolean {
    return this.hasSubmitAttempt() && !!this.form.errors?.['passwordMismatch'];
  }

  onSubmit(): void {
    this.hasSubmitAttempt.set(true);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isLoading()) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    // Read values before disabling the form to avoid undefined payload fields.
    const { firstName, lastName, email, password, address, country, fiscalId } =
      this.form.getRawValue();

    this.isLoading.set(true);
    this.form.disable();

    this.authSession.signup({
      firstName,
      lastName,
      email,
      password,
      address,
      country,
      fiscalId,
    }).subscribe({
      next: () => {
        this.successMessage.set('Conta criada com sucesso! A redirecionar para iniciar sessão...');
        setTimeout(() => {
          void this.router.navigateByUrl('/login');
        }, 2000);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.form.enable();
        if (err.status === 409) {
          this.errorMessage.set('Este email já está registado. Tente iniciar sessão.');
        } else if (err.status === 400) {
          this.errorMessage.set('Dados inválidos. Por favor, verifique os campos.');
        } else {
          this.errorMessage.set('Ocorreu um erro ao criar a conta. Por favor, tente novamente.');
        }
      },
    });
  }
}
