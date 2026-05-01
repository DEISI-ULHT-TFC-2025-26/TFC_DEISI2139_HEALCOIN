import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DepositListService } from './service/deposit.service';
import { DepositResponseDto } from './dto/deposit-response.dto';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-deposit-list',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './deposit-list.html',
})
export class DepositList implements OnInit {
  private router = inject(Router);
  private depositService = inject(DepositListService);

  deposits = signal<DepositResponseDto[]>([]);
  isLoading = signal(true);
  isSubmitting = signal(false);
  isModalOpen = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  fiatAmountInput = signal<number>(0);

  ngOnInit(): void {
    this.loadAllDeposits();
  }

  loadAllDeposits(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.depositService.getDeposits().subscribe({
      next: (data) => {
        this.deposits.set(data || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Erro ao carregar depósitos.');
        this.isLoading.set(false);
      }
    });
  }

  openModal(): void {
    this.isModalOpen.set(true);
    this.fiatAmountInput.set(0);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  setFiatAmountInput(val: string | number): void {
    const num = Number(val);
    this.fiatAmountInput.set(isNaN(num) ? 0 : num);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  submitDeposit(): void {
    if (this.fiatAmountInput() <= 0) {
      this.errorMessage.set('Insira um valor maior que 0.');
      return;
    }
    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.depositService.requestTopUp({ fiatAmount: this.fiatAmountInput() }).subscribe({
      next: (response) => {
        this.successMessage.set(response.message || 'Depósito solicitado com sucesso!');
        this.isSubmitting.set(false);
        this.closeModal();
        this.loadAllDeposits();
      },
      error: () => {
        this.errorMessage.set('Falha ao processar depósito.');
        this.isSubmitting.set(false);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/donor-dashboard']);
  }
}
