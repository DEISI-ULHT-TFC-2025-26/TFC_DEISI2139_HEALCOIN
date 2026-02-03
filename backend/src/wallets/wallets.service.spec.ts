import { Test, TestingModule } from '@nestjs/testing';
import { WalletsService } from './wallets.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Wallet } from './entities/wallet.entity';
import { WalletOwnerType } from './wallet-owner.enum';
import { ethers } from 'ethers';
import { BadRequestException } from '@nestjs/common';

describe('WalletsService', () => {
    let service: WalletsService;
    let repository: any;

    // 1. Define the Mock Repository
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

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WalletsService,
                {
                    provide: getRepositoryToken(Wallet),
                    useValue: mockWalletRepository,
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
    it('should generate and save a wallet when valid type is provided', async () => {
        const mockEthersWallet = {
            address: '0x1234567890abcdef',
            privateKey: '0xprivatekeyabcdef',
        };

        const ethersSpy = jest
            .spyOn(ethers.Wallet, 'createRandom')
            .mockReturnValue(mockEthersWallet as any);

        const result = await service.createWallet(WalletOwnerType.DONOR);

        expect(ethersSpy).toHaveBeenCalled();

        expect(repository.save).toHaveBeenCalledWith(
            expect.objectContaining({
                address: mockEthersWallet.address,
                encryptedPrivateKey: mockEthersWallet.privateKey,
                ownerType: WalletOwnerType.DONOR,
                status: 'ACTIVE',
            }),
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