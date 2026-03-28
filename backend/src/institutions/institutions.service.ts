import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Institution } from './entities/institution.entity';
import { CreateInstitutionDto } from './dto/create-institution.dto';
import { UpdateInstitutionDto } from './dto/update-institution.dto';
import { Role } from '../auth/roles.enum';
import { AuthAccountsService } from '../auth-accounts/auth-accounts.service';

@Injectable()
export class InstitutionsService {
  constructor(
    @InjectRepository(Institution)
    private readonly institutionRepository: Repository<Institution>,
    private readonly authAccountsService: AuthAccountsService,
  ) {}

  async create(
    createInstitutionDto: CreateInstitutionDto,
  ): Promise<Institution> {
    const { password, ...rest } = createInstitutionDto;
    const { email, fiscalId } = createInstitutionDto;

    const existingInstitution = await this.institutionRepository.findOne({
      where: [{ email }, { fiscalId }],
    });

    if (existingInstitution) {
      throw new ConflictException('Email or Fiscal ID already exists');
    }

    const existingAccount = await this.authAccountsService.findByEmail(email);
    if (existingAccount) {
      throw new ConflictException('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const institution = this.institutionRepository.create({
      ...rest,
    });

    const savedInstitution = (await this.institutionRepository.save(
      institution,
    )) as unknown as Institution;

    try {
      await this.authAccountsService.create({
        email,
        passwordHash: hashedPassword,
        role: Role.INSTITUTION,
        profileId: savedInstitution.id,
      });
    } catch (error) {
      await this.institutionRepository.remove(savedInstitution);
      throw error;
    }

    return savedInstitution;
  }

  async findAll(): Promise<Institution[]> {
    return this.institutionRepository.find();
  }

  async findOne(id: string): Promise<Institution> {
    const institution = await this.institutionRepository.findOne({
      where: { id },
      relations: ['contacts'],
    });

    if (!institution) {
      throw new NotFoundException(`Institution with ID ${id} not found`);
    }
    return institution;
  }

  async update(
    id: string,
    updateInstitutionDto: UpdateInstitutionDto,
  ): Promise<Institution> {
    const institution = await this.findOne(id); // Ensures the entity exists
    this.institutionRepository.merge(institution, updateInstitutionDto);

    // Same critical fix for type mismatch
    return (await this.institutionRepository.save(
      institution,
    )) as unknown as Institution;
  }

  async remove(id: string): Promise<void> {
    const institution = await this.findOne(id);
    await this.institutionRepository.remove(institution);
  }

}
