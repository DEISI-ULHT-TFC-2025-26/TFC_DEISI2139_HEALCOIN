import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  it('throws if JWT_SECRET not defined', () => {
    const mockConfigService: any = { get: jest.fn().mockReturnValue(undefined) };

    expect(() => new JwtStrategy(mockConfigService)).toThrow(
      'JWT_SECRET not defined in .env',
    );
  });

  it('validate() maps payload to user object', async () => {
    const mockConfigService: any = { get: jest.fn().mockReturnValue('sekret') };
    const strat = new JwtStrategy(mockConfigService);

    const payload = {
      sub: 'u1',
      email: 'x@y.com',
      role: 'DONOR',
      accountId: 'acc1',
    } as any;

    const result = await strat.validate(payload);

    expect(result).toEqual({
      userId: 'u1',
      email: 'x@y.com',
      role: 'DONOR',
      accountId: 'acc1',
    });
  });
});
