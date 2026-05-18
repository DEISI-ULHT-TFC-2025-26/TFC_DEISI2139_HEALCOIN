import { BadRequestException } from '@nestjs/common';
import { DonationsController } from './donations.controller';

describe('DonationsController', () => {
  const mockDonationsService: any = {
    create: jest.fn(),
    findAll: jest.fn(),
    findMyDonations: jest.fn(),
    findMyDonationsPaginated: jest.fn(),
  };

  const controller = new DonationsController(mockDonationsService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('throws when user ID missing on create', () => {
    const req = { user: {} };
    expect(() =>
      controller.create(req, { campaignId: 'c1', amount: 100 } as any),
    ).toThrow(BadRequestException);
  });

  it('delegates to service.create when user ID present', async () => {
    const req = { user: { userId: 'u1' } };
    const dto = { campaignId: 'c1', amount: 100 } as any;
    mockDonationsService.create.mockResolvedValue({ id: 'd1' });

    const res = await controller.create(req, dto);

    expect(mockDonationsService.create).toHaveBeenCalledWith('u1', dto);
    expect(res).toEqual({ id: 'd1' });
  });

  it('findAll delegates to service', async () => {
    mockDonationsService.findAll.mockResolvedValue([]);

    await controller.findAll({ limit: 20 } as any);

    expect(mockDonationsService.findAll).toHaveBeenCalledWith(20);
  });

  it('findMyDonations throws when user ID missing', () => {
    const req = { user: {} };
    expect(() =>
      controller.findMyDonations(req, { limit: 10 } as any),
    ).toThrow(BadRequestException);
  });

  it('findMyDonations delegates when user ID present', async () => {
    const req = { user: { userId: 'u2' } };
    mockDonationsService.findMyDonations.mockResolvedValue([]);

    await controller.findMyDonations(req, { limit: 15 } as any);

    expect(mockDonationsService.findMyDonations).toHaveBeenCalledWith('u2', 15);
  });

  it('findMyDonationsPaginated delegates when user ID present', async () => {
    const req = { user: { userId: 'u3' } };
    mockDonationsService.findMyDonationsPaginated.mockResolvedValue({
      data: [],
    });

    await controller.findMyDonationsPaginated(
      req,
      { page: 1, limit: 10 } as any,
    );

    expect(mockDonationsService.findMyDonationsPaginated).toHaveBeenCalledWith(
      'u3',
      1,
      10,
    );
  });
});
