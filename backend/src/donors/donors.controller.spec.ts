import { DonorsController } from './donors.controller';

describe('DonorsController', () => {
  const mockDonorsService: any = {
    create: jest.fn(),
    updateProfile: jest.fn(),
    deactivate: jest.fn(),
    getProfile: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    getWalletByDonorId: jest.fn(),
  };

  const mockScannerService: any = {
    getBalance: jest.fn(),
    getNativeBalance: jest.fn(),
    getNativeSymbol: jest.fn().mockReturnValue('MATIC'),
  };

  const controller = new DonorsController(mockDonorsService, mockScannerService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('create delegates to service', async () => {
    const dto = { email: 'a@b.com', password: 'p' } as any;
    mockDonorsService.create.mockResolvedValue({ id: 'd1', email: 'a@b.com' });

    const res = await controller.create(dto);

    expect(mockDonorsService.create).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ id: 'd1', email: 'a@b.com' });
  });

  it('updateMe delegates when user ID present', async () => {
    const req = { user: { userId: 'u1' } };
    const dto = { firstName: 'John' } as any;
    mockDonorsService.updateProfile.mockResolvedValue({ id: 'u1' });

    await controller.updateMe(req, dto);

    expect(mockDonorsService.updateProfile).toHaveBeenCalledWith('u1', dto);
  });

  it('deactivateMe delegates when user ID present', async () => {
    const req = { user: { userId: 'u2' } };
    mockDonorsService.deactivate.mockResolvedValue({ id: 'u2' });

    await controller.deactivateMe(req);

    expect(mockDonorsService.deactivate).toHaveBeenCalledWith('u2');
  });

  it('getProfile delegates when user ID present', async () => {
    const req = { user: { userId: 'u3', accountId: 'acc1' } };
    mockDonorsService.getProfile.mockResolvedValue({
      userId: 'u3',
      email: 'x@y.com',
    });

    const res = await controller.getProfile(req);

    expect(mockDonorsService.getProfile).toHaveBeenCalledWith('u3', 'acc1');
  });

  it('getMyBalance returns balance object', async () => {
    const req = { user: { userId: 'u4' } };
    mockDonorsService.findOne.mockResolvedValue({ id: 'u4' });
    mockDonorsService.getWalletByDonorId.mockResolvedValue({
      address: '0x123',
    });
    mockScannerService.getBalance.mockResolvedValue('1000');
    mockScannerService.getNativeBalance.mockResolvedValue('0.5');
    mockScannerService.getNativeSymbol.mockReturnValue('MATIC');

    const res = await controller.getMyBalance(req);

    expect(res).toEqual({
      address: '0x123',
      balance: '1000',
      symbol: 'HLC',
      nativeBalance: '0.5',
      nativeSymbol: 'MATIC',
    });
  });

  it('findAll delegates to service', async () => {
    mockDonorsService.findAll.mockResolvedValue([]);

    await controller.findAll(10, 0);

    expect(mockDonorsService.findAll).toHaveBeenCalledWith(10, 0);
  });

  it('findOne delegates to service', async () => {
    mockDonorsService.findOne.mockResolvedValue({ id: 'u5' });

    await controller.findOne('u5');

    expect(mockDonorsService.findOne).toHaveBeenCalledWith('u5');
  });
});
