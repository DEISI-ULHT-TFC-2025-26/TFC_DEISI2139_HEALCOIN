import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';

describe('AuthController', () => {
  const mockAuthService: any = {
    validateUser: jest.fn(),
    login: jest.fn(),
  };

  const controller = new AuthController(mockAuthService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('throws UnauthorizedException when credentials are invalid', async () => {
    mockAuthService.validateUser.mockResolvedValue(null);

    await expect(
      controller.login({ email: 'a@b.com', password: 'bad' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(mockAuthService.validateUser).toHaveBeenCalledWith(
      'a@b.com',
      'bad',
    );
  });

  it('delegates to authService.login when credentials are valid', async () => {
    const user = { id: '1', email: 'a@b.com' };
    const token = { access_token: 'tok' };
    mockAuthService.validateUser.mockResolvedValue(user);
    mockAuthService.login.mockReturnValue(token);

    await expect(
      controller.login({ email: 'a@b.com', password: 'good' }),
    ).resolves.toEqual(token);
    expect(mockAuthService.validateUser).toHaveBeenCalledWith(
      'a@b.com',
      'good',
    );
    expect(mockAuthService.login).toHaveBeenCalledWith(user);
  });
});
