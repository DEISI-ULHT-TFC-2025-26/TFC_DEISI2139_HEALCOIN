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
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';
import { Role } from '../auth/roles.enum';

@Injectable()
export class DonorsService {
  constructor(
    @InjectRepository(Donor)
    private readonly donorRepository: Repository<Donor>,
    private readonly walletsService: WalletsService,
    private readonly authAccountsService: AuthAccountsService,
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

    // 2. Validation: Check global email uniqueness in auth accounts
    const existingAccount = await this.authAccountsService.findByEmail(email);
    if (existingAccount) {
      throw new ConflictException('Email already in use');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Wallet is MANDATORY for Donors
    let newWallet: Wallet | null = null;
    let savedDonor: Donor | null = null;

    try {
      newWallet = await this.walletsService.createWallet(WalletOwnerType.DONOR);

      const donor = this.donorRepository.create({
        ...rest,
        email,
        fiscalId,
        wallet: newWallet,
      });

      savedDonor = await this.donorRepository.save(donor);

      await this.authAccountsService.create({
        email,
        passwordHash: hashedPassword,
        role: Role.DONOR,
        profileId: savedDonor.id,
      });

      return this.findOne(savedDonor.id);
    } catch (_error) {
      if (savedDonor) {
        await this.donorRepository.remove(savedDonor);
      }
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
