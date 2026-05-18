import { BadRequestException } from '@nestjs/common';
import { DepositsController } from './deposits.controller';

describe('DepositsController', () => {
  const mockDepositsService: any = {
    requestTopUp: jest.fn(),
    getDonorDeposits: jest.fn(),
    findAllPending: jest.fn(),
    approveTopUp: jest.fn(),
    rejectTopUp: jest.fn(),
  };

  const controller = new DepositsController(mockDepositsService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('requestTopUp throws when user ID missing', async () => {
    const req = { user: {} };
    const dto = { fiatAmount: 100 } as any;

    await expect(controller.requestTopUp(req, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('requestTopUp delegates when user ID present', async () => {
    const req = { user: { userId: 'u1' } };
    const dto = { fiatAmount: 100 } as any;
    mockDepositsService.requestTopUp.mockResolvedValue({ id: 'dep1' });

    const res = await controller.requestTopUp(req, dto);

    expect(mockDepositsService.requestTopUp).toHaveBeenCalledWith('u1', 100);
    expect(res.deposit).toEqual({ id: 'dep1' });
  });

  it('getDonorDeposits throws when user ID missing', async () => {
    const req = { user: {} };

    await expect(controller.getDonorDeposits(req)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('getDonorDeposits delegates when user ID present', async () => {
    const req = { user: { userId: 'u2' } };
    mockDepositsService.getDonorDeposits.mockResolvedValue([]);

    await controller.getDonorDeposits(req, '20');

    expect(mockDepositsService.getDonorDeposits).toHaveBeenCalledWith('u2', 20);
  });

  it('getPendingTopUps delegates to service', async () => {
    mockDepositsService.findAllPending.mockResolvedValue([]);

    await controller.getPendingTopUps();

    expect(mockDepositsService.findAllPending).toHaveBeenCalled();
  });

  it('approveTopUp delegates to service', async () => {
    mockDepositsService.approveTopUp.mockResolvedValue({ id: 'dep2' });

    const res = await controller.approveTopUp('dep2');

    expect(mockDepositsService.approveTopUp).toHaveBeenCalledWith('dep2');
    expect(res.deposit).toEqual({ id: 'dep2' });
  });

  it('rejectTopUp delegates to service', async () => {
    mockDepositsService.rejectTopUp.mockResolvedValue({ id: 'dep3' });

    const res = await controller.rejectTopUp('dep3');

    expect(mockDepositsService.rejectTopUp).toHaveBeenCalledWith('dep3');
    expect(res.deposit).toEqual({ id: 'dep3' });
  });
});
