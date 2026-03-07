import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DonorsService } from '../donors/donors.service';
import { AdminsService } from '../admins/admins.service';
import { Role } from './roles.enum';

@Injectable()
export class AuthService {
  constructor(
    private readonly donorsService: DonorsService,
    private readonly adminsService: AdminsService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    // 1. Try to find in Donors
    let user: any = await this.donorsService.findByEmail(email);
    // Set role to DONOR (matching enum's value) if found in donors
    let role = Role.DONOR;

    // 2. If not found, try Admins and set role to ADMIN if found
    if (!user) {
      user = await this.adminsService.findByEmail(email);
      if (user) role = Role.ADMIN;
    }

    // 3. Validate password
    if (user && (await bcrypt.compare(pass, user.password))) {
      const { password, ...result } = user;
      // Explicitly attach the role
      return { ...result, role };
    }

    return null;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
