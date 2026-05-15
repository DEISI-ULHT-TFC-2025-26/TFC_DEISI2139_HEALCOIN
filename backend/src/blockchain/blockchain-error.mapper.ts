import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

@Injectable()
export class BlockchainErrorMapper {
  mapDonationError(error: unknown): never {
    if (error instanceof BadRequestException || error instanceof ConflictException) {
      throw error;
    }

    const rawMessage = this.getBlockchainErrorMessage(error);
    const err = error as any;

    const insufficientFundsError =
      err?.code === 'INSUFFICIENT_FUNDS' ||
      rawMessage.includes('insufficient funds') ||
      rawMessage.includes("sender doesn't have enough funds");

    if (insufficientFundsError) {
      throw new BadRequestException(
        'Insufficient native token balance for gas fees. Please top up the wallet with network native coin and retry.',
      );
    }

    if (rawMessage.includes('campaign cancelled')) {
      throw new ConflictException(
        'Campaign is cancelled and does not accept donations.',
      );
    }

    if (rawMessage.includes('unsupported token')) {
      throw new BadRequestException(
        'Campaign does not accept the provided donation token.',
      );
    }

    if (rawMessage.includes('amount must be > 0')) {
      throw new BadRequestException('Donation amount must be greater than 0.');
    }

    throw new InternalServerErrorException(
      'Failed to execute blockchain donation transfer.',
    );
  }

  private getBlockchainErrorMessage(error: unknown): string {
    const err = error as any;
    const messageCandidates = [
      err?.shortMessage,
      err?.reason,
      err?.message,
      err?.info?.error?.message,
      err?.info?.error?.data?.reason,
      err?.error?.message,
      err?.error?.reason,
      err?.data?.message,
      err?.data?.reason,
    ];

    return messageCandidates
      .filter((value): value is string => typeof value === 'string')
      .join(' ')
      .toLowerCase();
  }
}
