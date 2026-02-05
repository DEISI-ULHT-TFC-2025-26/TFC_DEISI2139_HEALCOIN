import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { DonorsModule } from '../donors/donors.module';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    DonorsModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        const expiresIn = configService.get<string>('JWT_EXPIRATION');

        // Security Check: Fail fast if critical configuration is missing
        if (!secret) {
          throw new Error('Fatal: JWT_SECRET is not defined in application configuration.');
        }

        // Configuration Check: Ensure expiration policy is explicitly defined
        if (!expiresIn) {
          throw new Error('Fatal: JWT_EXPIRATION is not defined in application configuration.');
        }

        return {
          secret: secret,
          signOptions: {
            expiresIn: expiresIn as any
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
