import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { DonorsService } from './donors.service';
import { Donor } from './entities/donor.entity';
import { WalletsService } from '../wallets/wallets.service';
import { WalletOwnerType } from '../wallets/wallet-owner.enum';
import { CreateDonorDto } from './dto/create-donor.dto';
import { Role } from '../auth/roles.enum';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';

jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue('salt'),
  hash: jest.fn().mockResolvedValue('hashedPassword'),
}));

describe('DonorsService', () => {
  let service: DonorsService;
  let donorRepository: jest.Mocked<Repository<Donor>>;
  let walletsService: jest.Mocked<WalletsService>;
  let authAccountsService: jest.Mocked<AuthAccountsService>;

  const mockDonor = {
    id: 'donor-uuid-123',
    email: 'john@test.com',
    firstName: 'John',
    lastName: 'Doe',
    fiscalId: '123456789',
  } as Donor;

  const mockWallet = {
    id: 'wallet-uuid-456',
    address: '0x1234567890abcdef',
    ownerType: WalletOwnerType.DONOR,
  } as any;

  beforeEach(async () => {
    const mockDonorRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    };

    const mockWalletsService = {
      createWallet: jest.fn(),
      removeWallet: jest.fn(),
    };

    const mockAuthAccountsService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonorsService,
        {
          provide: getRepositoryToken(Donor),
          useValue: mockDonorRepository,
        },
        {
          provide: WalletsService,
          useValue: mockWalletsService,
        },
        {
          provide: AuthAccountsService,
          useValue: mockAuthAccountsService,
        },
      ],
    }).compile();

    service = module.get<DonorsService>(DonorsService);
    donorRepository = module.get(getRepositoryToken(Donor));
    walletsService = module.get(WalletsService);
    authAccountsService = module.get(AuthAccountsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create donor profile and auth account', async () => {
    const dto: CreateDonorDto = {
      email: 'john@test.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
      fiscalId: '123456789',
      address: 'Test Street 123',
      country: 'PT',
    };

    donorRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue(null);
    walletsService.createWallet.mockResolvedValue(mockWallet);
    donorRepository.create.mockReturnValue({ ...mockDonor, wallet: mockWallet });
    donorRepository.save.mockResolvedValue({ ...mockDonor, wallet: mockWallet });
    donorRepository.findOneBy.mockResolvedValue(mockDonor);
    authAccountsService.create.mockResolvedValue({} as any);

    const result = await service.create(dto);

    expect(donorRepository.create).toHaveBeenCalledWith({
      firstName: dto.firstName,
      lastName: dto.lastName,
      address: dto.address,
      country: dto.country,
      email: dto.email,
      fiscalId: dto.fiscalId,
      wallet: mockWallet,
    });
    expect(authAccountsService.create).toHaveBeenCalledWith({
      email: dto.email,
      passwordHash: 'hashedPassword',
      role: Role.DONOR,
      profileId: mockDonor.id,
    });
    expect(result).toEqual(mockDonor);
  });

  it('should throw conflict for duplicated donor email or fiscal id in same country', async () => {
    donorRepository.findOne.mockResolvedValue(mockDonor);

    await expect(
      service.create({
        email: 'john@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        fiscalId: '123456789',
        address: 'Street',
        country: 'PT',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw bad request for invalid fiscal id format for PT', async () => {
    await expect(
      service.create({
        email: 'john@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        fiscalId: 'ABC123',
        address: 'Street',
        country: 'PT',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw conflict for duplicated auth account email', async () => {
    donorRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue({ id: 'existing' } as any);

    await expect(
      service.create({
        email: 'john@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        fiscalId: '123456789',
        address: 'Street',
        country: 'PT',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should rollback donor and wallet when auth account creation fails', async () => {
    donorRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue(null);
    walletsService.createWallet.mockResolvedValue(mockWallet);
    donorRepository.create.mockReturnValue({ ...mockDonor, wallet: mockWallet });
    donorRepository.save.mockResolvedValue({ ...mockDonor, wallet: mockWallet });
    authAccountsService.create.mockRejectedValue(new Error('boom'));

    await expect(
      service.create({
        email: 'john@test.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        fiscalId: '123456789',
        address: 'Street',
        country: 'PT',
      }),
    ).rejects.toThrow(InternalServerErrorException);

    expect(donorRepository.remove).toHaveBeenCalled();
    expect(walletsService.removeWallet).toHaveBeenCalledWith(mockWallet.id);
  });

  it('should return donor by id and throw not found when missing', async () => {
    donorRepository.findOneBy.mockResolvedValueOnce(mockDonor).mockResolvedValueOnce(null);

    await expect(service.findOne('donor-uuid-123')).resolves.toEqual(mockDonor);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

});
