import { Component, EventEmitter, Input, OnInit, Output, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { CampaignDetailService } from '../../campaign-detail/campaign-detail.service';
import { CampaignDto, ExternalLinkDto } from '../../../campaigns/dto/campaign-response.dto';

@Component({
  selector: 'app-campaign-details-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './campaign-details-modal.html',
})
export class CampaignDetailsModal implements OnInit {
  private campaignDetailService = inject(CampaignDetailService);
  private cdr = inject(ChangeDetectorRef);

  /** ID of the campaign to edit */
  @Input() campaignId!: string;
  /** Pre-populated data from the existing campaign (optional — for edit mode) */
  @Input() campaign: CampaignDto | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<CampaignDto>();

  // Form state
  longDescription = signal('');
  photoUrl = signal('');
  expectedImpact = signal('');
  deadline = signal('');
  externalLinks = signal<Array<{ label: string; url: string }>>([]);

  // New link form
  newLinkLabel = signal('');
  newLinkUrl = signal('');

  isSubmitting = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    if (this.campaign) {
      this.longDescription.set(this.campaign.longDescription ?? '');
      this.photoUrl.set(this.campaign.photoUrl ?? '');
      this.expectedImpact.set(this.campaign.expectedImpact ?? '');
      this.deadline.set(this.campaign.deadline
        ? new Date(this.campaign.deadline).toISOString().split('T')[0]
        : '');
      this.externalLinks.set(this.campaign.externalLinks ? [...this.campaign.externalLinks] : []);
    }
    this.cdr.detectChanges();
  }

  addLink(): void {
    const label = this.newLinkLabel().trim();
    const url = this.newLinkUrl().trim();
    if (!label || !url) return;

    this.externalLinks.update(links => [...links, { label, url }]);
    this.newLinkLabel.set('');
    this.newLinkUrl.set('');
    this.cdr.detectChanges();
  }

  removeLink(index: number): void {
    this.externalLinks.update(links => links.filter((_, i) => i !== index));
    this.cdr.detectChanges();
  }

  close(): void {
    if (this.isSubmitting()) return;
    this.closed.emit();
  }

  onSave(): void {
    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const payload: {
      longDescription?: string;
      photoUrl?: string;
      externalLinks?: ExternalLinkDto[];
      expectedImpact?: string;
      deadline?: string;
    } = {};

    if (this.longDescription().trim()) payload.longDescription = this.longDescription().trim();
    if (this.photoUrl().trim()) payload.photoUrl = this.photoUrl().trim();
    if (this.externalLinks().length) payload.externalLinks = this.externalLinks();
    if (this.expectedImpact().trim()) payload.expectedImpact = this.expectedImpact().trim();
    if (this.deadline()) payload.deadline = new Date(this.deadline()).toISOString();

    this.campaignDetailService.updateCampaignDetails(this.campaignId, payload).subscribe({
      next: (updated) => {
        this.isSubmitting.set(false);
        this.saved.emit(updated);
        this.close();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Erro ao guardar detalhes. Tente novamente.');
        this.cdr.detectChanges();
      }
    });
  }
}
