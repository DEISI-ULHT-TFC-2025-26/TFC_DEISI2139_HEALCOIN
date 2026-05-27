import { TestBed } from '@angular/core/testing';
import { FiscalDetail } from './fiscal-detail';
import { FiscalListService } from '../fiscal-list/services/fiscal-list.service';
import { of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Printer, Info } from 'lucide-angular';

describe('FiscalDetail', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getReportById: jasmine.createSpy('getReportById').and.returnValue(of({ id: 'r1', year: 2025, totalDonated: 100, details: [], donorNif: '123' }))
    };

    TestBed.configureTestingModule({
      imports: [FiscalDetail, LucideAngularModule.pick({ ArrowLeft, Printer, Info })],
      providers: [
        { provide: FiscalListService, useValue: mockService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'r1' } } } }
      ]
    });
  });

  it('loads report when id is present', () => {
    const fixture = TestBed.createComponent(FiscalDetail);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getReportById).toHaveBeenCalledWith('r1');
    expect(comp.isLoading()).toBeFalse();
    expect(comp.report()!.year).toBe(2025);
  });
});
