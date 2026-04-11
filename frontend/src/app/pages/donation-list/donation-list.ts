import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DonationListService } from './services/donation-list.service';
import { PaginatedDonationItem } from './dto/donation-paginated.dto';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-donation-list',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './donation-list.html',
})
export class DonationList implements OnInit {
  private donationService = inject(DonationListService);
  private router = inject(Router);

  donations = signal<PaginatedDonationItem[]>([]);
  currentPage = signal(1);
  pageSize = 10;
  totalItems = signal(0);
  isLoading = signal(true);
  hasMore = signal(false);

  ngOnInit(): void {
    this.loadDonations();
  }

  loadDonations(): void {
    this.isLoading.set(true);
    this.donationService.getDonationsPaginated(this.currentPage(), this.pageSize).subscribe({
      next: (response) => {
        if (this.currentPage() === 1) {
          this.donations.set(response.data);
        } else {
          this.donations.update((prev) => [...prev, ...response.data]);
        }
        this.totalItems.set(response.total);
        this.hasMore.set(this.currentPage() < response.lastPage);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading donations:', err);
        this.isLoading.set(false);
      }
    });
  }

  loadMore(): void {
    if (this.hasMore()) {
      this.currentPage.update((p) => p + 1);
      this.loadDonations();
    }
  }

  goBack(): void {
    this.router.navigate(['/donor-dashboard']);
  }

  getScannerUrl(hash: string): string {
    return `${environment.polygonScannerUrl}/${hash}`;
  }
}
