import { TestBed } from '@angular/core/testing';
import { CreateCampaignModal, CampaignModelType } from './create-campaign-modal';
import { InstitutionCampaignService } from '../../institution-dashboard/services/institution-campaign.service';
import { LucideAngularModule, Plus } from 'lucide-angular';
import { of, throwError } from 'rxjs';

describe('CreateCampaignModal', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      createCampaign: jasmine.createSpy('createCampaign').and.returnValue(of({}))
    };

    TestBed.configureTestingModule({
      imports: [CreateCampaignModal, LucideAngularModule.pick({ Plus })],
      providers: [{ provide: InstitutionCampaignService, useValue: mockService }]
    });
  });

  it('shows validation error when required fields are missing', () => {
    const fixture = TestBed.createComponent(CreateCampaignModal);
    const comp = fixture.componentInstance;

    comp.title.set('');
    comp.targetAmount.set(null);

    comp.onSubmit();

    expect(comp.errorMessage()).toContain('Por favor, preencha');
    expect(mockService.createCampaign).not.toHaveBeenCalled();
  });

  it('submits successfully and emits created and closed', () => {
    const fixture = TestBed.createComponent(CreateCampaignModal);
    const comp = fixture.componentInstance;

    spyOn(comp.created, 'emit');
    spyOn(comp.closed, 'emit');

    comp.title.set('Nova campanha');
    comp.targetAmount.set(100);
    comp.modelType.set(CampaignModelType.ALL_OR_NOTHING);

    comp.onSubmit();

    expect(mockService.createCampaign).toHaveBeenCalled();
    expect(comp.isSubmitting()).toBeFalse();
    expect(comp.created.emit).toHaveBeenCalled();
    expect(comp.closed.emit).toHaveBeenCalled();
  });

  it('handles service error and shows message', () => {
    mockService.createCampaign.and.returnValue(throwError(() => ({ error: { message: 'fail' } })));
    const fixture = TestBed.createComponent(CreateCampaignModal);
    const comp = fixture.componentInstance;

    spyOn(console, 'error').and.stub();

    comp.title.set('T');
    comp.targetAmount.set(50);

    comp.onSubmit();

    expect(comp.errorMessage()).toBe('fail');
    expect(comp.isSubmitting()).toBeFalse();
  });
});
