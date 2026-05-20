import { TestBed } from '@angular/core/testing';
import { DepositList } from './deposit-list';
import { DepositListService } from './service/deposit.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';
import { LucideAngularModule, ArrowLeft, Plus, CheckCircle, X, Wallet } from 'lucide-angular';

describe('DepositList', () => {
  let mockService: any;
  let mockRouter: any;

  beforeEach(() => {
    mockService = {
      getDeposits: jasmine.createSpy('getDeposits').and.returnValue(of([])),
      requestTopUp: jasmine.createSpy('requestTopUp').and.returnValue(of({ message: 'ok' }))
    };
    mockRouter = { navigate: jasmine.createSpy('navigate') };

    TestBed.configureTestingModule({
      imports: [DepositList, RouterTestingModule, LucideAngularModule.pick({ ArrowLeft, Plus, CheckCircle, X, Wallet })],
      providers: [
        { provide: DepositListService, useValue: mockService }
      ]
    });
  });

  it('loads deposits on init', () => {
    const fixture = TestBed.createComponent(DepositList);
    const comp = fixture.componentInstance;

    fixture.detectChanges();
    expect(mockService.getDeposits).toHaveBeenCalled();
    expect(comp.isLoading()).toBeFalse();
  });

  it('submitDeposit validates and requests top up', () => {
    const fixture = TestBed.createComponent(DepositList);
    const comp = fixture.componentInstance;

    comp.openModal();
    comp.setFiatAmountInput('100');
    comp.submitDeposit();

    expect(mockService.requestTopUp).toHaveBeenCalledWith({ fiatAmount: 100 });
  });
});
