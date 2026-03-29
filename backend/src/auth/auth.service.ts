import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly authAccountsService: AuthAccountsService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const account = await this.authAccountsService.findByEmail(email, true);

    if (
      account &&
      account.isActive &&
      (await bcrypt.compare(pass, account.passwordHash))
    ) {
      return {
        id: account.profileId,
        email: account.email,
        role: account.role,
        accountId: account.id,
      };
    }

    return null;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      // Keep sub as profile ID for backward compatibility in existing controllers.
      sub: user.id,
      role: user.role,
      accountId: user.accountId,
    };

    return {
      access_token: this.jwtService.sign(payload),
      role: user.role,
    };
  }
}
