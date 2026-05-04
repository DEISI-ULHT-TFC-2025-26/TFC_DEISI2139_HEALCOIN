import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DonorService, DonorProfileDto } from './services/donor.service';
import { WalletService } from './services/wallet.service';
import { DonationService } from './services/donation.service';
import { DepositService } from './services/deposit.service';
import { FiscalService } from './services/fiscal.service';
import { DonorBalanceDto } from './services/dtos/donor.dto';
import { DonationDto } from './services/dtos/donation.dto';
import { DepositDto } from './services/dtos/deposit.dto';
import { FiscalReportSummaryDto } from './services/dtos/fiscal.dto';
import { CampaignService } from '../../campaigns/campaign.service';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import {
  LucideAngularModule,
} from 'lucide-angular';
import { environment } from '../../../environments/environment';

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
  private donorService = inject(DonorService);
  private walletService = inject(WalletService);
  private donationService = inject(DonationService);
  private depositService = inject(DepositService);
  private fiscalService = inject(FiscalService);
  private campaignService = inject(CampaignService);
  private router = inject(Router);
  profile = signal<DonorProfileDto | null>(null);
  balance = signal<DonorBalanceDto | null>(null);
  donations = signal<DonationDto[]>([]);
  deposits = signal<DepositDto[]>([]);
  fiscalReports = signal<FiscalReportSummaryDto[]>([]);
  recentCampaigns = signal<CampaignDto[]>([]);

  // UI States
  isLoadingProfile = signal(true);
  isLoadingBalance = signal(true);
  isLoadingDonations = signal(true);
  isLoadingDeposits = signal(true);
  isLoadingFiscal = signal(true);
  isLoadingCampaigns = signal(true);
  isTopUpModalOpen = signal(false);
  isToppingUp = signal(false);
  topUpAmount = signal<number>(100);
  topUpErrorMessage = signal<string | null>(null);

  // Fiscal States
  isFiscalModalOpen = signal(false);
  isGeneratingFiscal = signal(false);
  fiscalYear = signal<number>(new Date().getFullYear());
  errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProfile();
    this.loadBalance();
    this.loadDonations();
    this.loadDeposits();
    this.loadFiscalReports();
    this.loadRecentCampaigns();
  }

  /**
   * Load donor profile only.
   */
  loadProfile(): void {
    this.donorService.getProfile().subscribe({
      next: (data: DonorProfileDto) => {
        this.profile.set(data);
        this.isLoadingProfile.set(false);
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        this.isLoadingProfile.set(false);
      }
    });
  }

  /**
   * Load donor wallet balance only.
   */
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
    this.donationService.getDonations(5).subscribe({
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
    this.fiscalService.getMyReports(5).subscribe({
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
    this.topUpErrorMessage.set(null);
    this.isTopUpModalOpen.set(true);
  }

  closeTopUpModal(): void {
    this.isTopUpModalOpen.set(false);
  }

  setTopUpAmount(amount: string | number): void {
    const val = Number(amount);
    this.topUpAmount.set(isNaN(val) ? 0 : val);
  }

  confirmTopUp(): void {
    if (this.isToppingUp()) return;
    if (this.topUpAmount() <= 0) {
      this.topUpErrorMessage.set('Insira um valor maior que 0.');
      return;
    }
    
    this.isToppingUp.set(true);
    this.topUpErrorMessage.set(null);

    this.depositService.requestDeposit({ fiatAmount: this.topUpAmount() }).subscribe({
      next: () => {
        this.isToppingUp.set(false);
        this.closeTopUpModal();
        this.loadDeposits(); // Refresh list
      },
      error: (err) => {
        this.isToppingUp.set(false);
        this.topUpErrorMessage.set(err.error?.message || 'Falha ao processar depósito.');
      }
    });
  }

  openFiscalModal(): void {
    this.errorMessage.set(null);
    this.isFiscalModalOpen.set(true);
  }

  closeFiscalModal(): void {
    this.isFiscalModalOpen.set(false);
  }

  setFiscalYear(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.fiscalYear.set(Number(input.value));
  }

  generateFiscalReport(): void {
    if (this.isGeneratingFiscal()) return;
    this.isGeneratingFiscal.set(true);
    this.errorMessage.set(null);

    this.fiscalService.generateReport(this.fiscalYear()).subscribe({
      next: () => {
        this.isGeneratingFiscal.set(false);
        this.closeFiscalModal();
        this.loadFiscalReports(); // Refresh the list
      },
      error: (err) => {
        console.error('Failure generating fiscal report', err);
        this.isGeneratingFiscal.set(false);
        this.errorMessage.set(err.error?.message || 'Não existem doações registadas para este ano fiscal, ou a declaração já foi gerada.');
      }
    });
  }

  openReportDetails(id: string): void {
    this.router.navigate(['/fiscal-detail', id]);
  }

  navigateToDepositList(): void {
    this.router.navigate(['/deposit-list']);
  }

  navigateToFiscalList(): void {
    this.router.navigate(['/fiscal-list']);
  }

  MapsToCampaignList(): void {
    this.router.navigate(['/campaign-list']);
  }

  MapsToDonationList(): void {
    this.router.navigate(['/donation-list']);
  }

  getScannerUrl(hash: string): string {
    return `${environment.polygonScannerUrl}/${hash}`;
  }
}
