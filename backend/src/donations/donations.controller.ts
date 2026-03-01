import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Request() req, @Body() createDonationDto: CreateDonationDto) {
    const authenticatedUserId = req.user?.userId ?? req.user?.id;

    if (!authenticatedUserId) {
      throw new BadRequestException('Authenticated user ID is missing.');
    }

    return this.donationsService.create(authenticatedUserId, createDonationDto);
  }
}
