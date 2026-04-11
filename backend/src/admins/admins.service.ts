import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Admin } from './entities/admin.entity';
import { CreateAdminDto } from './dto/create-admin.dto';
import { Role } from '../auth/roles.enum';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';

import { DonorsService } from '../donors/donors.service';
import { InstitutionsService } from '../institutions/institutions.service';
import { DepositsService } from '../deposits/deposits.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Donor } from '../donors/entities/donor.entity';
import { Institution } from '../institutions/entities/institution.entity';

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,
    private readonly authAccountsService: AuthAccountsService,
    private readonly donorsService: DonorsService,
    private readonly institutionsService: InstitutionsService,
    private readonly depositsService: DepositsService,
    private readonly campaignsService: CampaignsService,
  ) {}

  async create(createAdminDto: CreateAdminDto): Promise<Admin> {
    const { email, password, name } = createAdminDto;

    const existingAccount = await this.authAccountsService.findByEmail(email);
    if (existingAccount) {
      throw new ConflictException('Email already in use');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = this.adminRepository.create({
      email,
      name,
    });

    const savedAdmin = await this.adminRepository.save(admin);

    try {
      await this.authAccountsService.create({
        email,
        passwordHash: hashedPassword,
        role: Role.ADMIN,
        profileId: savedAdmin.id,
      });
    } catch (error) {
      await this.adminRepository.remove(savedAdmin);
      throw error;
    }

    return savedAdmin;
  }

  async findAll(): Promise<Admin[]> {
    return this.adminRepository.find();
  }

  async findOne(id: string): Promise<Admin> {
    const admin = await this.adminRepository.findOneBy({ id });
    if (!admin) {
      throw new NotFoundException(`Admin with ID ${id} not found`);
    }
    return admin;
  }

  /**
   * Special method for Database Seeding.
   * Expects the password to be already hashed if passed, or handles raw data.
   */
  async createAdminSeed(seedData: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<Admin> {
    if (!seedData.email || !seedData.name || !seedData.passwordHash) {
      throw new ConflictException('Invalid admin seed data');
    }

    const existingAccount = await this.authAccountsService.findByEmail(
      seedData.email,
    );

    if (existingAccount) {
      throw new ConflictException('Email already in use');
    }

    const newAdmin = this.adminRepository.create({
      email: seedData.email,
      name: seedData.name,
    });

    const savedAdmin = await this.adminRepository.save(newAdmin);

    try {
      await this.authAccountsService.create({
        email: savedAdmin.email,
        passwordHash: seedData.passwordHash,
        role: Role.ADMIN,
        profileId: savedAdmin.id,
      });
    } catch (error) {
      await this.adminRepository.remove(savedAdmin);
      throw error;
    }

    return savedAdmin;
  }

  async getDashboardMetrics() {
    const pendingDeposits = await this.depositsService.countPendingDeposits();
    const activeCampaigns = await this.campaignsService.countActiveCampaigns();
    const activeDonors = await this.donorsService.countActiveDonors();
    const activeInstitutions = await this.institutionsService.countActiveInstitutions();

    return {
      pendingDeposits,
      activeCampaigns,
      activeDonors,
      activeInstitutions
    };
  }

  async getAllDonors(): Promise<Donor[]> {
    return this.donorsService.getAllDonors();
  }

  async getAllInstitutions(): Promise<Institution[]> {
    return this.institutionsService.findAll();
  }
}
