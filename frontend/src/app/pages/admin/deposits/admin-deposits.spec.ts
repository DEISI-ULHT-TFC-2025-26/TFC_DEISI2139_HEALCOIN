import { TestBed } from '@angular/core/testing';
import { AdminDepositsComponent } from './admin-deposits';
import { AdminDepositsService } from '../services/admin-deposits.service';
import { of } from 'rxjs';

describe('AdminDepositsComponent', () => {
  let mockService: any;

  beforeEach(() => {
    mockService = {
      getPendingDeposits: jasmine.createSpy('getPendingDeposits').and.returnValue(of([{ id: 'd1', amount: 100 }])),
      approveDeposit: jasmine.createSpy('approveDeposit').and.returnValue(of({ message: 'approved' })),
      rejectDeposit: jasmine.createSpy('rejectDeposit').and.returnValue(of({ message: 'rejected' })),
    };

    TestBed.configureTestingModule({
      imports: [AdminDepositsComponent],
      providers: [
        { provide: AdminDepositsService, useValue: mockService }
      ]
    });
  });

  it('loads pending deposits on init', () => {
    const fixture = TestBed.createComponent(AdminDepositsComponent);
    const comp = fixture.componentInstance;

    fixture.detectChanges();

    expect(mockService.getPendingDeposits).toHaveBeenCalled();
    expect(comp.deposits().length).toBe(1);
    expect(comp.isLoading()).toBeFalse();
  });

  it('openModal and confirmAction approve flow', (done) => {
    const fixture = TestBed.createComponent(AdminDepositsComponent);
    const comp = fixture.componentInstance;

    const deposit = { id: 'd1' } as any;
    comp.openModal(deposit, 'APPROVE');
    expect(comp.selectedDeposit()).toBe(deposit);
    expect(comp.modalAction()).toBe('APPROVE');

    comp.confirmAction();

    setTimeout(() => {
      expect(mockService.approveDeposit).toHaveBeenCalledWith('d1');
      expect(comp.notification()?.type).toBe('success');
      done();
    }, 20);
  });
});
