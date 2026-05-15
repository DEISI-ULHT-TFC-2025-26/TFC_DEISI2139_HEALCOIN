import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { BlockchainErrorMapper } from './blockchain-error.mapper';

describe('BlockchainErrorMapper', () => {
  let mapper: BlockchainErrorMapper;

  beforeEach(() => {
    mapper = new BlockchainErrorMapper();
  });

  it('rethrows BadRequestException and ConflictException without remapping', () => {
    expect(() => mapper.mapDonationError(new BadRequestException('x'))).toThrow(
      BadRequestException,
    );
    expect(() => mapper.mapDonationError(new ConflictException('y'))).toThrow(
      ConflictException,
    );
  });

  it('maps insufficient funds errors to BadRequestException', () => {
    expect(() =>
      mapper.mapDonationError({ code: 'INSUFFICIENT_FUNDS' }),
    ).toThrow(BadRequestException);

    expect(() =>
      mapper.mapDonationError({ message: "sender doesn't have enough funds" }),
    ).toThrow(BadRequestException);
  });

  it('maps known blockchain business errors to specific exceptions', () => {
    expect(() =>
      mapper.mapDonationError({ message: 'campaign cancelled' }),
    ).toThrow(ConflictException);

    expect(() =>
      mapper.mapDonationError({ message: 'unsupported token' }),
    ).toThrow(BadRequestException);

    expect(() =>
      mapper.mapDonationError({ message: 'amount must be > 0' }),
    ).toThrow(BadRequestException);
  });

  it('maps unknown errors to InternalServerErrorException', () => {
    expect(() => mapper.mapDonationError(new Error('unexpected'))).toThrow(
      InternalServerErrorException,
    );
  });
});
