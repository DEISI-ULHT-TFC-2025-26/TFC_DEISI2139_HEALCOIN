import { TestBed } from '@angular/core/testing';
import { FiscalList } from './fiscal-list';
import { FiscalListService } from './services/fiscal-list.service';
import { of } from 'rxjs';
import { LucideAngularModule, Printer, FileText, ArrowLeft, Plus } from 'lucide-angular';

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
});
