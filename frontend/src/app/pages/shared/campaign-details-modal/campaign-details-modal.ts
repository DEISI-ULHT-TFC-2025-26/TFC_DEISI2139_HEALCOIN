import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { CampaignDetailService } from '../../campaign-detail/campaign-detail.service';
import { CampaignDto, ExternalLinkDto } from '../../../campaigns/dto/campaign-response.dto';

@Component({
  selector: 'app-campaign-details-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './campaign-details-modal.html',
})
export class CampaignDetailsModal implements OnInit {
  private campaignDetailService = inject(CampaignDetailService);
  private fb = inject(FormBuilder);

  /** ID of the campaign to edit */
  @Input() campaignId!: string;
  /** Pre-populated data from the existing campaign (optional — for edit mode) */
  @Input() campaign: CampaignDto | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<CampaignDto>();

  // Form group
  form!: FormGroup;

  // Dynamic external links array managed manually
  externalLinks = signal<Array<{ label: string; url: string }>>([]);

  // New link inputs
  newLinkLabel = signal('');
  newLinkUrl = signal('');

  isSubmitting = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.form = this.fb.group({
      photoUrl: [''],
      longDescription: [''],
      expectedImpact: [''],
      deadline: [''],
    });

    if (this.campaign) {
      this.form.patchValue({
        photoUrl: this.campaign.photoUrl ?? '',
        longDescription: this.campaign.longDescription ?? '',
        expectedImpact: this.campaign.expectedImpact ?? '',
        deadline: this.campaign.deadline
          ? new Date(this.campaign.deadline).toISOString().split('T')[0]
          : '',
      });
      this.externalLinks.set(this.campaign.externalLinks ? [...this.campaign.externalLinks] : []);
    }
  }

  addLink(): void {
    const label = this.newLinkLabel().trim();
    const url = this.newLinkUrl().trim();
    if (!label || !url) return;

    this.externalLinks.update(links => [...links, { label, url }]);
    this.newLinkLabel.set('');
    this.newLinkUrl.set('');
  }

  removeLink(index: number): void {
    this.externalLinks.update(links => links.filter((_, i) => i !== index));
  }

  close(): void {
    if (this.isSubmitting()) return;
    this.closed.emit();
  }

  onSave(): void {
    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const raw = this.form.value;
    const payload: {
      longDescription?: string;
      photoUrl?: string;
      externalLinks?: ExternalLinkDto[];
      expectedImpact?: string;
      deadline?: string;
    } = {};

    if (raw.longDescription?.trim()) payload.longDescription = raw.longDescription.trim();
    if (raw.photoUrl?.trim()) payload.photoUrl = raw.photoUrl.trim();
    if (raw.expectedImpact?.trim()) payload.expectedImpact = raw.expectedImpact.trim();
    if (raw.deadline) payload.deadline = new Date(raw.deadline).toISOString();
    if (this.externalLinks().length) payload.externalLinks = this.externalLinks();

    this.campaignDetailService.updateCampaignDetails(this.campaignId, payload).subscribe({
      next: (updated) => {
        this.isSubmitting.set(false);
        this.saved.emit(updated);
        this.close();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Erro ao guardar detalhes. Tente novamente.');
      }
    });
  }
}
