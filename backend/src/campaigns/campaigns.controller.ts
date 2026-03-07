import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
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
   * Retrieves campaigns publicly — no auth required.
   * Supports optional query params:
   *   - limit: number of campaigns to return (default: 10)
   *   - search: filter by campaign title or institution name
   *   - sort: 'asc' (oldest first) | 'desc' (newest first, default)
   */
  @Get()
  findAll(
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: string,
  ) {
    return this.campaignsService.findAll({
      limit: limit ? parseInt(limit, 10) : 10,
      search: search ?? '',
      sort: (sort === 'asc' ? 'ASC' : 'DESC') as 'ASC' | 'DESC',
    });
  }
}
