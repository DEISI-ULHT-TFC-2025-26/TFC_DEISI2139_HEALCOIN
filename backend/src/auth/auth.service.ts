import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DonorsService } from '../donors/donors.service';
import { AdminsService } from '../admins/admins.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly donorsService: DonorsService,
    private readonly adminsService: AdminsService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    // 1. Try to find the user in the Donors table
    let user: any = await this.donorsService.findByEmail(email);

    // 2. If not found, try to find in the Admins table
    if (!user) {
      user = await this.adminsService.findByEmail(email);
    }

    // 3. If user found (in either table) and password matches
    if (user && (await bcrypt.compare(pass, user.password))) {
      const { password, ...result } = user;
      return result;
    }

    return null;
  }

  async login(user: any) {
    // The payload structure is identical for both Roles
    const payload = {
        email: user.email,
        sub: user.id,
        role: user.role // This is crucial for the RolesGuard
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
