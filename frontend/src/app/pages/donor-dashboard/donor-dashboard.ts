import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WalletService } from './services/wallet.service';
import { DonationService } from './services/donation.service';
import { DepositService } from './services/deposit.service';
import { FiscalService } from './services/fiscal.service';
import { DonorBalanceDto } from './services/dtos/donor.dto';
import { DonationDto } from './services/dtos/donation.dto';
import { DepositDto } from './services/dtos/deposit.dto';
import { FiscalReportDto } from './services/dtos/fiscal.dto';
import { CampaignService } from '../../campaigns/campaign.service';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import {
  LucideAngularModule,
} from 'lucide-angular';

@Component({
  selector: 'app-donor-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    CampaignCard
  ],
  templateUrl: './donor-dashboard.html',
})
export class DonorDashboard implements OnInit {
  private walletService = inject(WalletService);
  private donationService = inject(DonationService);
  private depositService = inject(DepositService);
  private fiscalService = inject(FiscalService);
  private campaignService = inject(CampaignService);

  balance = signal<DonorBalanceDto | null>(null);
  donations = signal<DonationDto[]>([]);
  deposits = signal<DepositDto[]>([]);
  fiscalReports = signal<FiscalReportDto[]>([]);
  recentCampaigns = signal<CampaignDto[]>([]);

  // UI States
  isLoadingBalance = signal(true);
  isLoadingDonations = signal(true);
  isLoadingDeposits = signal(true);
  isLoadingFiscal = signal(true);
  isLoadingCampaigns = signal(true);
  isTopUpModalOpen = signal(false);
  isToppingUp = signal(false);
  topUpAmount = signal<number>(100);

  ngOnInit(): void {
    this.loadBalance();
    this.loadDonations();
    this.loadDeposits();
    this.loadFiscalReports();
    this.loadRecentCampaigns();
  }

  loadBalance(): void {
    this.walletService.getBalance().subscribe({
      next: (data) => {
        this.balance.set(data);
        this.isLoadingBalance.set(false);
      },
      error: () => this.isLoadingBalance.set(false)
    });
  }

  loadDonations(): void {
    this.donationService.getDonations().subscribe({
      next: (data) => {
        this.donations.set(data || []);
        this.isLoadingDonations.set(false);
      },
      error: () => this.isLoadingDonations.set(false)
    });
  }

  loadDeposits(): void {
    this.depositService.getRecentDeposits(5).subscribe({
      next: (data) => {
        this.deposits.set(data || []);
        this.isLoadingDeposits.set(false);
      },
      error: () => this.isLoadingDeposits.set(false)
    });
  }

  loadFiscalReports(): void {
    this.fiscalService.getAllReports().subscribe({
      next: (data) => {
        this.fiscalReports.set(data || []);
        this.isLoadingFiscal.set(false);
      },
      error: () => this.isLoadingFiscal.set(false)
    });
  }

  loadRecentCampaigns(): void {
    this.campaignService.getCampaigns({ limit: 3, sort: 'desc' }).subscribe({
      next: (data) => {
        this.recentCampaigns.set(data || []);
        this.isLoadingCampaigns.set(false);
      },
      error: () => this.isLoadingCampaigns.set(false)
    });
  }

  openTopUpModal(): void {
    this.isTopUpModalOpen.set(true);
  }

  closeTopUpModal(): void {
    this.isTopUpModalOpen.set(false);
  }

  setTopUpAmount(amount: number): void {
    this.topUpAmount.set(amount);
  }

  confirmTopUp(): void {
    if (this.isToppingUp()) return;
    this.isToppingUp.set(true);

    this.depositService.requestDeposit({ fiatAmount: this.topUpAmount() }).subscribe({
      next: () => {
        this.isToppingUp.set(false);
        this.closeTopUpModal();
        this.loadDeposits(); // Refresh list
      },
      error: () => {
        // Assume failure handles gracefully
        this.isToppingUp.set(false);
      }
    });
  }

  generateNewReport(): void {
    // For demonstration, trigger a generation 
    // Usually implies user input like NIF, skipping to generic for UI completeness
    this.fiscalService.generateReport({ nif: '', year: new Date().getFullYear() }).subscribe({
      next: () => {
        this.loadFiscalReports();
      }
    });
  }

  viewAllDeposits(): void {
    // Fetches all deposits and logs them as requested
    console.log('Fetching all donor deposits...');
    this.depositService.getAllDeposits().subscribe({
      next: (data) => {
        console.log('All deposits:', data);
        alert(`Foram carregados ${data.length} depósitos no histórico. Verifique a consola!`);
      },
      error: (err) => console.error('Error fetching all deposits', err)
    });
  }
}