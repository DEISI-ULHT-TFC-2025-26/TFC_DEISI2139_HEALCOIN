import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminsService } from './admins.service';
import { Admin } from './entities/admin.entity';
import { CreateAdminDto } from './dto/create-admin.dto';
import { Role } from '../auth/roles.enum';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

// Mock bcrypt module
jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue('salt'),
  hash: jest.fn().mockResolvedValue('hashedPassword'),
  compare: jest.fn().mockResolvedValue(true),
}));

describe('AdminsService', () => {
  let service: AdminsService;
  let adminRepository: jest.Mocked<Repository<Admin>>;

  const mockAdmin = {
    id: 'admin-uuid-123',
    email: 'admin@test.com',
    name: 'Admin User',
    password: '$2b$10$hashedPassword123',
    role: Role.ADMIN,
  };

  beforeEach(async () => {
    const mockAdminRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminsService,
        {
          provide: getRepositoryToken(Admin),
          useValue: mockAdminRepository,
        },
      ],
    }).compile();

    service = module.get<AdminsService>(AdminsService);
    adminRepository = module.get(getRepositoryToken(Admin));
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createAdminDto: CreateAdminDto = {
      email: 'newadmin@test.com',
      name: 'New Admin',
      password: 'SecurePassword123!',
    };

    it('should create a new admin successfully', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(null); // No existing admin
      adminRepository.create.mockReturnValue(mockAdmin as any);
      adminRepository.save.mockResolvedValue(mockAdmin as any);

      // Act
      const result = await service.create(createAdminDto);

      // Assert
      expect(adminRepository.findOne).toHaveBeenCalledWith({
        where: { email: createAdminDto.email },
      });
      expect(bcrypt.genSalt).toHaveBeenCalled();
      expect(bcrypt.hash).toHaveBeenCalledWith(createAdminDto.password, 'salt');
      expect(adminRepository.create).toHaveBeenCalledWith({
        email: createAdminDto.email,
        name: createAdminDto.name,
        password: 'hashedPassword',
        role: Role.ADMIN,
      });
      expect(adminRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should hash the password before saving', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(null);
      adminRepository.create.mockReturnValue(mockAdmin as any);
      adminRepository.save.mockResolvedValue(mockAdmin as any);

      // Act
      await service.create(createAdminDto);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith(createAdminDto.password, 'salt');
    });

    it('should assign ADMIN role by default', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(null);
      adminRepository.create.mockReturnValue(mockAdmin as any);
      adminRepository.save.mockResolvedValue(mockAdmin as any);

      // Act
      await service.create(createAdminDto);

      // Assert
      expect(adminRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ role: Role.ADMIN }),
      );
    });

    it('should remove password from returned admin object', async () => {
      // Arrange
      const adminWithPassword = { ...mockAdmin };
      adminRepository.findOne.mockResolvedValue(null);
      adminRepository.create.mockReturnValue(adminWithPassword as any);
      adminRepository.save.mockResolvedValue(adminWithPassword as any);

      // Act
      const result = await service.create(createAdminDto);

      // Assert
      expect(result.password).toBeUndefined();
    });

    it('should throw ConflictException when admin email already exists', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(mockAdmin as any);

      // Act & Assert
      await expect(service.create(createAdminDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createAdminDto)).rejects.toThrow(
        'Admin with this email already exists',
      );
      expect(adminRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return an array of admins', async () => {
      // Arrange
      const mockAdmins = [
        mockAdmin,
        { ...mockAdmin, id: 'admin-2', email: 'admin2@test.com' },
      ];
      adminRepository.find.mockResolvedValue(mockAdmins as any);

      // Act
      const result = await service.findAll();

      // Assert
      expect(adminRepository.find).toHaveBeenCalled();
      expect(result).toEqual(mockAdmins);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no admins exist', async () => {
      // Arrange
      adminRepository.find.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return an admin when found', async () => {
      // Arrange
      adminRepository.findOneBy.mockResolvedValue(mockAdmin as any);

      // Act
      const result = await service.findOne('admin-uuid-123');

      // Assert
      expect(adminRepository.findOneBy).toHaveBeenCalledWith({
        id: 'admin-uuid-123',
      });
      expect(result).toEqual(mockAdmin);
    });

    it('should throw NotFoundException when admin not found', async () => {
      // Arrange
      adminRepository.findOneBy.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        'Admin with ID non-existent-id not found',
      );
    });
  });

  describe('findByEmail', () => {
    it('should return admin with password when found', async () => {
      // Arrange
      const adminWithPassword = {
        id: 'admin-uuid-123',
        email: 'admin@test.com',
        name: 'Admin User',
        password: '$2b$10$hashedPassword123',
        role: Role.ADMIN,
      };
      adminRepository.findOne.mockResolvedValue(adminWithPassword as any);

      // Act
      const result = await service.findByEmail('admin@test.com');

      // Assert
      expect(adminRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'admin@test.com' },
        select: ['id', 'email', 'password', 'name', 'role'],
      });
      expect(result).not.toBeNull();
      expect(result).toHaveProperty('password');
    });

    it('should return null when admin not found', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(null);

      // Act
      const result = await service.findByEmail('nonexistent@test.com');

      // Assert
      expect(result).toBeNull();
    });

    it('should explicitly select password field', async () => {
      // Arrange
      adminRepository.findOne.mockResolvedValue(mockAdmin as any);

      // Act
      await service.findByEmail('admin@test.com');

      // Assert
      const callArgs = adminRepository.findOne.mock.calls[0][0];
      expect(callArgs.select).toContain('password');
    });
  });

  describe('createAdminSeed', () => {
    const seedData: Partial<Admin> = {
      email: 'seed@admin.com',
      name: 'Seed Admin',
      password: 'alreadyHashedPassword',
    };

    it('should create admin with provided data for seeding', async () => {
      // Arrange
      const createdAdmin = { ...seedData, id: 'seed-uuid', role: Role.ADMIN };
      adminRepository.create.mockReturnValue(createdAdmin as any);
      adminRepository.save.mockResolvedValue(createdAdmin as any);

      // Act
      const result = await service.createAdminSeed(seedData);

      // Assert
      expect(adminRepository.create).toHaveBeenCalledWith({
        ...seedData,
        role: Role.ADMIN,
      });
      expect(adminRepository.save).toHaveBeenCalled();
      expect(result).toEqual(createdAdmin);
    });

    it('should assign ADMIN role automatically', async () => {
      // Arrange
      const createdAdmin = { ...seedData, id: 'seed-uuid', role: Role.ADMIN };
      adminRepository.create.mockReturnValue(createdAdmin as any);
      adminRepository.save.mockResolvedValue(createdAdmin as any);

      // Act
      await service.createAdminSeed(seedData);

      // Assert
      expect(adminRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ role: Role.ADMIN }),
      );
    });

    it('should not hash password (expects pre-hashed password)', async () => {
      // Arrange
      const createdAdmin = { ...seedData, id: 'seed-uuid', role: Role.ADMIN };
      adminRepository.create.mockReturnValue(createdAdmin as any);
      adminRepository.save.mockResolvedValue(createdAdmin as any);

      // Reset mock call counts to isolate this test
      jest.clearAllMocks();

      // Act
      await service.createAdminSeed(seedData);

      // Assert
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(bcrypt.genSalt).not.toHaveBeenCalled();
    });

    it('should allow partial admin data', async () => {
      // Arrange
      const partialData = { email: 'partial@test.com' };
      const createdAdmin = {
        ...partialData,
        id: 'partial-uuid',
        role: Role.ADMIN,
      };
      adminRepository.create.mockReturnValue(createdAdmin as any);
      adminRepository.save.mockResolvedValue(createdAdmin as any);

      // Act
      const result = await service.createAdminSeed(partialData);

      // Assert
      expect(adminRepository.create).toHaveBeenCalledWith({
        ...partialData,
        role: Role.ADMIN,
      });
      expect(result).toBeDefined();
    });
  });
});
