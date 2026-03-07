import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Admin } from './entities/admin.entity';
import { CreateAdminDto } from './dto/create-admin.dto';
import { Role } from '../auth/roles.enum';

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,
  ) {}

  async create(createAdminDto: CreateAdminDto): Promise<Admin> {
    const { email, password, name } = createAdminDto;

    const existingAdmin = await this.adminRepository.findOne({
      where: { email },
    });
    if (existingAdmin) {
      throw new ConflictException('Admin with this email already exists');
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = this.adminRepository.create({
      email,
      name,
      password: hashedPassword,
      role: Role.ADMIN,
    });

    const savedAdmin = await this.adminRepository.save(admin);
    delete (savedAdmin as any).password;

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

  async findByEmail(email: string): Promise<Admin | null> {
    return this.adminRepository.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'name', 'role'],
    });
  }

  /**
   * Special method for Database Seeding.
   * Expects the password to be already hashed if passed, or handles raw data.
   */
  async createAdminSeed(adminData: Partial<Admin>): Promise<Admin> {
    const newAdmin = this.adminRepository.create({
      ...adminData,
      role: Role.ADMIN,
    });
    return this.adminRepository.save(newAdmin);
  }
}
