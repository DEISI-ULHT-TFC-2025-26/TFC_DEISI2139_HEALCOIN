import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DonorsService } from './donors.service';
import { Donor } from './entities/donor.entity';
import { WalletsService } from '../wallets/wallets.service';
import { AdminsService } from '../admins/admins.service';
import { WalletOwnerType } from '../wallets/wallet-owner.enum';
import { CreateDonorDto } from './dto/create-donor.dto';
import { Role } from '../auth/roles.enum';
import * as bcrypt from 'bcrypt';

// Mock bcrypt module
jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue('salt'),
  hash: jest.fn().mockResolvedValue('hashedPassword'),
  compare: jest.fn().mockResolvedValue(true),
}));

describe('DonorsService', () => {
  let service: DonorsService;
  let donorRepository: jest.Mocked<Repository<Donor>>;
  let walletsService: jest.Mocked<WalletsService>;
  let adminsService: jest.Mocked<AdminsService>;

  const mockDonor: Partial<Donor> = {
    id: 'donor-uuid-123',
    email: 'john@test.com',
    firstName: 'John',
    lastName: 'Doe',
    fiscalId: '123456789',
    role: Role.DONOR,
    createdAt: new Date(),
  };

  const mockWallet = {
    id: 'wallet-uuid-456',
    address: '0x1234567890abcdef',
    encryptedPrivateKey: 'encrypted',
    iv: 'iv-string',
    status: 'ACTIVE',
    ownerType: WalletOwnerType.DONOR,
  };

  beforeEach(async () => {
    const mockDonorRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    const mockWalletsService = {
      createWallet: jest.fn(),
      removeWallet: jest.fn(),
    };

    const mockAdminsService = {
      findByEmail: jest.fn(),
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
          provide: AdminsService,
          useValue: mockAdminsService,
        },
      ],
    }).compile();

    service = module.get<DonorsService>(DonorsService);
    donorRepository = module.get(getRepositoryToken(Donor));
    walletsService = module.get(WalletsService);
    adminsService = module.get(AdminsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDonorDto: CreateDonorDto = {
      email: 'john@test.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
      fiscalId: '123456789',
      address: 'Test Street 123',
      country: 'Portugal',
    };

    it('should successfully create a donor with wallet', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null); // No existing donor
      adminsService.findByEmail.mockResolvedValue(null); // No existing admin
      walletsService.createWallet.mockResolvedValue(mockWallet as any);
      donorRepository.create.mockReturnValue({
        ...mockDonor,
        wallet: mockWallet,
      } as any);
      donorRepository.save.mockResolvedValue({
        ...mockDonor,
        wallet: mockWallet,
      } as any);

      // Act
      const result = await service.create(createDonorDto);

      // Assert
      expect(donorRepository.findOne).toHaveBeenCalledWith({
        where: [
          { email: createDonorDto.email },
          { fiscalId: createDonorDto.fiscalId },
        ],
      });
      expect(adminsService.findByEmail).toHaveBeenCalledWith(
        createDonorDto.email,
      );
      expect(walletsService.createWallet).toHaveBeenCalledWith(
        WalletOwnerType.DONOR,
      );
      expect(donorRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(result.email).toBe(mockDonor.email);
      expect(result.password).toBeUndefined(); // Password should be removed
    });

    it('should hash the password before saving', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue(null);
      walletsService.createWallet.mockResolvedValue(mockWallet as any);
      donorRepository.create.mockReturnValue(mockDonor as any);
      donorRepository.save.mockResolvedValue(mockDonor as any);

      const bcryptGenSaltSpy = jest.spyOn(bcrypt, 'genSalt');
      const bcryptHashSpy = jest.spyOn(bcrypt, 'hash');

      // Act
      await service.create(createDonorDto);

      // Assert
      expect(bcryptGenSaltSpy).toHaveBeenCalled();
      expect(bcryptHashSpy).toHaveBeenCalledWith(
        createDonorDto.password,
        expect.anything(),
      );
    });

    it('should throw ConflictException if email already exists in donors', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(mockDonor as any);

      // Act & Assert
      await expect(service.create(createDonorDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createDonorDto)).rejects.toThrow(
        'Email or Fiscal ID already exists',
      );
      expect(walletsService.createWallet).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if fiscal ID already exists', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue({
        ...mockDonor,
        fiscalId: createDonorDto.fiscalId,
      } as any);

      // Act & Assert
      await expect(service.create(createDonorDto)).rejects.toThrow(
        ConflictException,
      );
      expect(walletsService.createWallet).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if email exists in admins', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue({
        email: createDonorDto.email,
      } as any);

      // Act & Assert
      await expect(service.create(createDonorDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createDonorDto)).rejects.toThrow(
        'Email already in use',
      );
      expect(walletsService.createWallet).not.toHaveBeenCalled();
    });

    it('should rollback wallet creation if donor save fails', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue(null);
      walletsService.createWallet.mockResolvedValue(mockWallet as any);
      donorRepository.create.mockReturnValue(mockDonor as any);
      donorRepository.save.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(service.create(createDonorDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(walletsService.removeWallet).toHaveBeenCalledWith(mockWallet.id);
    });
  });

  describe('findAll', () => {
    it('should return an array of donors', async () => {
      // Arrange
      const donors = [mockDonor, { ...mockDonor, id: 'donor-uuid-456' }];
      donorRepository.find.mockResolvedValue(donors as any);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual(donors);
      expect(donorRepository.find).toHaveBeenCalled();
    });

    it('should return empty array if no donors exist', async () => {
      // Arrange
      donorRepository.find.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a donor by id', async () => {
      // Arrange
      donorRepository.findOneBy.mockResolvedValue(mockDonor as any);

      // Act
      const result = await service.findOne('donor-uuid-123');

      // Assert
      expect(result).toEqual(mockDonor);
      expect(donorRepository.findOneBy).toHaveBeenCalledWith({
        id: 'donor-uuid-123',
      });
    });

    it('should throw NotFoundException if donor not found', async () => {
      // Arrange
      donorRepository.findOneBy.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        'Donor with ID non-existent-id not found',
      );
    });
  });

  describe('findByEmail', () => {
    it('should return donor with password field for authentication', async () => {
      // Arrange
      const donorWithPassword = { ...mockDonor, password: 'hashed-password' };
      donorRepository.findOne.mockResolvedValue(donorWithPassword as any);

      // Act
      const result = await service.findByEmail('john@test.com');

      // Assert
      expect(result).toEqual(donorWithPassword);
      expect(donorRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'john@test.com' },
        select: ['id', 'email', 'password', 'firstName', 'lastName', 'role'],
      });
    });

    it('should return null if donor not found', async () => {
      // Arrange
      donorRepository.findOne.mockResolvedValue(null);

      // Act
      const result = await service.findByEmail('nonexistent@test.com');

      // Assert
      expect(result).toBeNull();
    });
  });
});
