import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  /**
   * Creates a new campaign and deploys its smart contract on blockchain
   * @requires JWT authentication
   * @returns Created campaign with blockchain contract address
   */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() createCampaignDto: CreateCampaignDto) {
    return this.campaignsService.create(createCampaignDto);
  }

  /**
   * Retrieves all campaigns
   * @requires JWT authentication
   * @returns Array of campaigns with institution relations
   */
  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.campaignsService.findAll();
  }
}
