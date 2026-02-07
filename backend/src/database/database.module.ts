import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        // 'DB_HOST' is injected via docker-compose (set to 'postgres')
        host: configService.get<string>('DB_HOST'),
        // Read standard Postgres env vars directly
        port: configService.get<number>('POSTGRES_PORT'),
        username: configService.get<string>('POSTGRES_USER'),
        password: configService.get<string>('POSTGRES_PASSWORD'),
        database: configService.get<string>('POSTGRES_DB'),

        // Automatically load entities registered via TypeOrmModule.forFeature()
        autoLoadEntities: true,

        // DEV ONLY: Automatically syncs schema changes. Disable in production.
        synchronize: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
