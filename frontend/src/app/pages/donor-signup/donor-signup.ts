import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthSessionService } from '../../auth/auth-session.service';
import { HttpClientModule } from '@angular/common/http';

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

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  form = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    country: ['', [Validators.required]],
    fiscalId: ['', [Validators.required, Validators.minLength(8)]],
  }, { validators: this.passwordMatchValidator });

  get firstNameControl() { return this.form.get('firstName')!; }
  get lastNameControl() { return this.form.get('lastName')!; }
  get emailControl() { return this.form.get('email')!; }
  get passwordControl() { return this.form.get('password')!; }
  get confirmPasswordControl() { return this.form.get('confirmPassword')!; }
  get addressControl() { return this.form.get('address')!; }
  get countryControl() { return this.form.get('country')!; }
  get fiscalIdControl() { return this.form.get('fiscalId')!; }

  private passwordMatchValidator(group: any) {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update(v => !v);
  }

  onSubmit(): void {
    if (this.form.invalid || this.isLoading()) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.isLoading.set(true);
    this.form.disable();

    const { firstName, lastName, email, password, address, country, fiscalId } = this.form.value;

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
        this.successMessage.set('Conta criada com sucesso! Redirecionando para login...');
        setTimeout(() => {
          void this.router.navigateByUrl('/login');
        }, 2000);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.form.enable();
        if (err.status === 409) {
          this.errorMessage.set('Este email já está registado. Tente fazer login.');
        } else if (err.status === 400) {
          this.errorMessage.set('Dados inválidos. Por favor verifique os campos.');
        } else {
          this.errorMessage.set('Ocorreu um erro ao criar a conta. Tente novamente.');
        }
      },
    });
  }
}
