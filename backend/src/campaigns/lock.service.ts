import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { DataSource, QueryRunner } from 'typeorm';

@Injectable()
export class LockService {
  private readonly logger = new Logger(LockService.name);

  constructor(private readonly dataSource: DataSource) {}

  async tryAcquireLock(lockKey: string): Promise<QueryRunner | null> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      const hashedKey = this.toSignedBigInt(lockKey);
      const result = await queryRunner.query(
        'SELECT pg_try_advisory_lock($1::bigint) AS locked',
        [hashedKey.toString()],
      );

      const rawLocked = result?.[0]?.locked;
      const locked =
        rawLocked === true ||
        rawLocked === 't' ||
        rawLocked === 1 ||
        rawLocked === '1';

      if (!locked) {
        await this.safeRelease(queryRunner);
        return null;
      }

      return queryRunner;
    } catch (error) {
      await this.safeRelease(queryRunner);
      throw error;
    }
  }

  async releaseLock(
    lockConnection: QueryRunner,
    lockKey: string,
  ): Promise<void> {
    if (!lockConnection) {
      return;
    }

    try {
      const hashedKey = this.toSignedBigInt(lockKey);
      await lockConnection.query('SELECT pg_advisory_unlock($1::bigint)', [
        hashedKey.toString(),
      ]);
    } catch {
      this.logger.warn(`Failed to release advisory lock for key ${lockKey}`);
    } finally {
      await this.safeRelease(lockConnection);
    }
  }

  private toSignedBigInt(input: string): bigint {
    const digest = createHash('sha256').update(input).digest();
    return digest.readBigInt64BE(0);
  }

  private async safeRelease(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner?.isReleased) {
      await queryRunner.release();
    }
  }
}
