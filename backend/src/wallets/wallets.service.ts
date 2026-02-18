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
     * Retrieves a Wallet entity by its blockchain address.
     * Useful for transaction signing operations.
     */
    async findByAddress(address: string): Promise<Wallet | null> {
        return this.walletRepository.findOne({ where: { address } });
    }

    /**
     * Decrypts an encrypted private key and returns a ready-to-use ethers.Wallet instance.
     * SECURITY: Only call this method when you absolutely need to sign a transaction.
     * Never expose the decrypted private key to the client or logs.
     *
     * @param walletId - The UUID of the wallet to decrypt
     * @param provider - Optional ethers provider to connect the wallet to
     * @returns An ethers.Wallet instance ready to sign transactions
     */
    async getDecryptedWallet(walletId: string, provider?: ethers.Provider): Promise<ethers.Wallet> {
        const wallet = await this.walletRepository.findOneBy({ id: walletId });

        if (!wallet) {
            throw new InternalServerErrorException('Wallet not found');
        }

        if (wallet.status !== 'ACTIVE') {
            throw new BadRequestException('Wallet is not active');
        }

        // Decrypt the private key
        const privateKey = this.decryptData(wallet.encryptedPrivateKey, wallet.iv);

        // Create ethers.Wallet instance
        const ethersWallet = new ethers.Wallet(privateKey);

        // Optionally connect to a provider for sending transactions
        return provider ? ethersWallet.connect(provider) : ethersWallet;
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

    /**
     * Decrypts an AES-256-CBC encrypted string using the stored IV.
     * Returns the original plaintext.
     *
     * @param encrypted - The hex-encoded encrypted string
     * @param ivHex - The hex-encoded Initialization Vector
     * @returns The decrypted plaintext
     */
    private decryptData(encrypted: string, ivHex: string): string {
        const secret = this.configService.get<string>('ENCRYPTION_KEY');
        if (!secret) {
            throw new InternalServerErrorException('Server misconfiguration: Missing ENCRYPTION_KEY');
        }

        // Create the same 32-byte key (must match encryption)
        const key = crypto.scryptSync(secret, 'salt', 32);

        // Convert IV from hex to Buffer
        const iv = Buffer.from(ivHex, 'hex');

        // Create decipher instance
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

        // Decrypt the text
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    }
}
