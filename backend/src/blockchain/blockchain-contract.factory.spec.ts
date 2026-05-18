import { BlockchainContractFactory } from './blockchain-contract.factory';

describe('BlockchainContractFactory', () => {
  const mockProvider = { jsonRpcUrl: 'http://localhost' };
  const mockWallet = { address: '0xadmin' };

  const mockConfigService: any = {
    getProvider: jest.fn().mockReturnValue(mockProvider),
    getAdminWallet: jest.fn().mockReturnValue(mockWallet),
    getRequiredConfig: jest.fn(),
  };

  const factory = new BlockchainContractFactory(mockConfigService as any);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('getProvider returns provider from config service', () => {
    mockConfigService.getProvider.mockReturnValue(mockProvider);
    const res = factory.getProvider();

    expect(res).toBe(mockProvider);
  });

  it('getAdminWallet returns wallet from config service', () => {
    mockConfigService.getAdminWallet.mockReturnValue(mockWallet);
    const res = factory.getAdminWallet();

    expect(res).toBe(mockWallet);
  });

  it('getHealTokenAddress returns config value', () => {
    mockConfigService.getRequiredConfig.mockReturnValue(
      '0xhealtoken',
    );

    const res = factory.getHealTokenAddress();

    expect(mockConfigService.getRequiredConfig).toHaveBeenCalledWith(
      'HEAL_TOKEN_ADDRESS',
    );
    expect(res).toBe('0xhealtoken');
  });

  it('getFactoryWriteContract throws when FACTORY_CONTRACT_ADDRESS missing', () => {
    mockConfigService.getRequiredConfig.mockImplementation((key: string) => {
      if (key === 'FACTORY_CONTRACT_ADDRESS') throw new Error('missing');
      return '0xtoken';
    });

    expect(() => factory.getFactoryWriteContract()).toThrow();
  });

  it('getHealTokenReadContract throws on missing config', () => {
    mockConfigService.getRequiredConfig.mockImplementation(() => {
      throw new Error('missing');
    });

    expect(() => factory.getHealTokenReadContract()).toThrow();
  });

  it('getHealTokenWriteContract throws on missing config', () => {
    mockConfigService.getRequiredConfig.mockImplementation(() => {
      throw new Error('missing');
    });

    const mockSigner: any = { address: '0xuser' };
    expect(() => factory.getHealTokenWriteContract(mockSigner)).toThrow();
  });

  it('getProjectWriteContract throws on invalid address', () => {
    const mockSigner: any = { address: '0xuser' };

    expect(() =>
      factory.getProjectWriteContract('invalid', mockSigner),
    ).toThrow('Invalid campaign contract address');
  });

  it('getProjectWriteContract returns contract with valid address', () => {
    const mockSigner: any = { address: '0xuser' };
    const validAddress = '0x' + 'a'.repeat(40);

    const res = factory.getProjectWriteContract(validAddress, mockSigner);

    expect(res).toBeDefined();
  });
});
