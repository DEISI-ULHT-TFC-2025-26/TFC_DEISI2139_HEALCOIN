import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { ethers } from 'ethers';
import { WalletOwnerType } from './wallet-owner.enum';
import * as crypto from 'crypto';

@Injectable()
export class WalletsService {
    constructor(
        @InjectRepository(Wallet)
        private walletRepository: Repository<Wallet>,
        private configService: ConfigService,
    ) {}

    async createWallet(type: WalletOwnerType): Promise<Wallet> {
        // Validate user type
        if (!Object.values(WalletOwnerType).includes(type)) {
            throw new BadRequestException(
                `Invalid owner type: ${type}. Allowed values: ${Object.values(WalletOwnerType).join(', ')}`
            );
        }

        // 1. Generate random wallet using ethers.js
        const randomWallet = ethers.Wallet.createRandom();

        // 2. Encrypt the private key securely
        const { encrypted, iv } = this.encryptData(randomWallet.privateKey);

        // 3. Prepare the entity
        const wallet = new Wallet();
        wallet.address = randomWallet.address;
        wallet.encryptedPrivateKey = encrypted; // Saved encrypted
        wallet.iv = iv; // Save the Initialization Vector
        wallet.ownerType = type;
        wallet.status = 'ACTIVE';

        // 4. Persist to database
        try {
            return await this.walletRepository.save(wallet);
        } catch (error) {
            throw new InternalServerErrorException('Failed to create wallet');
        }
    }

    async removeWallet(id: string): Promise<void> {
        const wallet = await this.walletRepository.findOneBy({ id });
        if (wallet) {
            await this.walletRepository.remove(wallet);
        }
    }

    /**
     * Encrypts a string using AES-256-CBC algorithm.
     * Returns the encrypted hex string and the IV used.
     */
    private encryptData(text: string): { encrypted: string; iv: string } {
        const secret = this.configService.get<string>('ENCRYPTION_KEY');
        if (!secret) {
            throw new InternalServerErrorException('Server misconfiguration: Missing ENCRYPTION_KEY');
        }

        // Create a 32-byte key from the secret using scrypt (deterministic)
        const key = crypto.scryptSync(secret, 'salt', 32);

        // Generate a random 16-byte Initialization Vector (IV)
        const iv = crypto.randomBytes(16);

        // Create cipher instance
        const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

        // Encrypt the text
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        return {
            encrypted,
            iv: iv.toString('hex'),
        };
    }
}
