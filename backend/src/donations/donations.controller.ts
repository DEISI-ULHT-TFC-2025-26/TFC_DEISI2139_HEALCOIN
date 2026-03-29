import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { ListDonationsDto } from './dto/list-donations.dto';
import { ListPaginatedDonationsDto } from './dto/list-paginated-donations.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';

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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  findAll(@Query() query: ListDonationsDto) {
    return this.donationsService.findAll(query.limit);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my')
  findMyDonations(@Request() req, @Query() query: ListDonationsDto) {
    const authenticatedUserId = req.user?.userId ?? req.user?.id;

    if (!authenticatedUserId) {
      throw new BadRequestException('Authenticated user ID is missing.');
    }

    return this.donationsService.findMyDonations(
      authenticatedUserId,
      query.limit,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('my/paginated')
  findMyDonationsPaginated(@Request() req, @Query() query: ListPaginatedDonationsDto) {
    const authenticatedUserId = req.user?.userId ?? req.user?.id;

    if (!authenticatedUserId) {
      throw new BadRequestException('Authenticated user ID is missing.');
    }

    return this.donationsService.findMyDonationsPaginated(
      authenticatedUserId,
      query.page || 1,
      query.limit || 10,
    );
  }
}
