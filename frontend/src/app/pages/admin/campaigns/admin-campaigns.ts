import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminCampaignsService, AdminCampaignDto } from '../services/admin-campaigns.service';
import { BehaviorSubject, switchMap } from 'rxjs';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-campaigns',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-campaigns.html',
})
export class AdminCampaignsComponent implements OnInit {
  private campaignsService = inject(AdminCampaignsService);

  private refreshTrigger = new BehaviorSubject<void>(undefined);

  campaigns = signal<AdminCampaignDto[]>([]);
  isLoading = signal(true);
  
  // Modal State
  selectedCampaign = signal<AdminCampaignDto | null>(null);
  modalAction = signal<'APPROVED' | 'REJECTED' | 'RELEASE' | null>(null);
  rejectReason = signal<string>('');
  isSubmitting = signal(false);
  notification = signal<{type: 'success' | 'error', message: string} | null>(null);

  ngOnInit() {
    this.refreshTrigger.pipe(
      switchMap(() => {
        this.isLoading.set(true);
        // We will fetch 20 for the backoffice list
        return this.campaignsService.getCampaignsForReview(1, 20);
      })
    ).subscribe({
      next: (res) => {
        // Here we could filter only PENDING_VALIDATION or PROCESSING_RELEASE
        // But let's show all and display action buttons conditionally
        this.campaigns.set(res.data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showNotification('error', 'Erro ao carregar campanhas.');
      }
    });
  }

  openModal(campaign: AdminCampaignDto, action: 'APPROVED' | 'REJECTED' | 'RELEASE') {
    this.selectedCampaign.set(campaign);
    this.modalAction.set(action);
    this.rejectReason.set('');
  }

  closeModal() {
    if (this.isSubmitting()) return;
    this.selectedCampaign.set(null);
    this.modalAction.set(null);
  }

  confirmAction() {
    const campaign = this.selectedCampaign();
    const action = this.modalAction();
    if (!campaign || !action) return;

    if (action === 'REJECTED' && !this.rejectReason().trim()) {
      this.showNotification('error', 'O motivo da rejeição é obrigatório.');
      return;
    }

    this.isSubmitting.set(true);

    let request$;

    if (action === 'RELEASE') {
      request$ = this.campaignsService.releaseCampaign(campaign.id);
    } else {
      request$ = this.campaignsService.reviewCampaign(campaign.id, {
        decision: action,
        reason: action === 'REJECTED' ? this.rejectReason() : undefined
      });
    }

    request$.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.showNotification('success', 'Ação concluída com sucesso.');
        this.closeModal();
        this.refreshTrigger.next();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.showNotification('error', err.error?.message || 'Ocorreu um erro.');
        this.closeModal();
      }
    });
  }

  showNotification(type: 'success' | 'error', message: string) {
    this.notification.set({ type, message });
    setTimeout(() => this.notification.set(null), 5000);
  }
}
