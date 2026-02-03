import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { ethers } from 'ethers';
import { WalletOwnerType } from './wallet-owner.enum';

@Injectable()
export class WalletsService {
    constructor(
        @InjectRepository(Wallet)
        private walletRepository: Repository<Wallet>,
    ) {}

    /**
     * Generates a new Ethereum wallet and persists it to the database.
     * @param type - The type of user who owns this wallet (DONOR, INSTITUTION, etc.)
     */
    async createWallet(type: WalletOwnerType): Promise<Wallet> {

        // --- VALIDATION ---
        // Ensure the provided type exists in our Enum configuration
        if (!Object.values(WalletOwnerType).includes(type)) {
            throw new BadRequestException(
                `Invalid owner type: ${type}. Allowed values: ${Object.values(WalletOwnerType).join(', ')}`
            );
        }

        // 1. Generate a random wallet using ethers.js (off-chain/in-memory)
        const randomWallet = ethers.Wallet.createRandom();

        // 2. Instantiate the Wallet class manually
        // Note: We use 'new Wallet()' instead of 'create({...})' to avoid TypeScript/TypeORM
        // issues with DeepPartial types and strict property initialization.
        const wallet = new Wallet();

        wallet.address = randomWallet.address;

        // MVP NOTE: We are storing the private key in plain text for now.
        // In a production environment, this should be encrypted using AES-256 before saving.
        wallet.encryptedPrivateKey = randomWallet.privateKey;

        wallet.ownerType = type; // Validated type
        wallet.status = 'ACTIVE';

        // 3. Save to the database and return the entity
        return await this.walletRepository.save(wallet);
    }
}