import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { Role } from './roles.enum';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn().mockResolvedValue(true),
}));

describe('AuthService', () => {
  let service: AuthService;
  let authAccountsService: jest.Mocked<AuthAccountsService>;
  let jwtService: jest.Mocked<JwtService>;

  const activeDonorAccount = {
    id: 'account-uuid-001',
    email: 'donor@test.com',
    passwordHash: '$2b$10$hashedPassword123',
    role: Role.DONOR,
    profileId: 'donor-uuid-123',
    isActive: true,
  };

  const inactiveAdminAccount = {
    id: 'account-uuid-002',
    email: 'admin@test.com',
    passwordHash: '$2b$10$hashedPasswordAdmin',
    role: Role.ADMIN,
    profileId: 'admin-uuid-456',
    isActive: false,
  };

  beforeEach(async () => {
    const mockAuthAccountsService = {
      findByEmail: jest.fn(),
    };

    const mockJwtService = {
      sign: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AuthAccountsService,
          useValue: mockAuthAccountsService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    authAccountsService = module.get(AuthAccountsService);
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
    it('should validate and return profile identity for active account', async () => {
      authAccountsService.findByEmail.mockResolvedValue(activeDonorAccount as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(true));

      const result = await service.validateUser(
        activeDonorAccount.email,
        'correctPassword',
      );

      expect(authAccountsService.findByEmail).toHaveBeenCalledWith(
        activeDonorAccount.email,
        true,
      );
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'correctPassword',
        activeDonorAccount.passwordHash,
      );
      expect(result).toEqual({
        id: activeDonorAccount.profileId,
        email: activeDonorAccount.email,
        role: activeDonorAccount.role,
        accountId: activeDonorAccount.id,
      });
    });

    it('should return null when account does not exist', async () => {
      authAccountsService.findByEmail.mockResolvedValue(null);

      const result = await service.validateUser('missing@test.com', 'anyPassword');

      expect(result).toBeNull();
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should return null when account is inactive', async () => {
      authAccountsService.findByEmail.mockResolvedValue(inactiveAdminAccount as any);

      const result = await service.validateUser(
        inactiveAdminAccount.email,
        'correctPassword',
      );

      expect(result).toBeNull();
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should return null when password is incorrect', async () => {
      authAccountsService.findByEmail.mockResolvedValue(activeDonorAccount as any);
      jest
        .spyOn(bcrypt, 'compare')
        .mockImplementation(() => Promise.resolve(false));

      const result = await service.validateUser(
        activeDonorAccount.email,
        'wrongPassword',
      );

      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('should include profile id as sub and accountId in JWT payload', async () => {
      const mockToken = 'jwt.token.string';
      jwtService.sign.mockReturnValue(mockToken);

      const validatedUser = {
        id: 'donor-profile-id',
        email: 'donor@test.com',
        role: Role.DONOR,
        accountId: 'account-id-123',
      };

      const result = await service.login(validatedUser);

      expect(jwtService.sign).toHaveBeenCalledWith({
        email: validatedUser.email,
        sub: validatedUser.id,
        role: validatedUser.role,
        accountId: validatedUser.accountId,
      });
      expect(result).toEqual({ access_token: mockToken, role: validatedUser.role });
    });
  });
});
