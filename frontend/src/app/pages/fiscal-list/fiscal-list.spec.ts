import { TestBed } from '@angular/core/testing';
import { FiscalList } from './fiscal-list';
import { FiscalListService } from './services/fiscal-list.service';
import { of, throwError } from 'rxjs';
import { LucideAngularModule, Printer, FileText, ArrowLeft, Plus } from 'lucide-angular';
import { Router } from '@angular/router';

describe('FiscalList', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getAllReports: jasmine.createSpy('getAllReports').and.returnValue(of([])),
      generateReport: jasmine.createSpy('generateReport').and.returnValue(of({}))
    };

    TestBed.configureTestingModule({
      imports: [FiscalList, LucideAngularModule.pick({ ArrowLeft, Printer, FileText, Plus })],
      providers: [
        { provide: FiscalListService, useValue: mockService }
      ]
    });
  });

  it('loads fiscal reports on init', () => {
    const fixture = TestBed.createComponent(FiscalList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getAllReports).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
  });

  it('navigates back to donor dashboard', () => {
    const fixture = TestBed.createComponent(FiscalList);
    const comp = fixture.componentInstance;

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    comp.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/donor-dashboard']);
  });

  it('opens fiscal modal and handles generation errors', () => {
    mockService.generateReport.and.returnValue(throwError(() => ({ error: { message: 'no reports' } })));
    spyOn(console, 'error').and.stub();

    const fixture = TestBed.createComponent(FiscalList);
    const comp = fixture.componentInstance;

    comp.openFiscalModal();
    expect(comp.isFiscalModalOpen()).toBeTrue();

    comp.fiscalYear.set(2024);
    comp.generateFiscalReport();

    expect(mockService.generateReport).toHaveBeenCalledWith(2024);
    expect(comp.isGeneratingFiscal()).toBeFalse();
    expect(comp.errorMessage()).toBe('no reports');
  });
});
