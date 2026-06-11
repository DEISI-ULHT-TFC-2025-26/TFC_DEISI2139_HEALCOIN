import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { SubmitCampaignDocsDto } from './dto/submit-campaign-docs.dto';
import { ReviewCampaignDto } from './dto/review-campaign.dto';
import { UpdateCampaignDetailsDto } from './dto/update-campaign-details.dto';

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) { }

  /**
   * Creates a new campaign and deploys its smart contract on blockchain
   * @requires JWT authentication
   * @returns Created campaign with blockchain contract address
   */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() req: { user?: { userId?: string } }, @Body() createCampaignDto: CreateCampaignDto) {
    const institutionId = req.user?.userId;

    if (!institutionId) {
      throw new BadRequestException('Authenticated institution ID is missing.');
    }

    return this.campaignsService.create(createCampaignDto, institutionId);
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
    @Query('category') category?: string,
  ) {
    return this.campaignsService.findAll({
      limit: limit ? parseInt(limit, 10) : 10,
      search: search ?? '',
      sort: sort === 'asc' ? 'ASC' : 'DESC',
      category: category,
    });
  }

  /**
   * Retrieves a paginated list of campaigns — no auth required.
   * Supports optional query params:
   *   - page: page number (default: 1)
   *   - limit: number of campaigns to return (default: 10)
   *   - search: filter by campaign title or institution name
   *   - sort: 'asc' (oldest first) | 'desc' (newest first, default)
   *   - category: filter by campaign category
   */
  @Get('paginated')
  findPaginated(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: string,
    @Query('category') category?: string,
  ) {
    return this.campaignsService.findPaginated({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search: search ?? '',
      sort: sort === 'asc' ? 'ASC' : 'DESC',
      category: category,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTITUTION)
  @Get('my/paginated')
  findMyPaginated(
    @Req() req: { user?: { userId?: string } },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('sortField') sortField?: 'createdAt' | 'raisedAmount',
    @Query('sortOrder') sortOrder?: 'ASC' | 'DESC',
  ) {
    const institutionId = req.user?.userId;
    return this.campaignsService.findMyCampaignsPaginated(institutionId!, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      status: status || 'ALL',
      sortField: sortField || 'createdAt',
      sortOrder: sortOrder || 'DESC',
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTITUTION)
  @Get('my')
  findMy(@Req() req: { user?: { userId?: string } }, @Query('limit') limit?: string) {
    const institutionId = req.user?.userId;
    return this.campaignsService.findMyCampaigns(
      institutionId!,
      limit ? parseInt(limit, 10) : 5,
    );
  }

  /**
   * Retrieves a single campaign by ID — no auth required.
   * Returns full clinical/financial detail including fundraising metrics.
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.campaignsService.findById(id);
  }

  /**
   * Updates extra detail fields of a campaign (long description, photo, links, etc.)
   * @requires JWT authentication as INSTITUTION (must own the campaign)
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTITUTION)
  @Patch(':id/details')
  updateDetails(
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDetailsDto,
    @Req() req: { user?: { userId?: string } },
  ) {
    const institutionId = req.user?.userId;
    if (!institutionId) {
      throw new BadRequestException('Authenticated institution ID is missing.');
    }
    return this.campaignsService.updateCampaignDetails(id, dto, institutionId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.INSTITUTION)
  @Post(':id/docs')
  submitDocs(
    @Param('id') id: string,
    @Body() dto: SubmitCampaignDocsDto,
    @Req() req: { user?: { userId?: string; role?: Role } },
  ) {
    return this.campaignsService.submitCampaignDocuments(
      id,
      dto,
      req.user?.userId ?? null,
      req.user?.role ?? null,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/escrow')
  moveToEscrow(@Param('id') id: string) {
    return this.campaignsService.moveToEscrowAfterGoal(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/review')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewCampaignDto,
    @Req() req: { user?: { userId?: string } },
  ) {
    return this.campaignsService.reviewCampaign(
      id,
      dto,
      req.user?.userId ?? '',
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.INSTITUTION)
  @Get(':id/audit')
  audit(@Param('id') id: string) {
    return this.campaignsService.getCampaignAudit(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/release')
  release(@Param('id') id: string) {
    return this.campaignsService.executeSettlement(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.campaignsService.cancelCampaign(id);
  }
}
