import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminUsersService } from '../services/admin-users.service';

@Component({
  selector: 'app-admin-institution-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-institution-create.html',
})
export class AdminInstitutionCreateComponent {
  private fb = inject(FormBuilder);
  private usersService = inject(AdminUsersService);
  private router = inject(Router);

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    fiscalId: ['', Validators.required],
    country: ['', Validators.required],
    address: ['', Validators.required],
    phone: [''],
    mobile: [''],
    district: [''],
    county: [''],
    zipCode: [''],
    description: [''],
    walletAddress: [''],
  });

  onSubmit() {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.usersService.createInstitution(this.form.value).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.successMessage.set('Instituição criada com sucesso!');
        setTimeout(() => {
          this.router.navigate(['/admin/institutions']);
        }, 1500);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Ocorreu um erro ao criar a instituição.');
      }
    });
  }
}
