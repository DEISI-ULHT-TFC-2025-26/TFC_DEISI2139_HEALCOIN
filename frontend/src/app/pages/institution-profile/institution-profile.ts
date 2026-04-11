import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { InstitutionService, InstitutionProfileDto } from './institution.service';

@Component({
  selector: 'app-institution-profile',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './institution-profile.html',
})
export class InstitutionProfile implements OnInit {
  private institutionService = inject(InstitutionService);
  private router = inject(Router);

  profile = signal<InstitutionProfileDto | null>(null);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.institutionService.getMyProfile().subscribe({
      next: (data) => {
        this.profile.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar o perfil. Tente novamente.');
        this.isLoading.set(false);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/institution-dashboard']);
  }
}
