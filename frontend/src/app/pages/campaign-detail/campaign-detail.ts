import { Component, OnInit, inject, signal, HostListener, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CampaignDetailService } from './campaign-detail.service';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';
import { DonationService } from '../donor-dashboard/services/donation.service';

@Component({
  selector: 'app-campaign-detail',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './campaign-detail.html',
})
export class CampaignDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private campaignDetailService = inject(CampaignDetailService);
  private donationService = inject(DonationService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  campaign = signal<CampaignDto | null>(null);
  isLoading = signal(true);
  error = signal<string | null>(null);

  // Donation modal state
  isDonationModalVisible = signal(false);
  donationAmount = signal<number | null>(null);
  isSubmitting = signal(false);
  donationError = signal<string | null>(null);
  isSuccess = signal(false);

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.isDonationModalVisible()) this.closeDonationModal();
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('ID de campanha inválido.');
      this.isLoading.set(false);
      return;
    }

    this.campaignDetailService.getCampaignById(id).subscribe({
      next: (c) => {
        this.ngZone.run(() => {
          console.log('Campaign detail response:', c);
          // Ensure all expected fields exist; API might omit institution or numeric fields
          this.campaign.set({
            ...c,
            institution: c.institution || { id: '', name: 'Instituição desconhecida' },
            raisedAmount: c.raisedAmount ?? 0,
            targetAmount: c.targetAmount ?? 0,
            progressPercent: c.progressPercent ?? 0,
            expectedImpact: c.expectedImpact ?? null,
            externalLinks: c.externalLinks ?? [],
          } as CampaignDto);
          this.isLoading.set(false);
          this.cdr.detectChanges();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.error.set('Campanha não encontrada ou indisponível.');
          this.isLoading.set(false);
        });
      }
    });
  }

  get progressWidth(): string {
    const p = this.campaign()?.progressPercent;
    if (p === null || p === undefined) return '0%';
    return `${Math.min(p, 100)}%`;
  }

  get statusClass(): string {
    switch (this.campaign()?.status) {
      case 'ACTIVE':    return 'bg-emerald-100 text-emerald-700';
      case 'FUNDED':    return 'bg-blue-100 text-blue-700';
      case 'ENDED':     return 'bg-amber-100 text-amber-700';
      case 'CANCELLED': return 'bg-rose-100 text-rose-700';
      default:          return 'bg-slate-100 text-slate-600';
    }
  }

  get statusLabel(): string {
    switch (this.campaign()?.status) {
      case 'ACTIVE':    return 'Ativa';
      case 'FUNDED':    return 'Financiada';
      case 'ENDED':     return 'Terminada';
      case 'CANCELLED': return 'Cancelada';
      default:          return this.campaign()?.status ?? '';
    }
  }

  goBack(): void {
    this.router.navigate(['/campaign-list']);
  }

  openDonationModal(): void {
    this.donationAmount.set(null);
    this.donationError.set(null);
    this.isSuccess.set(false);
    this.isDonationModalVisible.set(true);
  }

  closeDonationModal(): void {
    if (this.isSubmitting()) return;
    this.isDonationModalVisible.set(false);
  }

  handleBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('backdrop-overlay')) {
      this.closeDonationModal();
    }
  }

  confirmDonation(): void {
    const amount = this.donationAmount();
    const campaignId = this.campaign()?.id;
    if (!amount || amount <= 0) {
      this.donationError.set('Introduza uma quantia superior a 0.');
      return;
    }
    if (!campaignId) return;

    this.isSubmitting.set(true);
    this.donationError.set(null);

    this.donationService.createDonation(campaignId, amount).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.isSuccess.set(true);
        setTimeout(() => this.closeDonationModal(), 2000);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.donationError.set(err.error?.message || 'Falha ao processar doação. Tente novamente.');
      }
    });
  }
}
