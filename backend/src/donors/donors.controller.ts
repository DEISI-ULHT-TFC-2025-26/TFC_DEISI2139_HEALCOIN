import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DonorsService } from './donors.service';
import { CreateDonorDto } from './dto/create-donor.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { BlockchainScannerService } from '../blockchain-scanner/blockchain-scanner.service';

@Controller('donors')
export class DonorsController {
  constructor(
    private readonly donorsService: DonorsService,
    private readonly scannerService: BlockchainScannerService, // Injecting the blockchain scanner
  ) {}

  // Public registration route
  @Post()
  create(@Body() createDonorDto: CreateDonorDto) {
    return this.donorsService.create(createDonorDto);
  }

  // Admin only: List all donors
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAll() {
    return this.donorsService.findAll();
  }

  // Authenticated users: View own profile
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req) {
    return req.user;
  }

  // Authenticated users: View own HLC token balance
  @UseGuards(JwtAuthGuard)
  @Get('balance')
  async getMyBalance(@Request() req) {
    const donorId = req.user?.userId ?? req.user?.id;

    // 1. Garante que o doador existe usando o teu findOne original intacto
    const donor = await this.donorsService.findOne(donorId);

    // 2. Vai buscar apenas a carteira com a tua nova função
    const wallet = await this.donorsService.getWalletByDonorId(donor.id);

    // 3. Read the real-time balance from the local blockchain
    const balance = await this.scannerService.getBalance(wallet.address);
    const nativeBalance = await this.scannerService.getNativeBalance(
      wallet.address,
    );

    // 4. Return the formatted data
    return {
      address: wallet.address,
      balance: balance,
      symbol: 'HLC',
      nativeBalance,
      nativeSymbol: this.scannerService.getNativeSymbol(),
    };
  }

  // Admin only: View specific donor details by ID
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.donorsService.findOne(id);
  }
}
