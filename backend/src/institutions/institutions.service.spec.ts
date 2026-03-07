import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InstitutionsService } from './institutions.service';
import { Institution } from './entities/institution.entity';
import { CreateInstitutionDto } from './dto/create-institution.dto';
import { UpdateInstitutionDto } from './dto/update-institution.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

// Mock bcrypt module
jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashedPassword'),
  compare: jest.fn().mockResolvedValue(true),
}));

describe('InstitutionsService', () => {
  let service: InstitutionsService;
  let institutionRepository: jest.Mocked<Repository<Institution>>;

  const mockInstitution = {
    id: 'institution-uuid-123',
    name: 'Hospital Test',
    email: 'hospital@test.com',
    fiscalId: '987654321',
    password: '$2b$10$hashedPassword123',
    contacts: [],
  };

  beforeEach(async () => {
    const mockInstitutionRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstitutionsService,
        {
          provide: getRepositoryToken(Institution),
          useValue: mockInstitutionRepository,
        },
      ],
    }).compile();

    service = module.get<InstitutionsService>(InstitutionsService);
    institutionRepository = module.get(getRepositoryToken(Institution));
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createInstitutionDto: CreateInstitutionDto = {
      name: 'New Hospital',
      email: 'newhospital@test.com',
      fiscalId: '123123123',
      password: 'SecurePassword123!',
      country: 'Portugal',
      address: '123 Medical Street',
      phone: '+351912345678',
    };

    it('should create a new institution successfully', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null); // No conflict
      institutionRepository.create.mockReturnValue(mockInstitution as any);
      institutionRepository.save.mockResolvedValue(mockInstitution as any);

      // Act
      const result = await service.create(createInstitutionDto);

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: [
          { email: createInstitutionDto.email },
          { fiscalId: createInstitutionDto.fiscalId },
        ],
      });
      expect(bcrypt.hash).toHaveBeenCalledWith(
        createInstitutionDto.password,
        10,
      );
      expect(institutionRepository.create).toHaveBeenCalledWith({
        name: createInstitutionDto.name,
        email: createInstitutionDto.email,
        fiscalId: createInstitutionDto.fiscalId,
        country: createInstitutionDto.country,
        address: createInstitutionDto.address,
        phone: createInstitutionDto.phone,
        password: 'hashedPassword',
      });
      expect(institutionRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should hash the password before saving', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);
      institutionRepository.create.mockReturnValue(mockInstitution as any);
      institutionRepository.save.mockResolvedValue(mockInstitution as any);

      // Act
      await service.create(createInstitutionDto);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith(
        createInstitutionDto.password,
        10,
      );
    });

    it('should throw ConflictException when email already exists', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);

      // Act & Assert
      await expect(service.create(createInstitutionDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createInstitutionDto)).rejects.toThrow(
        'Email or Fiscal ID already exists',
      );
      expect(institutionRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when fiscalId already exists', async () => {
      // Arrange
      const existingInstitutionWithSameFiscalId = {
        ...mockInstitution,
        email: 'different@test.com',
      };
      institutionRepository.findOne.mockResolvedValue(
        existingInstitutionWithSameFiscalId as any,
      );

      // Act & Assert
      await expect(service.create(createInstitutionDto)).rejects.toThrow(
        ConflictException,
      );
      expect(institutionRepository.save).not.toHaveBeenCalled();
    });

    it('should check for both email and fiscalId conflicts', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);
      institutionRepository.create.mockReturnValue(mockInstitution as any);
      institutionRepository.save.mockResolvedValue(mockInstitution as any);

      // Act
      await service.create(createInstitutionDto);

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: [
          { email: createInstitutionDto.email },
          { fiscalId: createInstitutionDto.fiscalId },
        ],
      });
    });

    it('should apply TypeScript type casting workaround on save', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);
      institutionRepository.create.mockReturnValue(mockInstitution as any);
      institutionRepository.save.mockResolvedValue([mockInstitution] as any); // Returns array instead of object

      // Act
      const result = await service.create(createInstitutionDto);

      // Assert
      // Despite save returning an array, the type casting should handle it
      expect(result).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('should return an array of institutions', async () => {
      // Arrange
      const mockInstitutions = [
        mockInstitution,
        {
          ...mockInstitution,
          id: 'institution-2',
          email: 'hospital2@test.com',
        },
      ];
      institutionRepository.find.mockResolvedValue(mockInstitutions as any);

      // Act
      const result = await service.findAll();

      // Assert
      expect(institutionRepository.find).toHaveBeenCalled();
      expect(result).toEqual(mockInstitutions);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no institutions exist', async () => {
      // Arrange
      institutionRepository.find.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return an institution with contacts when found', async () => {
      // Arrange
      const institutionWithContacts = {
        ...mockInstitution,
        contacts: [{ id: 'contact-1', name: 'Dr. Smith' }],
      };
      institutionRepository.findOne.mockResolvedValue(
        institutionWithContacts as any,
      );

      // Act
      const result = await service.findOne('institution-uuid-123');

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'institution-uuid-123' },
        relations: ['contacts'],
      });
      expect(result).toEqual(institutionWithContacts);
      expect(result.contacts).toHaveLength(1);
    });

    it('should throw NotFoundException when institution not found', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        'Institution with ID non-existent-id not found',
      );
    });

    it('should load contacts relation', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);

      // Act
      await service.findOne('institution-uuid-123');

      // Assert
      const callArgs = institutionRepository.findOne.mock.calls[0][0];
      expect(callArgs.relations).toContain('contacts');
    });
  });

  describe('update', () => {
    const updateInstitutionDto: UpdateInstitutionDto = {
      name: 'Updated Hospital Name',
      phone: '+351999888777',
    };

    it('should update an institution successfully', async () => {
      // Arrange
      const existingInstitution = { ...mockInstitution };
      institutionRepository.findOne.mockResolvedValue(
        existingInstitution as any,
      );
      institutionRepository.merge.mockImplementation((entity, dto) => {
        Object.assign(entity, dto);
        return entity;
      });
      institutionRepository.save.mockResolvedValue({
        ...existingInstitution,
        ...updateInstitutionDto,
      } as any);

      // Act
      const result = await service.update(
        'institution-uuid-123',
        updateInstitutionDto,
      );

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalled();
      expect(institutionRepository.merge).toHaveBeenCalledWith(
        existingInstitution,
        updateInstitutionDto,
      );
      expect(institutionRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when institution not found', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.update('non-existent-id', updateInstitutionDto),
      ).rejects.toThrow(NotFoundException);
      expect(institutionRepository.merge).not.toHaveBeenCalled();
      expect(institutionRepository.save).not.toHaveBeenCalled();
    });

    it('should merge update data with existing institution', async () => {
      // Arrange
      const existingInstitution = { ...mockInstitution };
      institutionRepository.findOne.mockResolvedValue(
        existingInstitution as any,
      );
      institutionRepository.merge.mockImplementation((entity, dto) => {
        Object.assign(entity, dto);
        return entity;
      });
      institutionRepository.save.mockResolvedValue(existingInstitution as any);

      // Act
      await service.update('institution-uuid-123', updateInstitutionDto);

      // Assert
      expect(institutionRepository.merge).toHaveBeenCalledWith(
        existingInstitution,
        updateInstitutionDto,
      );
    });

    it('should apply TypeScript type casting workaround on save', async () => {
      // Arrange
      const existingInstitution = { ...mockInstitution };
      institutionRepository.findOne.mockResolvedValue(
        existingInstitution as any,
      );
      institutionRepository.merge.mockImplementation((entity, dto) => {
        Object.assign(entity, dto);
        return entity;
      });
      institutionRepository.save.mockResolvedValue([
        existingInstitution,
      ] as any); // Returns array

      // Act
      const result = await service.update(
        'institution-uuid-123',
        updateInstitutionDto,
      );

      // Assert
      expect(result).toBeDefined();
    });
  });

  describe('remove', () => {
    it('should remove an institution successfully', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      institutionRepository.remove.mockResolvedValue(mockInstitution as any);

      // Act
      await service.remove('institution-uuid-123');

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalled();
      expect(institutionRepository.remove).toHaveBeenCalledWith(
        mockInstitution,
      );
    });

    it('should throw NotFoundException when institution not found', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.remove('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
      expect(institutionRepository.remove).not.toHaveBeenCalled();
    });

    it('should call findOne before removing', async () => {
      // Arrange
      institutionRepository.findOne.mockResolvedValue(mockInstitution as any);
      institutionRepository.remove.mockResolvedValue(mockInstitution as any);

      // Act
      await service.remove('institution-uuid-123');

      // Assert
      expect(institutionRepository.findOne).toHaveBeenCalled();
      expect(institutionRepository.remove).toHaveBeenCalled();
    });
  });
});
