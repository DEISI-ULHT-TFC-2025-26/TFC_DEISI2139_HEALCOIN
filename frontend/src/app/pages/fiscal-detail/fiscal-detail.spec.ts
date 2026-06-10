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
      getReportById: jasmine
        .createSpy('getReportById')
        .and.returnValue(
          of({ id: 'r1', year: 2025, totalDonated: 100, details: [], donorNif: '123' }),
        ),
      downloadReportPdf: jasmine
        .createSpy('downloadReportPdf')
        .and.returnValue(of(new Blob(['pdf-content'], { type: 'application/pdf' }))),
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

  it('downloads report PDF when printReport is called', () => {
    const fixture = TestBed.createComponent(FiscalDetail);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const anchor = document.createElement('a');
    const clickSpy = spyOn(anchor, 'click');
    spyOn(document, 'createElement').and.returnValue(anchor);
    const createObjectUrlSpy = spyOn(window.URL, 'createObjectURL').and.returnValue('blob:test');
    const revokeObjectUrlSpy = spyOn(window.URL, 'revokeObjectURL');
    const appendChildSpy = spyOn(document.body, 'appendChild').and.callThrough();
    const removeChildSpy = spyOn(document.body, 'removeChild').and.callThrough();

    comp.printReport();

    expect(mockService.downloadReportPdf).toHaveBeenCalledWith('r1');
    expect(createObjectUrlSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:test');
    expect(appendChildSpy).toHaveBeenCalledWith(anchor);
    expect(removeChildSpy).toHaveBeenCalledWith(anchor);
  });
});
