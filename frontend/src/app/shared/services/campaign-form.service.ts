import { Injectable, inject } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';

@Injectable({ providedIn: 'root' })
export class CampaignFormService {
  private fb = inject(FormBuilder);

  createForm(): FormGroup {
    return this.fb.group({
      // Required fields
      title: ['', Validators.required],
      description: [''],
      category: ['CLINICAL_MATERIALS'],
      targetAmount: [null, Validators.min(0)],
      minClinicalAmount: [null],
      validationType: ['MANUAL_ADMIN'],
      fundingModel: ['ALL_OR_NOTHING'],
      // Optional details
      photoUrl: [''],
      longDescription: [''],
      expectedImpact: [''],
      deadline: [''],
      externalLinks: this.fb.array([]),
    });
  }

  externalLinkFormGroup(): FormGroup {
    return this.fb.group({
      label: ['', Validators.required],
      url: ['', Validators.required],
    });
  }

  getExternalLinksArray(form: FormGroup): FormArray {
    return form.get('externalLinks') as FormArray;
  }

  addExternalLink(form: FormGroup, label: string, url: string): void {
    const links = this.getExternalLinksArray(form);
    links.push(this.externalLinkFormGroup());
    const lastIndex = links.length - 1;
    links.at(lastIndex).patchValue({ label, url });
  }

  removeExternalLink(form: FormGroup, index: number): void {
    const links = this.getExternalLinksArray(form);
    links.removeAt(index);
  }

  getPayload(form: FormGroup, excludeEssentialFields: boolean = false): any {
    const raw = form.getRawValue();
    const payload: any = {};
    // Required fields – skip when editing (information is on‑chain)
    if (!excludeEssentialFields) {
      if (raw.title?.trim()) payload.title = raw.title.trim();
      if (raw.description?.trim()) payload.description = raw.description.trim();
      if (raw.category) payload.category = raw.category;
      if (raw.targetAmount != null) payload.targetAmount = raw.targetAmount;
      if (raw.minClinicalAmount != null) payload.minClinicalAmount = raw.minClinicalAmount;
      if (raw.validationType) payload.validationType = raw.validationType;
      if (raw.fundingModel) payload.modelType = raw.fundingModel;
    }
    // Optional details – always sent
    if (raw.photoUrl?.trim()) payload.photoUrl = raw.photoUrl.trim();
    if (raw.longDescription?.trim()) payload.longDescription = raw.longDescription.trim();
    if (raw.expectedImpact?.trim()) payload.expectedImpact = raw.expectedImpact.trim();
    if (raw.deadline) payload.deadline = new Date(raw.deadline).toISOString();
    if (raw.externalLinks?.length) payload.externalLinks = raw.externalLinks;
    return payload;
  }
}
