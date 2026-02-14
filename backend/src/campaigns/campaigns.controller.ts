import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  // Protected route: Only authenticated users (Admin or Donors for testing) can create
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() createCampaignDto: CreateCampaignDto) {
    return this.campaignsService.create(createCampaignDto);
  }

  // Public or Protected: Lists campaigns to get IDs for testing
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.campaignsService.findAll();
  }
}
