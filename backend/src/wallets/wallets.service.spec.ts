import { Test, TestingModule } from '@nestjs/testing';
import { WalletsService } from './wallets.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Wallet } from './entities/wallet.entity';
import { WalletOwnerType } from './wallet-owner.enum';
import { ethers } from 'ethers';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

describe('WalletsService', () => {
    let service: WalletsService;
    let repository: any;

    // 1. Mock Repository
    const mockWalletRepository = {
        save: jest.fn().mockImplementation((wallet) => {
            return Promise.resolve({
                ...wallet,
                id: 'uuid-1234-5678',
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        }),
        findOneBy: jest.fn(),
        findOne: jest.fn(),
    };

    // 2. Mock ConfigService (REQUIRED for encryption key)
    const mockConfigService = {
        get: jest.fn((key: string) => {
            if (key === 'ENCRYPTION_KEY') return 'test_secret_key_must_be_long_enough';
            return null;
        }),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WalletsService,
                {
                    provide: getRepositoryToken(Wallet),
                    useValue: mockWalletRepository,
                },
                // Inject the mocked ConfigService
                {
                    provide: ConfigService,
                    useValue: mockConfigService,
                },
            ],
        }).compile();

        service = module.get<WalletsService>(WalletsService);
        repository = module.get(getRepositoryToken(Wallet));
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // --- TEST CASE: SUCCESSFUL CREATION ---
    it('should generate, encrypt and save a wallet when valid type is provided', async () => {
        const mockEthersWallet = {
            address: '0x1234567890abcdef',
            privateKey: '0xprivatekeyabcdef',
        };

        const ethersSpy = jest
            .spyOn(ethers.Wallet, 'createRandom')
            .mockReturnValue(mockEthersWallet as any);

        const result = await service.createWallet(WalletOwnerType.DONOR);

        expect(ethersSpy).toHaveBeenCalled();

        // Verify save is called with encrypted data, not plain text
        expect(repository.save).toHaveBeenCalledWith(
            expect.objectContaining({
                address: mockEthersWallet.address,
                ownerType: WalletOwnerType.DONOR,
                status: 'ACTIVE',
                // Expect a string (the encrypted result), but NOT the original private key
                encryptedPrivateKey: expect.any(String),
                // Expect an Initialization Vector (IV)
                iv: expect.any(String),
            }),
        );

        // Ensure strictly that plain private key is NOT saved
        expect(repository.save).not.toHaveBeenCalledWith(
            expect.objectContaining({
                encryptedPrivateKey: mockEthersWallet.privateKey,
            })
        );

        expect(result.address).toEqual(mockEthersWallet.address);
        expect(result.id).toEqual('uuid-1234-5678');
    });

    // --- TEST CASE: VALIDATION ERROR ---
    it('should throw BadRequestException if owner type is invalid', async () => {
        const invalidType = 'ALIEN_INVASION' as WalletOwnerType;

        await expect(service.createWallet(invalidType)).rejects.toThrow(
            BadRequestException,
        );

        expect(repository.save).not.toHaveBeenCalled();
    });

    // --- TEST CASE: DECRYPT WALLET ---
    describe('getDecryptedWallet', () => {
        it('should decrypt wallet and return valid ethers.Wallet instance', async () => {
            // 1. Create a real test wallet
            const originalWallet = ethers.Wallet.createRandom();

            // 2. Manually encrypt using same algorithm
            const crypto = require('crypto');
            const secret = 'test_secret_key_must_be_long_enough';
            const key = crypto.scryptSync(secret, 'salt', 32);
            const iv = crypto.randomBytes(16);
            const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
            let encrypted = cipher.update(originalWallet.privateKey, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            // 3. Mock DB wallet entity
            const dbWallet = {
                id: 'test-wallet-id',
                address: originalWallet.address,
                encryptedPrivateKey: encrypted,
                iv: iv.toString('hex'),
                status: 'ACTIVE',
                ownerType: WalletOwnerType.DONOR,
            };

            mockWalletRepository.findOneBy.mockResolvedValue(dbWallet);

            // 4. Decrypt using service
            const decryptedWallet = await service.getDecryptedWallet('test-wallet-id');

            // 5. Assertions
            expect(decryptedWallet).toBeInstanceOf(ethers.Wallet);
            expect(decryptedWallet.address).toBe(originalWallet.address);
            expect(decryptedWallet.privateKey).toBe(originalWallet.privateKey);
        });

        it('should throw error if wallet not found', async () => {
            mockWalletRepository.findOneBy.mockResolvedValue(null);

            await expect(service.getDecryptedWallet('non-existent')).rejects.toThrow(
                'Wallet not found',
            );
        });

        it('should throw error if wallet is not active', async () => {
            const inactiveWallet = {
                id: 'inactive-id',
                status: 'SUSPENDED',
                encryptedPrivateKey: 'encrypted',
                iv: 'some-iv',
            };

            mockWalletRepository.findOneBy.mockResolvedValue(inactiveWallet);

            await expect(service.getDecryptedWallet('inactive-id')).rejects.toThrow(
                'Wallet is not active',
            );
        });

        it('should connect wallet to provider when provided', async () => {
            const originalWallet = ethers.Wallet.createRandom();

            const crypto = require('crypto');
            const secret = 'test_secret_key_must_be_long_enough';
            const key = crypto.scryptSync(secret, 'salt', 32);
            const iv = crypto.randomBytes(16);
            const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
            let encrypted = cipher.update(originalWallet.privateKey, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            const dbWallet = {
                id: 'test-wallet-with-provider',
                address: originalWallet.address,
                encryptedPrivateKey: encrypted,
                iv: iv.toString('hex'),
                status: 'ACTIVE',
            };

            mockWalletRepository.findOneBy.mockResolvedValue(dbWallet);

            const mockProvider = new ethers.JsonRpcProvider('http://localhost:8545');
            const decryptedWallet = await service.getDecryptedWallet(
                'test-wallet-with-provider',
                mockProvider,
            );

            expect(decryptedWallet.provider).toBeDefined();
            expect(decryptedWallet.provider).toBe(mockProvider);
        });
    });

    // --- TEST CASE: FIND BY ADDRESS ---
    describe('findByAddress', () => {
        it('should find wallet by blockchain address', async () => {
            const testWallet = {
                id: 'found-wallet',
                address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb5',
                status: 'ACTIVE',
            };

            mockWalletRepository.findOne.mockResolvedValue(testWallet);

            const result = await service.findByAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb5');

            expect(result).toBe(testWallet);
            expect(mockWalletRepository.findOne).toHaveBeenCalledWith({
                where: { address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb5' },
            });
        });

        it('should return null if wallet not found', async () => {
            mockWalletRepository.findOne.mockResolvedValue(null);

            const result = await service.findByAddress('0xNonExistent');

            expect(result).toBeNull();
        });
    });
});
