import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { InstitutionsService } from './institutions.service';
import { Institution } from './entities/institution.entity';
import { CreateInstitutionDto } from './dto/create-institution.dto';
import { UpdateInstitutionDto } from './dto/update-institution.dto';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';
import { Role } from '../auth/roles.enum';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashedPassword'),
}));

describe('InstitutionsService', () => {
  let service: InstitutionsService;
  let institutionRepository: jest.Mocked<Repository<Institution>>;
  let authAccountsService: jest.Mocked<AuthAccountsService>;

  const mockInstitution = {
    id: 'institution-uuid-123',
    name: 'Hospital Test',
    email: 'hospital@test.com',
    fiscalId: '987654321',
    contacts: [],
  } as unknown as Institution;

  beforeEach(async () => {
    const mockInstitutionRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const mockAuthAccountsService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstitutionsService,
        {
          provide: getRepositoryToken(Institution),
          useValue: mockInstitutionRepository,
        },
        {
          provide: AuthAccountsService,
          useValue: mockAuthAccountsService,
        },
      ],
    }).compile();

    service = module.get<InstitutionsService>(InstitutionsService);
    institutionRepository = module.get(getRepositoryToken(Institution));
    authAccountsService = module.get(AuthAccountsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create institution profile and auth account', async () => {
    const dto: CreateInstitutionDto = {
      name: 'New Hospital',
      email: 'newhospital@test.com',
      fiscalId: '123123123',
      password: 'SecurePassword123!',
      country: 'Portugal',
      address: '123 Medical Street',
      phone: '+351912345678',
    };

    institutionRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue(null);
    institutionRepository.create.mockReturnValue({ ...mockInstitution, email: dto.email, name: dto.name, fiscalId: dto.fiscalId });
    institutionRepository.save.mockResolvedValue({ ...mockInstitution, email: dto.email, name: dto.name, fiscalId: dto.fiscalId });
    authAccountsService.create.mockResolvedValue({} as any);

    const result = await service.create(dto);

    expect(bcrypt.hash).toHaveBeenCalledWith(dto.password, 10);
    expect(institutionRepository.create).toHaveBeenCalledWith({
      name: dto.name,
      email: dto.email,
      fiscalId: dto.fiscalId,
      country: dto.country,
      address: dto.address,
      phone: dto.phone,
    });
    expect(authAccountsService.create).toHaveBeenCalledWith({
      email: dto.email,
      passwordHash: 'hashedPassword',
      role: Role.INSTITUTION,
      profileId: result.id,
    });
  });

  it('should throw conflict when profile email/fiscal already exists', async () => {
    institutionRepository.findOne.mockResolvedValue(mockInstitution);

    await expect(
      service.create({
        name: 'New Hospital',
        email: 'newhospital@test.com',
        fiscalId: '123123123',
        password: 'SecurePassword123!',
        country: 'Portugal',
        address: '123 Medical Street',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw conflict when auth account email already exists', async () => {
    institutionRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue({ id: 'existing' } as any);

    await expect(
      service.create({
        name: 'New Hospital',
        email: 'newhospital@test.com',
        fiscalId: '123123123',
        password: 'SecurePassword123!',
        country: 'Portugal',
        address: '123 Medical Street',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should rollback profile when auth account creation fails', async () => {
    institutionRepository.findOne.mockResolvedValue(null);
    authAccountsService.findByEmail.mockResolvedValue(null);
    institutionRepository.create.mockReturnValue(mockInstitution);
    institutionRepository.save.mockResolvedValue(mockInstitution);
    authAccountsService.create.mockRejectedValue(new Error('failed'));

    await expect(
      service.create({
        name: 'New Hospital',
        email: 'newhospital@test.com',
        fiscalId: '123123123',
        password: 'SecurePassword123!',
        country: 'Portugal',
        address: '123 Medical Street',
      }),
    ).rejects.toThrow('failed');

    expect(institutionRepository.remove).toHaveBeenCalledWith(mockInstitution);
  });

  it('should return one institution and throw not found when missing', async () => {
    institutionRepository.findOne
      .mockResolvedValueOnce(mockInstitution)
      .mockResolvedValueOnce(null);

    await expect(service.findOne('institution-uuid-123')).resolves.toEqual(mockInstitution);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('should update and remove institution', async () => {
    const updateDto: UpdateInstitutionDto = {
      name: 'Updated Hospital Name',
    };

    institutionRepository.findOne.mockResolvedValue(mockInstitution);
    institutionRepository.merge.mockImplementation((entity, dto) => Object.assign(entity, dto));
    institutionRepository.save.mockResolvedValue({ ...mockInstitution, ...updateDto });
    institutionRepository.remove.mockResolvedValue(mockInstitution);

    await expect(service.update(mockInstitution.id, updateDto)).resolves.toBeDefined();
    await expect(service.remove(mockInstitution.id)).resolves.toBeUndefined();
  });

});
