import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { DonorsModule } from '../donors/donors.module';
import { AdminsModule } from '../admins/admins.module';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    DonorsModule,
    AdminsModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          // Explicitly casting to 'any' to resolve strict type mismatch with 'expiresIn'
          expiresIn: configService.get<string>('JWT_EXPIRATION') || '24h',
        } as any,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
