import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DepositsService } from './deposits.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { CreateDepositDto } from './dto/create-deposit.dto';

@Controller('deposits')
export class DepositsController {
  constructor(private readonly depositsService: DepositsService) {}

  // ==========================================
  // DONOR ROUTES
  // ==========================================

  /**
   * US 2: Simulate Fiat Top-up to Crypto Wallet
   * Accessible by authenticated users (Donors).
   */
  @UseGuards(JwtAuthGuard)
  @Post('request')
  async requestTopUp(@Request() req, @Body() dto: CreateDepositDto) {
    // Extract the User ID from the JWT payload safely
    const donorId = req.user?.id || req.user?.sub || req.user?.userId;

    // Fail-safe: If the ID is completely missing from the token
    if (!donorId) {
      throw new BadRequestException(
        'Could not extract Donor ID from access token.',
      );
    }

    // Call the Service to interact with the DB
    const deposit = await this.depositsService.requestTopUp(
      donorId,
      dto.fiatAmount,
    );

    return {
      message: 'Top-up request submitted! Waiting for Admin approval.',
      deposit,
    };
  }

  /**
   * US x: List Donor Deposits
   * Returns all or top N recent deposits.
   */
  @UseGuards(JwtAuthGuard)
  @Get()
  async getDonorDeposits(@Request() req, @Query('limit') limit?: string) {
    const donorId = req.user?.id || req.user?.sub || req.user?.userId;

    if (!donorId) {
      throw new BadRequestException(
        'Could not extract Donor ID from access token.',
      );
    }

    const parsedLimit = limit ? parseInt(limit, 10) : undefined;

    // Call the Service to get deposits
    return this.depositsService.getDonorDeposits(donorId, parsedLimit);
  }

  // ==========================================
  // ADMIN ROUTES
  // ==========================================

  /**
   * List all pending deposits that require Admin review.
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('pending')
  async getPendingTopUps() {
    return this.depositsService.findAllPending();
  }

  /**
   * Admin approves a specific deposit, triggering the Blockchain minting.
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/approve')
  async approveTopUp(@Param('id') id: string) {
    const deposit = await this.depositsService.approveTopUp(id);

    return {
      message:
        'Deposit approved! HealCoins successfully minted on the blockchain.',
      deposit,
    };
  }

  /**
   * Admin rejects a specific deposit.
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/reject')
  async rejectTopUp(@Param('id') id: string) {
    const deposit = await this.depositsService.rejectTopUp(id);

    return {
      message: 'Deposit rejected successfully.',
      deposit,
    };
  }
}
