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
});
