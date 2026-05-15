import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AdminsService } from './admins.service';
import { Admin } from './entities/admin.entity';
import { CreateAdminDto } from './dto/create-admin.dto';
import { Role } from '../auth/roles.enum';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';
import { DonorsService } from '../donors/donors.service';
import { InstitutionsService } from '../institutions/institutions.service';
import { DepositsService } from '../deposits/deposits.service';
import { CampaignsService } from '../campaigns/campaigns.service';

jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue('salt'),
  hash: jest.fn().mockResolvedValue('hashedPassword'),
}));

describe('AdminsService', () => {
  let service: AdminsService;
  let adminRepository: jest.Mocked<Repository<Admin>>;
  let authAccountsService: jest.Mocked<AuthAccountsService>;

  const mockAdmin = {
    id: 'admin-uuid-123',
    email: 'admin@test.com',
    name: 'Admin User',
  } as Admin;

  beforeEach(async () => {
    const mockAdminRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    };

    const mockAuthAccountsService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    const mockDonorsService = {
      countActiveDonors: jest.fn(),
      getAllDonors: jest.fn(),
    };

    const mockInstitutionsService = {
      countActiveInstitutions: jest.fn(),
      findAll: jest.fn(),
    };

    const mockDepositsService = {
      countPendingDeposits: jest.fn(),
    };

    const mockCampaignsService = {
      countActiveCampaigns: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminsService,
        {
          provide: getRepositoryToken(Admin),
          useValue: mockAdminRepository,
        },
        {
          provide: AuthAccountsService,
          useValue: mockAuthAccountsService,
        },
        {
          provide: DonorsService,
          useValue: mockDonorsService,
        },
        {
          provide: InstitutionsService,
          useValue: mockInstitutionsService,
        },
        {
          provide: DepositsService,
          useValue: mockDepositsService,
        },
        {
          provide: CampaignsService,
          useValue: mockCampaignsService,
        },
      ],
    }).compile();

    service = module.get<AdminsService>(AdminsService);
    adminRepository = module.get(getRepositoryToken(Admin));
    authAccountsService = module.get(AuthAccountsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create admin profile and auth account', async () => {
    const dto: CreateAdminDto = {
      email: 'newadmin@test.com',
      name: 'New Admin',
      password: 'SecurePassword123!',
    };

    authAccountsService.findByEmail.mockResolvedValue(null);
    adminRepository.create.mockReturnValue({ ...mockAdmin, email: dto.email, name: dto.name });
    adminRepository.save.mockResolvedValue({ ...mockAdmin, email: dto.email, name: dto.name });
    authAccountsService.create.mockResolvedValue({} as any);

    const result = await service.create(dto);

    expect(authAccountsService.findByEmail).toHaveBeenCalledWith(dto.email);
    expect(bcrypt.hash).toHaveBeenCalledWith(dto.password, 'salt');
    expect(adminRepository.create).toHaveBeenCalledWith({
      email: dto.email,
      name: dto.name,
    });
    expect(authAccountsService.create).toHaveBeenCalledWith({
      email: dto.email,
      passwordHash: 'hashedPassword',
      role: Role.ADMIN,
      profileId: result.id,
    });
  });

  it('should throw conflict when auth account email exists', async () => {
    const dto: CreateAdminDto = {
      email: 'admin@test.com',
      name: 'Admin',
      password: 'SecurePassword123!',
    };

    authAccountsService.findByEmail.mockResolvedValue({ id: 'existing' } as any);

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
    expect(adminRepository.save).not.toHaveBeenCalled();
  });

  it('should rollback profile when auth account creation fails', async () => {
    const dto: CreateAdminDto = {
      email: 'rollback@test.com',
      name: 'Rollback',
      password: 'SecurePassword123!',
    };

    authAccountsService.findByEmail.mockResolvedValue(null);
    adminRepository.create.mockReturnValue({ ...mockAdmin, email: dto.email, name: dto.name });
    adminRepository.save.mockResolvedValue({ ...mockAdmin, email: dto.email, name: dto.name });
    authAccountsService.create.mockRejectedValue(new Error('failed'));

    await expect(service.create(dto)).rejects.toThrow('failed');
    expect(adminRepository.remove).toHaveBeenCalled();
  });

  it('should return one admin by id', async () => {
    adminRepository.findOneBy.mockResolvedValue(mockAdmin);

    const result = await service.findOne('admin-uuid-123');

    expect(result).toEqual(mockAdmin);
  });

  it('should throw not found for missing admin id', async () => {
    adminRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('should create seeded admin using provided password hash', async () => {
    authAccountsService.findByEmail.mockResolvedValue(null);
    adminRepository.create.mockReturnValue(mockAdmin);
    adminRepository.save.mockResolvedValue(mockAdmin);
    authAccountsService.create.mockResolvedValue({} as any);

    await service.createAdminSeed({
      email: 'seed@admin.com',
      name: 'Seed Admin',
      passwordHash: 'preHashed',
    });

    expect(authAccountsService.create).toHaveBeenCalledWith({
      email: 'admin@test.com',
      passwordHash: 'preHashed',
      role: Role.ADMIN,
      profileId: 'admin-uuid-123',
    });
  });
});
