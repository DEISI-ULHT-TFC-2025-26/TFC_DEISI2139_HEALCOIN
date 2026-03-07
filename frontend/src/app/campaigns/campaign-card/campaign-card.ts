import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CampaignDto as Campaign } from '../dto/campaign-response.dto';

@Component({
  selector: 'app-campaign-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-card.html',
})
export class CampaignCard {
  @Input() campaign!: Campaign;

  get progressWidth(): string {
    const p = this.campaign.progressPercent;
    if (p === null || p === undefined) return '0%';
    return `${Math.min(p, 100)}%`;
  }

  get statusClass(): string {
    switch (this.campaign.status) {
      case 'ACTIVE':   return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'FUNDED':   return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'ENDED':    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'CANCELLED': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400';
      default:         return 'bg-slate-100 text-slate-600';
    }
  }

  get statusLabel(): string {
    switch (this.campaign.status) {
      case 'ACTIVE':    return 'Ativa';
      case 'FUNDED':    return 'Financiada';
      case 'ENDED':     return 'Terminada';
      case 'CANCELLED': return 'Cancelada';
      default:          return this.campaign.status;
    }
  }
}
