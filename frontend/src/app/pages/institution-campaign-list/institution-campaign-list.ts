import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { FormsModule } from '@angular/forms';
import { InstitutionCampaignListService } from './services/institution-campaign-list.service';
import { CampaignDto as Campaign } from './services/dtos/campaign.dto';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import { CreateCampaignModal } from '../shared/create-campaign-modal/create-campaign-modal';
import { CampaignDetailsModal } from '../shared/campaign-details-modal/campaign-details-modal';

@Component({
  selector: 'app-institution-campaign-list',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CampaignCard, FormsModule, CreateCampaignModal, CampaignDetailsModal],
  templateUrl: './institution-campaign-list.html',
})
export class InstitutionCampaignList implements OnInit {
  private campaignService = inject(InstitutionCampaignListService);
  private router = inject(Router);

  campaigns = signal<Campaign[]>([]);
  isLoading = signal(true);
  isMoreLoading = signal(false);
  isCreateModalOpen = signal(false);
  total = signal(0);
  page = signal(1);
  pageSize = 9;
  hasMore = signal(false);

  // Details modal state
  isDetailsModalOpen = signal(false);
  selectedCampaignId = signal<string | null>(null);
  selectedCampaign = signal<CampaignDto | null>(null);

  // Filters & Sort
  statusFilter = signal<string>('ALL');
  sortOption = signal<string>('newest'); // 'newest', 'oldest', 'most_raised', 'least_raised'

  ngOnInit(): void {
    this.loadInitial();
  }

  loadInitial(): void {
    this.isLoading.set(true);
    this.page.set(1);
    this.fetchCampaigns(true);
  }

  loadMore(): void {
    if (this.isMoreLoading() || !this.hasMore()) return;
    this.isMoreLoading.set(true);
    this.page.update(p => p + 1);
    this.fetchCampaigns(false);
  }

  private fetchCampaigns(reset: boolean): void {
    const sortParams = this.getSortParams();

    this.campaignService.getMyCampaignsPaginated({
      page: this.page(),
      limit: this.pageSize,
      status: this.statusFilter(),
      sortField: sortParams.field,
      sortOrder: sortParams.order
    }).subscribe({
      next: (res) => {
        if (reset) {
          this.campaigns.set(res.data);
        } else {
          this.campaigns.update(prev => [...prev, ...res.data]);
        }
        this.total.set(res.total);
        this.hasMore.set(this.campaigns().length < res.total);
        this.isLoading.set(false);
        this.isMoreLoading.set(false);
      },
      error: (err) => {
        console.error('Error fetching institution campaigns:', err);
        this.isLoading.set(false);
        this.isMoreLoading.set(false);
      }
    });
  }

  private getSortParams(): { field: 'createdAt' | 'raisedAmount', order: 'ASC' | 'DESC' } {
    switch (this.sortOption()) {
      case 'oldest': return { field: 'createdAt', order: 'ASC' };
      case 'most_raised': return { field: 'raisedAmount', order: 'DESC' };
      case 'least_raised': return { field: 'raisedAmount', order: 'ASC' };
      case 'newest':
      default: return { field: 'createdAt', order: 'DESC' };
    }
  }

  onFilterChange(): void {
    this.loadInitial();
  }

  openDetailsModal(campaign: Campaign): void {
    this.selectedCampaignId.set(campaign.id);
    // Cast local dto to shared CampaignDto — extra fields will be null/undefined
    this.selectedCampaign.set(campaign as unknown as CampaignDto);
    this.isDetailsModalOpen.set(true);
  }

  onDetailsSaved(updated: CampaignDto): void {
    // Update the campaign in the local list with the freshly saved data
    this.campaigns.update(list =>
      list.map(c => c.id === updated.id ? (updated as unknown as Campaign) : c)
    );
  }

  backToDashboard(): void {
    this.router.navigate(['/institution-dashboard']);
  }
}
