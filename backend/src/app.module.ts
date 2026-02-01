import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { DonorsModule } from './donors/donors.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Global configuration setup to load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Core database configuration and entity loading
    DatabaseModule,

    DonorsModule,

    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
