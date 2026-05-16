import { DataSource, QueryRunner } from 'typeorm';
import { LockService } from './lock.service';

describe('LockService', () => {
  let mockQueryRunner: Partial<QueryRunner> & { released?: boolean };
  let mockDataSource: Partial<DataSource>;
  let service: LockService;

  beforeEach(() => {
    mockQueryRunner = {
      connect: jest.fn().mockResolvedValue(undefined),
      query: jest.fn(),
      release: jest.fn().mockImplementation(function () { (this as any).isReleased = true; }),
      isReleased: false,
    } as any;

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    service = new LockService(mockDataSource as DataSource);
  });

  it('returns queryRunner when pg_try_advisory_lock returns truthy', async () => {
    (mockQueryRunner.query as jest.Mock).mockResolvedValue([{ locked: true }]);

    const res = await service.tryAcquireLock('key1');

    expect(res).toBe(mockQueryRunner);
    expect(mockDataSource.createQueryRunner).toHaveBeenCalled();
    expect(mockQueryRunner.connect).toHaveBeenCalled();
  });

  it('returns null and releases when lock not acquired', async () => {
    (mockQueryRunner.query as jest.Mock).mockResolvedValue([{ locked: false }]);

    const res = await service.tryAcquireLock('key2');

    expect(res).toBeNull();
    expect(mockQueryRunner.release).toHaveBeenCalled();
  });

  it('releaseLock calls advisory unlock and releases', async () => {
    (mockQueryRunner.query as jest.Mock).mockResolvedValue(undefined);

    await service.releaseLock(mockQueryRunner as QueryRunner, 'k');

    expect(mockQueryRunner.query).toHaveBeenCalledWith('SELECT pg_advisory_unlock($1::bigint)', expect.any(Array));
    expect(mockQueryRunner.release).toHaveBeenCalled();
  });

  it('releaseLock does nothing when connection not provided', async () => {
    await expect(service.releaseLock(null as any, 'x')).resolves.toBeUndefined();
  });
});
