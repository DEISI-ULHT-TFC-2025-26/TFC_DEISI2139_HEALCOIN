import { ConflictException } from '@nestjs/common';
import { AuthAccountsService } from './auth-accounts.service';
import { Role } from '../auth/roles.enum';

describe('AuthAccountsService', () => {
  const mockRepo: any = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const service = new AuthAccountsService(mockRepo as any);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('findByEmail with includePassword calls repository with select', async () => {
    const expected = { id: '1', email: 'a@b.com', passwordHash: 'h' };
    mockRepo.findOne.mockResolvedValue(expected);

    const res = await service.findByEmail('a@b.com', true);

    expect(res).toEqual(expected);
    expect(mockRepo.findOne).toHaveBeenCalledWith({
      where: { email: 'a@b.com' },
      select: [
        'id',
        'email',
        'passwordHash',
        'role',
        'profileId',
        'isActive',
      ],
    });
  });

  it('create throws ConflictException when email already exists', async () => {
    mockRepo.findOne.mockResolvedValue({ id: '1', email: 'a@b.com' });

    await expect(
      service.create({
        email: 'a@b.com',
        passwordHash: 'h',
        role: Role.DONOR,
        profileId: 'p1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(mockRepo.findOne).toHaveBeenCalledWith({ where: { email: 'a@b.com' } });
  });

  it('create persists new account when email is free', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    const created = { email: 'n@a.com', passwordHash: 'h', role: Role.DONOR, profileId: 'p2', isActive: true };
    const saved = { id: '2', ...created };
    mockRepo.create.mockReturnValue(created);
    mockRepo.save.mockResolvedValue(saved);

    const res = await service.create({
      email: 'n@a.com',
      passwordHash: 'h',
      role: Role.DONOR,
      profileId: 'p2',
    });

    expect(mockRepo.create).toHaveBeenCalledWith({
      email: 'n@a.com',
      passwordHash: 'h',
      role: Role.DONOR,
      profileId: 'p2',
      isActive: true,
    });
    expect(mockRepo.save).toHaveBeenCalledWith(created);
    expect(res).toEqual(saved);
  });
});
