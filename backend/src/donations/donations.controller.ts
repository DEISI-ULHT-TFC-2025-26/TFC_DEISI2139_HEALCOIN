import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  /**
   * Creates a donation record (TESTING ONLY - uses mock blockchain data)
   * In production, this would be triggered by blockchain event listeners
   * @requires JWT authentication
   * @returns Created donation with mock transaction hash
   */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() createDonationDto: CreateDonationDto) {
    return this.donationsService.create(createDonationDto);
  }
}
