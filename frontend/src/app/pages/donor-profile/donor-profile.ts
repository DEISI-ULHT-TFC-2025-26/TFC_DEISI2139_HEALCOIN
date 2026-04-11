import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { DonorService, DonorProfileDto } from '../donor-dashboard/services/donor.service';
import { WalletService } from '../donor-dashboard/services/wallet.service';
import { DonorBalanceDto } from '../donor-dashboard/services/dtos/donor.dto';

@Component({
  selector: 'app-donor-profile',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './donor-profile.html',
})
export class DonorProfile implements OnInit {
  private donorService = inject(DonorService);
  private walletService = inject(WalletService);
  private router = inject(Router);

  profile = signal<DonorProfileDto | null>(null);
  wallet = signal<DonorBalanceDto | null>(null);
  isLoading = signal(true);
  isLoadingWallet = signal(true);
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProfile();
    this.loadWallet();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.donorService.getProfile().subscribe({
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

  loadWallet(): void {
    this.isLoadingWallet.set(true);
    this.walletService.getBalance().subscribe({
      next: (data) => {
        this.wallet.set(data);
        this.isLoadingWallet.set(false);
      },
      error: () => this.isLoadingWallet.set(false)
    });
  }

  goBack(): void {
    this.router.navigate(['/donor-dashboard']);
  }
}
