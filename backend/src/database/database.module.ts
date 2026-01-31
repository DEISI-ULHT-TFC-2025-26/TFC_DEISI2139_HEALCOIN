import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Importação das Entidades
import { Donor } from '../donors/entities/donor.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { Contact } from '../contacts/entities/contact.entity';

@Module({
    imports: [
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get<string>('DB_HOST'),
                port: configService.get<number>('DB_PORT'),
                username: configService.get<string>('DB_USERNAME'),
                password: configService.get<string>('DB_PASSWORD'),
                database: configService.get<string>('DB_NAME'),

                // Carrega as entidades explicitamente para garantir que o TypeORM as encontra
                entities: [
                    Donor,
                    Wallet,
                    Institution,
                    Contact
                ],

                // ⚠️ synchronize: true é apenas para MVP/Dev.
                // Cria as tabelas automaticamente sem migrações.
                synchronize: true,

                // autoLoadEntities ajuda se você criar módulos de feature (ex: DonorsModule)
                autoLoadEntities: true,
            }),
        }),
    ],
    exports: [TypeOrmModule],
})
export class DatabaseModule {}