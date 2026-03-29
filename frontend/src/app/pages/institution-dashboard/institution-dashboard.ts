import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { RouterLink } from '@angular/router';
import { InstitutionDashboardService } from './services/institution-dashboard.service';
import { CampaignDto as Campaign } from './services/dtos/campaign.dto';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import { CreateCampaignModal } from '../shared/create-campaign-modal/create-campaign-modal';

@Component({
  selector: 'app-institution-dashboard',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CampaignCard, RouterLink, CreateCampaignModal],
  templateUrl: './institution-dashboard.html',
})
export class InstitutionDashboard implements OnInit {
  private dashboardService = inject(InstitutionDashboardService);

  campaigns = signal<Campaign[]>([]);
  isLoading = signal(true);
  isCreateModalOpen = signal(false);

  ngOnInit(): void {
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.isLoading.set(true);
    this.dashboardService.getMyCampaigns(5).subscribe({
      next: (data) => {
        this.campaigns.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading institution campaigns:', err);
        this.isLoading.set(false);
      }
    });
  }

  onSeeMore(): void {
    console.log('Navigate to full campaign list - logic stubbed');
  }
}
