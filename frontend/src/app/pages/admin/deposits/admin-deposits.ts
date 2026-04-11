import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminDepositsService, AdminDepositDto } from '../services/admin-deposits.service';
import { BehaviorSubject, switchMap } from 'rxjs';

@Component({
  selector: 'app-admin-deposits',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-deposits.html',
})
export class AdminDepositsComponent implements OnInit {
  private depositsService = inject(AdminDepositsService);

  // BehaviorSubject forces the UI to reactively refresh when we call next()
  private refreshTrigger = new BehaviorSubject<void>(undefined);

  deposits = signal<AdminDepositDto[]>([]);
  isLoading = signal(true);
  
  // Modal State
  selectedDeposit = signal<AdminDepositDto | null>(null);
  modalAction = signal<'APPROVE' | 'REJECT' | null>(null);
  isSubmitting = signal(false);
  notification = signal<{type: 'success' | 'error', message: string} | null>(null);

  ngOnInit() {
    this.refreshTrigger.pipe(
      switchMap(() => {
        this.isLoading.set(true);
        return this.depositsService.getPendingDeposits();
      })
    ).subscribe({
      next: (data) => {
        this.deposits.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showNotification('error', 'Erro ao carregar depósitos.');
      }
    });
  }

  openModal(deposit: AdminDepositDto, action: 'APPROVE' | 'REJECT') {
    this.selectedDeposit.set(deposit);
    this.modalAction.set(action);
  }

  closeModal() {
    if (this.isSubmitting()) return;
    this.selectedDeposit.set(null);
    this.modalAction.set(null);
  }

  confirmAction() {
    const deposit = this.selectedDeposit();
    const action = this.modalAction();
    if (!deposit || !action) return;

    this.isSubmitting.set(true);

    const request$ = action === 'APPROVE' 
      ? this.depositsService.approveDeposit(deposit.id)
      : this.depositsService.rejectDeposit(deposit.id);

    request$.subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.showNotification('success', res.message);
        this.closeModal();
        // Reactive refresh!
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
