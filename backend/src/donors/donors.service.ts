import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Donor } from './entities/donor.entity';
import { CreateDonorDto } from './dto/create-donor.dto';
import { WalletsService } from '../wallets/wallets.service';
import { WalletOwnerType } from '../wallets/wallet-owner.enum';
import { AdminsService } from '../admins/admins.service';
import { Wallet } from '../wallets/entities/wallet.entity';

@Injectable()
export class DonorsService {
  constructor(
    @InjectRepository(Donor)
    private readonly donorRepository: Repository<Donor>,
    private readonly walletsService: WalletsService,
    private readonly adminsService: AdminsService,
  ) {}

  /**
   * Creates a standard Donor (User) account.
   * Enforces Wallet creation and expects full profile data via DTO.
   */
  async create(createDonorDto: CreateDonorDto): Promise<Donor> {
    const { password, email, fiscalId, ...rest } = createDonorDto;

    // 1. Validation: Check if exists in Donors table
    const existingDonor = await this.donorRepository.findOne({
      where: [{ email }, { fiscalId }],
    });

    if (existingDonor) {
      throw new ConflictException('Email or Fiscal ID already exists');
    }

    // 2. Validation: Check if exists in Admins table (Global Email Uniqueness)
    const existingAdmin = await this.adminsService.findByEmail(email);
    if (existingAdmin) {
      throw new ConflictException('Email already in use');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Wallet is MANDATORY for Donors
    let newWallet: Wallet | null = null;

    try {
      newWallet = await this.walletsService.createWallet(WalletOwnerType.DONOR);

      const donor = this.donorRepository.create({
        ...rest,
        email,
        fiscalId,
        password: hashedPassword,
        wallet: newWallet,
      });

      const savedDonor = await this.donorRepository.save(donor);
      delete (savedDonor as any).password;
      return savedDonor;
    } catch (error) {
      if (newWallet) {
        await this.walletsService.removeWallet(newWallet.id);
      }
      throw new InternalServerErrorException('Error creating donor account');
    }
  }

  async findAll(): Promise<Donor[]> {
    return this.donorRepository.find();
  }

  async findOne(id: string): Promise<Donor> {
    const donor = await this.donorRepository.findOneBy({ id });
    if (!donor) throw new NotFoundException(`Donor with ID ${id} not found`);
    return donor;
  }

  async findByEmail(email: string): Promise<Donor | null> {
    return this.donorRepository.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'firstName', 'lastName', 'role'],
    });
  }

  async getWalletByDonorId(donorId: string): Promise<Wallet> {
    const donor = await this.donorRepository.findOne({
      where: { id: donorId },
      relations: ['wallet'],
    });

    if (!donor || !donor.wallet) {
      throw new NotFoundException('Wallet not found for this donor.');
    }

    return donor.wallet;
  }
}
