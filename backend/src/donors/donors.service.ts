import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Donor } from './entities/donor.entity';
import { CreateDonorDto } from './dto/create-donor.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { UpdateDonorDto } from './dto/update-donor.dto';
import { WalletsService } from '../wallets/wallets.service';
import { WalletOwnerType } from '../wallets/wallet-owner.enum';
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';
import { Role } from '../auth/roles.enum';
import {
  FISCAL_ID_RULES_BY_COUNTRY,
  SupportedDonorCountry,
} from './donor-registration-rules';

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
    const { password, email, fiscalId, country, ...rest } = createDonorDto;
    const normalizedCountry = country.toUpperCase() as SupportedDonorCountry;
    const normalizedFiscalId = fiscalId.trim();

    this.validateFiscalIdForCountry(normalizedCountry, normalizedFiscalId);

    // 1. Validation: Check if exists in Donors table
    const existingDonor = await this.donorRepository.findOne({
      where: [{ email }, { country: normalizedCountry, fiscalId: normalizedFiscalId }],
    });

    if (existingDonor) {
      throw new ConflictException('Email already exists or Fiscal ID already exists for this country');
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
        country: normalizedCountry,
        fiscalId: normalizedFiscalId,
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

  private validateFiscalIdForCountry(
    country: SupportedDonorCountry,
    fiscalId: string,
  ): void {
    const fiscalRule = FISCAL_ID_RULES_BY_COUNTRY[country];
    if (!fiscalRule || !fiscalRule.pattern.test(fiscalId)) {
      throw new BadRequestException(
        `Invalid fiscal ID format for country ${country}. Expected exactly ${fiscalRule?.digits ?? '?'} digits.`,
      );
    }
  }

  async findAll(limit = 10, offset = 0): Promise<Donor[]> {
    return this.donorRepository.find({
      take: limit,
      skip: offset,
      order: { createdAt: 'DESC' },
    });
  }

  async getAllDonors(): Promise<Donor[]> {
    return this.donorRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async countActiveDonors(): Promise<number> {
    return this.donorRepository.count({
      where: { deactivationDate: IsNull() },
    });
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

  /**
   * Get complete donor profile data for authenticated user.
   * Includes initials computed from firstName + lastName.
   * Wallet/balance data is provided separately by /balance endpoint.
   */
  async getProfile(donorId: string, accountId: string): Promise<ProfileResponseDto> {
    const donor = await this.findOne(donorId);

    // Compute initials from the first word of the first name and very last word of the last name
    const fullName = `${donor.firstName || ''} ${donor.lastName || ''}`.trim();
    const words = fullName.split(/\s+/);
    let initials = '';
    if (words.length >= 2) {
      initials = (words[0][0] + words[words.length - 1][0]).toUpperCase();
    } else if (words.length === 1 && words[0].length >= 1) {
      initials = words[0].slice(0, 2).toUpperCase();
    }

    return {
      userId: donor.id,
      email: donor.email,
      role: Role.DONOR,
      accountId,
      firstName: donor.firstName,
      lastName: donor.lastName,
      initials,
      fiscalId: donor.fiscalId,
      country: donor.country,
      address: donor.address,
      district: donor.district,
      county: donor.county,
      zipCode: donor.zipCode,
      phone: donor.phone,
      mobile: donor.mobile,
      createdAt: donor.createdAt,
      deactivationDate: donor.deactivationDate,
      version: donor.version,
    };
  }

  /**
   * Update donor profile (PATCH /donors/me)
   * Allows authenticated donor to update personal information.
   */
  async updateProfile(donorId: string, updateDto: UpdateDonorDto): Promise<Donor> {
    const donor = await this.findOne(donorId);

    // Apply only provided fields
    if (updateDto.firstName !== undefined) donor.firstName = updateDto.firstName;
    if (updateDto.lastName !== undefined) donor.lastName = updateDto.lastName;
    if (updateDto.phone !== undefined) donor.phone = updateDto.phone;
    if (updateDto.mobile !== undefined) donor.mobile = updateDto.mobile;
    if (updateDto.address !== undefined) donor.address = updateDto.address;
    if (updateDto.district !== undefined) donor.district = updateDto.district;
    if (updateDto.county !== undefined) donor.county = updateDto.county;
    if (updateDto.zipCode !== undefined) donor.zipCode = updateDto.zipCode;

    return this.donorRepository.save(donor);
  }

  /**
   * Soft-delete donor by marking deactivation date.
   * Does not cascade delete existing donations/wallets.
   */
  async deactivate(donorId: string): Promise<Donor> {
    const donor = await this.findOne(donorId);

    if (donor.deactivationDate) {
      throw new ConflictException('Donor account is already deactivated');
    }

    donor.deactivationDate = new Date();
    return this.donorRepository.save(donor);
  }
}
