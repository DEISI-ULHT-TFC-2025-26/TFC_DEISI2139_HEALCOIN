import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { DonorsService } from '../donors/donors.service';
import { AdminsService } from '../admins/admins.service';
import { Role } from './roles.enum';
import * as bcrypt from 'bcrypt';

// Mock bcrypt module
jest.mock('bcrypt', () => ({
  compare: jest.fn().mockResolvedValue(true),
}));

describe('AuthService', () => {
  let service: AuthService;
  let donorsService: jest.Mocked<DonorsService>;
  let adminsService: jest.Mocked<AdminsService>;
  let jwtService: jest.Mocked<JwtService>;

  const mockDonor = {
    id: 'donor-uuid-123',
    email: 'donor@test.com',
    password: '$2b$10$hashedPassword123',
    firstName: 'John',
    lastName: 'Doe',
    role: Role.DONOR,
  };

  const mockAdmin = {
    id: 'admin-uuid-456',
    email: 'admin@test.com',
    password: '$2b$10$hashedPasswordAdmin',
    name: 'Admin User',
    role: Role.ADMIN,
  };

  beforeEach(async () => {
    const mockDonorsService = {
      findByEmail: jest.fn(),
    };

    const mockAdminsService = {
      findByEmail: jest.fn(),
    };

    const mockJwtService = {
      sign: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: DonorsService,
          useValue: mockDonorsService,
        },
        {
          provide: AdminsService,
          useValue: mockAdminsService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    donorsService = module.get(DonorsService);
    adminsService = module.get(AdminsService);
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should validate and return donor with role when credentials are correct', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(mockDonor as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(true));

      // Act
      const result = await service.validateUser(
        'donor@test.com',
        'correctPassword',
      );

      // Assert
      expect(donorsService.findByEmail).toHaveBeenCalledWith('donor@test.com');
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'correctPassword',
        mockDonor.password,
      );
      expect(result).toBeDefined();
      expect(result.id).toBe(mockDonor.id);
      expect(result.email).toBe(mockDonor.email);
      expect(result.role).toBe(Role.DONOR);
      expect(result.password).toBeUndefined(); // Password should be excluded
    });

    it('should validate and return admin with role when credentials are correct', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(null); // Not found in donors
      adminsService.findByEmail.mockResolvedValue(mockAdmin as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(true));

      // Act
      const result = await service.validateUser(
        'admin@test.com',
        'correctPassword',
      );

      // Assert
      expect(donorsService.findByEmail).toHaveBeenCalledWith('admin@test.com');
      expect(adminsService.findByEmail).toHaveBeenCalledWith('admin@test.com');
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'correctPassword',
        mockAdmin.password,
      );
      expect(result).toBeDefined();
      expect(result.id).toBe(mockAdmin.id);
      expect(result.email).toBe(mockAdmin.email);
      expect(result.role).toBe(Role.ADMIN);
      expect(result.password).toBeUndefined();
    });

    it('should return null when user not found in donors or admins', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue(null);

      // Act
      const result = await service.validateUser(
        'nonexistent@test.com',
        'anyPassword',
      );

      // Assert
      expect(result).toBeNull();
      expect(donorsService.findByEmail).toHaveBeenCalled();
      expect(adminsService.findByEmail).toHaveBeenCalled();
    });

    it('should return null when password is incorrect for donor', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(mockDonor as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(false));

      // Act
      const result = await service.validateUser(
        'donor@test.com',
        'wrongPassword',
      );

      // Assert
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'wrongPassword',
        mockDonor.password,
      );
      expect(result).toBeNull();
    });

    it('should return null when password is incorrect for admin', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue(mockAdmin as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(false));

      // Act
      const result = await service.validateUser(
        'admin@test.com',
        'wrongPassword',
      );

      // Assert
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'wrongPassword',
        mockAdmin.password,
      );
      expect(result).toBeNull();
    });

    it('should check donors table first, then admins', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(null);
      adminsService.findByEmail.mockResolvedValue(mockAdmin as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(true));

      // Act
      await service.validateUser('admin@test.com', 'password');

      // Assert
      expect(donorsService.findByEmail).toHaveBeenCalled();
      expect(adminsService.findByEmail).toHaveBeenCalled();
    });

    it('should not check admins if user found in donors', async () => {
      // Arrange
      donorsService.findByEmail.mockResolvedValue(mockDonor as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(true));

      // Act
      await service.validateUser('donor@test.com', 'password');

      // Assert
      expect(adminsService.findByEmail).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const validatedDonor = {
      id: mockDonor.id,
      email: mockDonor.email,
      firstName: mockDonor.firstName,
      lastName: mockDonor.lastName,
      role: Role.DONOR,
    };

    const validatedAdmin = {
      id: mockAdmin.id,
      email: mockAdmin.email,
      name: mockAdmin.name,
      role: Role.ADMIN,
    };

    it('should return access_token for valid donor', async () => {
      // Arrange
      const mockToken = 'jwt.token.string';
      jwtService.sign.mockReturnValue(mockToken);

      // Act
      const result = await service.login(validatedDonor);

      // Assert
      expect(jwtService.sign).toHaveBeenCalledWith({
        email: validatedDonor.email,
        sub: validatedDonor.id,
        role: validatedDonor.role,
      });
      expect(result).toEqual({ access_token: mockToken });
    });

    it('should return access_token for valid admin', async () => {
      // Arrange
      const mockToken = 'admin.jwt.token.string';
      jwtService.sign.mockReturnValue(mockToken);

      // Act
      const result = await service.login(validatedAdmin);

      // Assert
      expect(jwtService.sign).toHaveBeenCalledWith({
        email: validatedAdmin.email,
        sub: validatedAdmin.id,
        role: validatedAdmin.role,
      });
      expect(result).toEqual({ access_token: mockToken });
    });

    it('should include user id as "sub" in JWT payload', async () => {
      // Arrange
      jwtService.sign.mockReturnValue('token');

      // Act
      await service.login(validatedDonor);

      // Assert
      const payload = jwtService.sign.mock.calls[0][0] as any;
      expect(payload.sub).toBe(validatedDonor.id);
    });

    it('should include user role in JWT payload', async () => {
      // Arrange
      jwtService.sign.mockReturnValue('token');

      // Act
      await service.login(validatedDonor);

      // Assert
      const payload = jwtService.sign.mock.calls[0][0] as any;
      expect(payload.role).toBe(Role.DONOR);
    });

    it('should include user email in JWT payload', async () => {
      // Arrange
      jwtService.sign.mockReturnValue('token');

      // Act
      await service.login(validatedAdmin);

      // Assert
      const payload = jwtService.sign.mock.calls[0][0] as any;
      expect(payload.email).toBe(validatedAdmin.email);
    });
  });
});
