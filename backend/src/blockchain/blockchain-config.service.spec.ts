import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { BlockchainConfigService } from './blockchain-config.service';

describe('BlockchainConfigService', () => {
  it('throws when required env vars are missing on init', () => {
    const cfg: any = { get: jest.fn().mockReturnValue(undefined) };
    const svc = new BlockchainConfigService(cfg as ConfigService);

    expect(() => svc.onModuleInit()).toThrow('BLOCKCHAIN_RPC_URL is missing in env');
  });

  it('initializes provider and wallet with valid env values', () => {
    const cfg: any = {
      get: jest
        .fn()
        .mockImplementation((k: string) =>
          k === 'BLOCKCHAIN_RPC_URL'
            ? 'http://localhost:8545'
            : k === 'ADMIN_PRIVATE_KEY'
            ? '0x0123456789012345678901234567890123456789012345678901234567890123'
            : undefined,
        ),
    };

    const svc = new BlockchainConfigService(cfg as ConfigService);
    svc.onModuleInit();

    const provider = svc.getProvider();
    const wallet = svc.getAdminWallet();

    expect(provider).toBeInstanceOf(ethers.JsonRpcProvider);
    expect(wallet).toBeInstanceOf(ethers.Wallet);
  });

  it('getRequiredConfig returns value or throws', () => {
    const cfg: any = { get: jest.fn().mockImplementation((k: string) => (k === 'X' ? 'v' : undefined)) };
    const svc = new BlockchainConfigService(cfg as ConfigService);

    expect(svc.getRequiredConfig('X')).toBe('v');
    expect(() => svc.getRequiredConfig('Y')).toThrow('Y is missing in env');
  });

  it('getStringConfig returns trimmed value or fallback', () => {
    const cfg: any = { get: jest.fn().mockImplementation((k: string) => (k === 'A' ? '  hello  ' : '')) };
    const svc = new BlockchainConfigService(cfg as ConfigService);

    expect(svc.getStringConfig('A', 'fb')).toBe('hello');
    expect(svc.getStringConfig('B', 'fb')).toBe('fb');
  });

  it('getNumberConfig parses numbers and falls back otherwise', () => {
    const cfg: any = { get: jest.fn().mockImplementation((k: string) => (k === 'N' ? '42' : k === 'E' ? 'x' : undefined)) };
    const svc = new BlockchainConfigService(cfg as ConfigService);

    expect(svc.getNumberConfig('N', 7)).toBe(42);
    expect(svc.getNumberConfig('E', 7)).toBe(7);
    expect(svc.getNumberConfig('M', 7)).toBe(7);
  });

  it('getBooleanConfig handles truthy and falsy strings', () => {
    const cfg: any = { get: jest.fn().mockImplementation((k: string) => {
      switch (k) {
        case 'T': return 'true';
        case 'O': return '0';
        case 'Y': return 'yes';
        case 'F': return 'false';
        case 'Z': return 'no';
        default: return undefined;
      }
    }) };

    const svc = new BlockchainConfigService(cfg as ConfigService);

    expect(svc.getBooleanConfig('T', false)).toBe(true);
    expect(svc.getBooleanConfig('Y', false)).toBe(true);
    expect(svc.getBooleanConfig('O', true)).toBe(false);
    expect(svc.getBooleanConfig('F', true)).toBe(false);
    expect(svc.getBooleanConfig('X', true)).toBe(true);
  });
});
