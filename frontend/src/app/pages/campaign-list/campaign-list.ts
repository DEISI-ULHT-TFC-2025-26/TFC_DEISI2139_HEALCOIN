import { Component, OnInit, inject, signal, ChangeDetectionStrategy, ChangeDetectorRef, NgZone, ApplicationRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CampaignListService } from './services/campaign-list.service';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-campaign-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    LucideAngularModule,
    CampaignCard,
  ],
  templateUrl: './campaign-list.html',
})
export class CampaignList implements OnInit {
  private campaignListService = inject(CampaignListService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);
  private appRef = inject(ApplicationRef);

  campaigns = signal<CampaignDto[]>([]);
  totalCampaigns = signal(0);
  currentPage = signal(1);
  pageSize = 9;
  searchQuery = signal('');
  isLoading = signal(true);
  isMoreLoading = signal(false);
  hasMore = signal(false);

  categories = ['ALL', 'CLINICAL_MATERIALS', 'EQUIPMENT', 'EDUCATIONAL_PREVENTION'];
  selectedCategory = signal('ALL');
  
  categoryTranslations: Record<string, string> = {
    'ALL': 'Todos',
    'CLINICAL_MATERIALS': 'Materiais Clínicos',
    'EQUIPMENT': 'Equipamentos',
    'EDUCATIONAL_PREVENTION': 'Projetos Educativos/Prevenção'
  };

  ngOnInit(): void {
    // Small delay ensures the component view is fully attached before the
    // HTTP request triggers change detection.
    setTimeout(() => this.loadInitialCampaigns(), 0);
  }

  loadInitialCampaigns(): void {
    this.isLoading.set(true);
    this.currentPage.set(1);
    this.campaignListService.getPaginatedCampaigns(1, this.pageSize, this.searchQuery(), 'desc', this.selectedCategory()).subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.campaigns.set(res.data);
          this.totalCampaigns.set(res.total);
          this.hasMore.set(res.data.length < res.total);
          this.isLoading.set(false);
          this.cdr.detectChanges();
          this.appRef.tick(); // force full application change detection
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.isLoading.set(false);
          this.cdr.detectChanges();
          this.appRef.tick();
        });
      }
    });
  }

  loadMore(): void {
    if (this.isMoreLoading() || !this.hasMore()) return;

    this.isMoreLoading.set(true);
    const nextPage = this.currentPage() + 1;

    this.campaignListService.getPaginatedCampaigns(nextPage, this.pageSize, this.searchQuery(), 'desc', this.selectedCategory()).subscribe({
      next: (res) => {
        this.ngZone.run(() => {
          this.campaigns.update(prev => [...prev, ...res.data]);
          this.currentPage.set(nextPage);
          this.hasMore.set(this.campaigns().length < res.total);
          this.isMoreLoading.set(false);
          this.cdr.detectChanges();
          this.appRef.tick();
        });
      },
      error: () => {
        this.ngZone.run(() => {
          this.isMoreLoading.set(false);
          this.cdr.detectChanges();
          this.appRef.tick();
        });
      }
    });
  }

  onSearch(): void {
    this.loadInitialCampaigns();
  }
  
  selectCategory(category: string): void {
    if (this.selectedCategory() !== category) {
      this.selectedCategory.set(category);
      this.loadInitialCampaigns();
    }
  }

  backToDashboard(): void {
    this.router.navigate(['/donor-dashboard']);
  }
}
