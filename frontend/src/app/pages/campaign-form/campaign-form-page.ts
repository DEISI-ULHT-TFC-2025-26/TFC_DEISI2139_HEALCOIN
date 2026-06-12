import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormArray, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CampaignFormService } from '../../shared/services/campaign-form.service';
import { CampaignDetailService } from '../campaign-detail/campaign-detail.service';
import { InstitutionCampaignListService } from '../institution-campaign-list/services/institution-campaign-list.service';
import { CampaignDto } from '../../campaigns/dto/campaign-response.dto';

@Component({
  selector: 'app-campaign-form-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './campaign-form-page.html',
})
export class CampaignFormPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  campaignFormService = inject(CampaignFormService);
  private campaignDetailService = inject(CampaignDetailService);
  private institutionCampaignService = inject(InstitutionCampaignListService);

  isEditMode = signal(false);
  campaignId: string | null = null;
  form!: FormGroup;

  newLinkLabel = signal('');
  newLinkUrl = signal('');

  isSubmitting = signal(false);
  errorMessage = signal('');

  get titleControl() {
    return this.form.get('title');
  }

  get minClinicalControl() {
    return this.form.get('minClinicalAmount');
  }

  ngOnInit(): void {
    this.form = this.campaignFormService.createForm();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.campaignId = id;
      this.loadCampaign(id);
    }

    // React to funding model changes to set/reset clinical minimum validators
    this.form.get('fundingModel')?.valueChanges.subscribe(model => {
      const control = this.form.get('minClinicalAmount');
      if (model === 'FLEX_MIN_CLINICAL') {
        control?.setValidators([Validators.required, Validators.min(0)]);
      } else {
        control?.clearValidators();
        control?.patchValue(null);
      }
      control?.updateValueAndValidity();
    });
  }

  private loadCampaign(id: string): void {
    this.campaignDetailService.getCampaignById(id).subscribe({
      next: (c: CampaignDto) => {
        const anyC = c as any;
        this.form.patchValue({
          title: c.title ?? '',
          description: c.description ?? '',
          category: c.category ?? 'CLINICAL_MATERIALS',
          targetAmount: c.targetAmount ?? null,
          minClinicalAmount: anyC.minClinicalAmount ?? null,
          validationType: anyC.validationType ?? 'MANUAL_ADMIN',
          fundingModel: anyC.modelType ?? 'ALL_OR_NOTHING',
          photoUrl: c.photoUrl ?? '',
          longDescription: c.longDescription ?? '',
          expectedImpact: c.expectedImpact ?? '',
          deadline: c.deadline ? new Date(c.deadline).toISOString().split('T')[0] : '',
        });
        // externalLinks
        const linksArray = this.campaignFormService.getExternalLinksArray(this.form);
        linksArray.clear();
        if (c.externalLinks) {
          c.externalLinks.forEach(link => {
            this.campaignFormService.addExternalLink(this.form, link.label, link.url);
          });
        }
      },
      error: () => {
        this.errorMessage.set('Erro ao carregar campanha.');
      }
    });
  }

  addLink(): void {
    const label = this.newLinkLabel().trim();
    const url = this.newLinkUrl().trim();
    if (!label || !url) return;
    this.campaignFormService.addExternalLink(this.form, label, url);
    this.newLinkLabel.set('');
    this.newLinkUrl.set('');
  }

  removeLink(index: number): void {
    this.campaignFormService.removeExternalLink(this.form, index);
  }

  // When a user selects a file, convert it to a base64 data URL and store it in the form
  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      this.form.patchValue({ photoUrl: reader.result as string });
    };
    reader.readAsDataURL(file);
  }

  onSubmit(): void {
    this.errorMessage.set('');
    this.isSubmitting.set(true);
    const excludeEssential = this.isEditMode();
    const payload = this.campaignFormService.getPayload(this.form, excludeEssential);

    if (this.isEditMode() && this.campaignId) {
      this.campaignDetailService.updateCampaignDetails(this.campaignId, payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/institution-campaigns']);
        },
        error: (err: any) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err.error?.message || 'Erro ao guardar.');
        }
      });
    } else {
      this.institutionCampaignService.createCampaign(payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/institution-campaigns']);
        },
        error: (err: any) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err.error?.message || 'Erro ao criar campanha.');
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/institution-campaigns']);
  }
}
