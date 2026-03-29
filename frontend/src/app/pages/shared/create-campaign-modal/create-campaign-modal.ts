import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { InstitutionCampaignService } from '../../institution-dashboard/services/institution-campaign.service';
import { AuthSessionService } from '../../../auth/auth-session.service';

export enum ValidationType {
  MANUAL_ADMIN = 'MANUAL_ADMIN',
  AUTO_GOAL = 'AUTO_GOAL',
}

export enum CampaignModelType {
  ALL_OR_NOTHING = 'ALL_OR_NOTHING',
  FLEX_MIN_CLINICAL = 'FLEX_MIN_CLINICAL',
}

@Component({
  selector: 'app-create-campaign-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './create-campaign-modal.html',
})
export class CreateCampaignModal {
  private campaignService = inject(InstitutionCampaignService);
  private authService = inject(AuthSessionService);

  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  // Use signals for form data
  title = signal('');
  description = signal('');
  targetAmount = signal<number | null>(null);
  validationType = signal<ValidationType>(ValidationType.MANUAL_ADMIN);
  modelType = signal<CampaignModelType>(CampaignModelType.ALL_OR_NOTHING);
  minClinicalAmount = signal<number | null>(null);

  isSubmitting = signal(false);
  errorMessage = signal('');

  close(): void {
    if (this.isSubmitting()) return;
    this.closed.emit();
  }

  onSubmit(): void {
    this.errorMessage.set('');
    
    const institutionId = this.authService.getUserIdFromToken();
    if (!institutionId) {
      this.errorMessage.set('Sessão expirada. Por favor, faça login novamente.');
      return;
    }

    if (!this.title() || !this.targetAmount()) {
      this.errorMessage.set('Por favor, preencha todos os campos obrigatórios (Título e Objetivo).');
      return;
    }

    if (this.modelType() === CampaignModelType.FLEX_MIN_CLINICAL && !this.minClinicalAmount()) {
      this.errorMessage.set('Para o modelo Flexível, o Mínimo Clínico é obrigatório.');
      return;
    }

    this.isSubmitting.set(true);

    const payload = {
      title: this.title(),
      description: this.description(),
      targetAmount: this.targetAmount(),
      institutionId: institutionId,
      validationType: this.validationType(),
      modelType: this.modelType(),
      minClinicalAmount: this.modelType() === CampaignModelType.FLEX_MIN_CLINICAL ? this.minClinicalAmount() : null
    };

    this.campaignService.createCampaign(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.created.emit();
        this.close();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err.error?.message || 'Erro ao criar campanha. Tente novamente.');
        console.error('Error creating campaign:', err);
      }
    });
  }
}
