import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthSessionService } from '../../auth/auth-session.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-login.html',
})
export class AdminLoginComponent {
  private fb = inject(FormBuilder);
  private authSession = inject(AuthSessionService);
  private router = inject(Router);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  showPassword = signal(false);
  hasSubmitAttempt = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  get emailControl() { return this.form.get('email')!; }
  get passwordControl() { return this.form.get('password')!; }

  shouldShowControlError(controlName: string): boolean {
    const control = this.form.get(controlName);
    return !!control && this.hasSubmitAttempt() && control.invalid;
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  onSubmit(): void {
    this.hasSubmitAttempt.set(true);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isLoading()) return;

    this.errorMessage.set(null);
    this.isLoading.set(true);
    this.form.disable();

    const { email, password } = this.form.value;

    this.authSession.login({ email, password }).subscribe({
      next: () => {
        const role = this.authSession.getRole();
        if (role !== 'admin') {
          // If a non-admin tries to log in here, kick them out
          this.authSession.signOut();
          this.isLoading.set(false);
          this.form.enable();
          this.errorMessage.set('Restricted area. You do not have admin privileges.');
          return;
        }

        void this.router.navigateByUrl(this.authSession.getDashboardPathByRole(role)).then(() => {
          this.isLoading.set(false);
          this.form.enable();
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.form.enable();
        if (err.status === 401) {
          this.errorMessage.set('Email ou palavra-passe incorretos.');
        } else {
          this.errorMessage.set('Ocorreu um erro. Por favor, tente novamente.');
        }
      },
    });
  }
}
