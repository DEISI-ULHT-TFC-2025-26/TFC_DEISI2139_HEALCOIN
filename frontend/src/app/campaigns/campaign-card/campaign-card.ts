import { Component, Input, signal, inject, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CampaignDto as Campaign } from '../dto/campaign-response.dto';
import { DonationService } from '../../pages/donor-dashboard/services/donation.service';

@Component({
  selector: 'app-campaign-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './campaign-card.html',
})
export class CampaignCard {
  private donationService = inject(DonationService);
  private router = inject(Router);
  @Input() campaign!: Campaign;
  @Input() showDonateButton = true;
  @Input() showViewButton = true;

  // Donation Modal State
  isDonationModalVisible = signal(false);
  donationAmount = signal<number | null>(null);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  isSuccess = signal(false);

  @HostListener('window:keydown.escape')
  onKeyDown(): void {
    if (this.isDonationModalVisible()) {
      this.closeDonationModal();
    }
  }

  get progressWidth(): string {
    const p = this.campaign?.progressPercent;
    if (p === null || p === undefined) return '0%';
    return `${Math.min(p, 100)}%`;
  }

  get statusClass(): string {
    switch (this.campaign?.status) {
      case 'ACTIVE':   return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'FUNDED':   return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'ENDED':    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'CANCELLED': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400';
      default:         return 'bg-slate-100 text-slate-600';
    }
  }

  get statusLabel(): string {
    switch (this.campaign?.status) {
      case 'ACTIVE':    return 'Ativa';
      case 'FUNDED':    return 'Financiada';
      case 'ENDED':     return 'Terminada';
      case 'CANCELLED': return 'Cancelada';
      default:          return this.campaign?.status ?? '';
    }
  }

  // Modal Actions
  openDonationModal(): void {
    this.donationAmount.set(null);
    this.errorMessage.set(null);
    this.isSuccess.set(false);
    this.isDonationModalVisible.set(true);
  }

  closeDonationModal(): void {
    if (this.isSubmitting()) return;
    this.isDonationModalVisible.set(false);
  }

  confirmDonation(): void {
    const amount = this.donationAmount();
    if (!amount || amount <= 0) {
      this.errorMessage.set('Introduza uma quantia superior a 0 HLC.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.donationService.createDonation(this.campaign.id, amount).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.isSuccess.set(true);
        // We could refresh the campaign progress here if needed, 
        // but typically the parent will handle the global refresh.
        setTimeout(() => this.closeDonationModal(), 2000);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Falha ao processar doação. Tente novamente.');
      }
    });
  }

  navigateToCampaign(): void {
    this.router.navigate(['/campaigns', this.campaign.id]);
  }

  handleBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('backdrop-overlay')) {
      this.closeDonationModal();
    }
  }
}
