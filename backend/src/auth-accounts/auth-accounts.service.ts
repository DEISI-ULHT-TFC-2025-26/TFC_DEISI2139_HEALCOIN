import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../auth/roles.enum';
import { AuthAccount } from './entities/auth-account.entity';

interface CreateAuthAccountInput {
  email: string;
  passwordHash: string;
  role: Role;
  profileId: string;
  isActive?: boolean;
}

@Injectable()
export class AuthAccountsService {
  constructor(
    @InjectRepository(AuthAccount)
    private readonly authAccountRepository: Repository<AuthAccount>,
  ) {}

  async findByEmail(
    email: string,
    includePassword = false,
  ): Promise<AuthAccount | null> {
    if (includePassword) {
      return this.authAccountRepository.findOne({
        where: { email },
        select: [
          'id',
          'email',
          'passwordHash',
          'role',
          'profileId',
          'isActive',
        ],
      });
    }

    return this.authAccountRepository.findOne({ where: { email } });
  }

  async create(input: CreateAuthAccountInput): Promise<AuthAccount> {
    const existingAccount = await this.findByEmail(input.email);

    if (existingAccount) {
      throw new ConflictException('Email already in use');
    }

    const account = this.authAccountRepository.create({
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      profileId: input.profileId,
      isActive: input.isActive ?? true,
    });

    return this.authAccountRepository.save(account);
  }
}
