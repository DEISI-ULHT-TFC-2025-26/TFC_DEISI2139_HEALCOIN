import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminDepositsService, AdminDepositDto } from '../services/admin-deposits.service';
import { AdminCampaignsService, AdminCampaignDto } from '../services/admin-campaigns.service';
import { AdminMetricsService, AdminMetricsDto } from '../services/admin-metrics.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboardComponent implements OnInit {
  private depositsService = inject(AdminDepositsService);
  private campaignsService = inject(AdminCampaignsService);
  private metricsService = inject(AdminMetricsService);

  pendingTopUps$!: Observable<AdminDepositDto[]>;
  pendingCampaigns$!: Observable<AdminCampaignDto[]>;
  metrics$!: Observable<AdminMetricsDto>;

  isLoading = signal(true);

  ngOnInit() {
    this.metrics$ = this.metricsService.getDashboardMetrics();

    // Bring first 5 pending topups
    this.pendingTopUps$ = this.depositsService.getPendingDeposits().pipe(
      map(deposits => deposits.slice(0, 5))
    );

    // Bring first 5 campaigns from paginated api
    this.pendingCampaigns$ = this.campaignsService.getCampaignsForReview(1, 5).pipe(
      map(res => res.data)
    );

    this.isLoading.set(false);
  }
}
