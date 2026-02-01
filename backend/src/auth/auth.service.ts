import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DonorsService } from '../donors/donors.service';

@Injectable()
export class AuthService {
  constructor(
    private donorsService: DonorsService,
    private jwtService: JwtService,
  ) {}

  // 1. Validar se o user existe e a password bate certo
  async validateUser(email: string, pass: string): Promise<any> {
    // Procura o user pelo email (precisamos de adicionar um método findByEmail no DonorsService depois)
    const donor = await this.donorsService.findByEmail(email); // VAMOS CRIAR ISTO JÁ

    if (donor && (await bcrypt.compare(pass, donor.password))) {
      const { password, ...result } = donor;
      return result;
    }
    return null;
  }

  // 2. Gerar o Token JWT
  async login(user: any) {
    const payload = { email: user.email, sub: user.id, role: 'donor' };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
