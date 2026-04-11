import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DonorsService } from './donors.service';
import { CreateDonorDto } from './dto/create-donor.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { BlockchainScannerService } from '../blockchain-scanner/blockchain-scanner.service';

@Controller('donors')
export class DonorsController {
  constructor(
    private readonly donorsService: DonorsService,
    private readonly scannerService: BlockchainScannerService,
  ) {}

  // ===== PUBLIC ENDPOINTS =====

  /**
   * Register new donor (public)
   * Creates donor profile, auth account, and custodial wallet
   */
  @Post()
  create(@Body() createDonorDto: CreateDonorDto) {
    return this.donorsService.create(createDonorDto);
  }

  // ===== AUTHENTICATED DONOR ENDPOINTS =====

  /**
   * Update authenticated donor's profile
   * Allows updating firstName, lastName, phone, address, etc. (partial updates)
   */
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMe(@Request() req, @Body() updateDto: UpdateDonorDto) {
    const userId = req.user?.userId ?? req.user?.id;
    return this.donorsService.updateProfile(userId, updateDto);
  }

  /**
   * Deactivate authenticated donor account (soft-delete)
   * Marks deactivation date. Does not cascade delete donations/wallet.
   */
  @UseGuards(JwtAuthGuard)
  @Delete('me')
  async deactivateMe(@Request() req) {
    const userId = req.user?.userId ?? req.user?.id;
    return this.donorsService.deactivate(userId);
  }

  /**
   * Get authenticated donor's profile only (without balance)
   * Endpoint for backward compatibility / when balance not needed
   */
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Request() req): Promise<ProfileResponseDto> {
    const userId = req.user?.userId ?? req.user?.id;
    const accountId = req.user?.accountId;

    return this.donorsService.getProfile(userId, accountId);
  }

  /**
   * Get authenticated donor's HLC token balance only
   * Endpoint for backward compatibility / when profile not needed
   */
  @UseGuards(JwtAuthGuard)
  @Get('balance')
  async getMyBalance(@Request() req) {
    const donorId = req.user?.userId ?? req.user?.id;
    const donor = await this.donorsService.findOne(donorId);
    const wallet = await this.donorsService.getWalletByDonorId(donor.id);
    const balance = await this.scannerService.getBalance(wallet.address);
    const nativeBalance = await this.scannerService.getNativeBalance(wallet.address);

    return {
      address: wallet.address,
      balance,
      symbol: 'HLC',
      nativeBalance,
      nativeSymbol: this.scannerService.getNativeSymbol(),
    };
  }

  // ===== ADMIN ENDPOINTS =====

  /**
   * List all donors with pagination (admin only)
   * Query params: limit (default 10), offset (default 0)
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAll(@Query('limit') limit = 10, @Query('offset') offset = 0) {
    return this.donorsService.findAll(limit, offset);
  }

  /**
   * Get specific donor details by ID (admin only)
   * Note: Must be last to avoid catch-all conflict
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.donorsService.findOne(id);
  }
}
