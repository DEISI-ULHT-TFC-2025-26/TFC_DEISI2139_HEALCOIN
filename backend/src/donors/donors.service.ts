import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Donor } from './entities/donor.entity';
import { CreateDonorDto } from './dto/create-donor.dto';

@Injectable()
export class DonorsService {
  constructor(
    @InjectRepository(Donor)
    private readonly donorRepository: Repository<Donor>,
  ) {}

  async create(createDonorDto: CreateDonorDto): Promise<Donor> {
    const { password, email, fiscalId, ...rest } = createDonorDto;

    const existingDonor = await this.donorRepository.findOne({
      where: [{ email }, { fiscalId }],
    });

    if (existingDonor) {
      throw new ConflictException('Email or Fiscal ID already exists');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    const donor = this.donorRepository.create({
      ...rest,
      email,
      fiscalId,
      password: hashedPassword,
      // O role assume o default 'donor' definido na entidade
    });

    try {
      const savedDonor = await this.donorRepository.save(donor);

      // Cast to 'any' to allow deletion of the password property
      delete (savedDonor as any).password;

      return savedDonor;
    } catch (error) {
      throw new InternalServerErrorException('Error creating donor account');
    }
  }

  async findAll(): Promise<Donor[]> {
    return this.donorRepository.find();
  }

  async findOne(id: string): Promise<Donor> {
    const donor = await this.donorRepository.findOneBy({ id });

    if (!donor) {
      throw new NotFoundException(`Donor with ID ${id} not found`);
    }

    return donor;
  }

  // Updated return type to allow null
  async findByEmail(email: string): Promise<Donor | null> {
    return this.donorRepository.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'firstName', 'lastName', 'role']
    });
  }
}
