import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil, switchMap, startWith, combineLatest, map } from 'rxjs';
import { CampaignService, Campaign } from '../../campaigns/campaign.service';
import { CampaignCard } from '../../campaigns/campaign-card/campaign-card';
import { AuthSessionService } from '../../auth/auth-session.service';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, CampaignCard],
  templateUrl: './landing-page.html',
})
export class LandingPageComponent implements OnInit, OnDestroy {
  private campaignService = inject(CampaignService);
  private authService = inject(AuthSessionService);
  private destroy$ = new Subject<void>();

  campaigns = signal<Campaign[]>([]);
  isLoading = signal<boolean>(true);
  error = signal<string | null>(null);

  searchQuery = signal<string>('');
  sortOrder = signal<'asc' | 'desc'>('desc');

  /** True only when the logged-in user is a donor — controls donate button visibility */
  isDonor$ = combineLatest([
    this.authService.isAuthenticated$,
    this.authService.role$,
  ]).pipe(map(([isAuth, role]) => isAuth && role === 'donor'));

  // Subject to push search/sort changes through RxJS pipeline with debounce
  private search$ = new Subject<string>();
  private sort$ = new Subject<'asc' | 'desc'>();

  ngOnInit(): void {
    combineLatest([
      this.search$.pipe(startWith(''), debounceTime(400), distinctUntilChanged()),
      this.sort$.pipe(startWith('desc' as 'desc')),
    ])
      .pipe(
        switchMap(([search, sort]) => {
          this.isLoading.set(true);
          this.error.set(null);
          return this.campaignService.getCampaigns({ limit: 10, search, sort });
        }),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (data) => {
          this.campaigns.set(data);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.error.set('Não foi possível carregar as campanhas. Tente novamente mais tarde.');
          this.isLoading.set(false);
        },
      });
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.search$.next(value);
  }

  onSortChange(value: string): void {
    const sort = value as 'asc' | 'desc';
    this.sortOrder.set(sort);
    this.sort$.next(sort);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
