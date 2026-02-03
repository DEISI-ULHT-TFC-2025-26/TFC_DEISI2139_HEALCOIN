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
import { WalletsService } from '../wallets/wallets.service';
import { WalletOwnerType } from '../wallets/wallet-owner.enum';

@Injectable()
export class DonorsService {
    constructor(
        // Inject the Donor Repository to perform database operations on the 'donors' table
        @InjectRepository(Donor)
        private readonly donorRepository: Repository<Donor>,

        // Inject the WalletsService to handle blockchain wallet generation
        private readonly walletsService: WalletsService,
    ) {}

    /**
     * Creates a new donor account.
     * This process involves validation, password hashing, and generating a blockchain wallet.
     * @param createDonorDto - Data transfer object containing registration details
     */
    async create(createDonorDto: CreateDonorDto): Promise<Donor> {
        // Destructure sensitive and unique fields from the DTO
        const { password, email, fiscalId, ...rest } = createDonorDto;

        // 1. Validation: Check if a donor with the same Email or Fiscal ID already exists
        const existingDonor = await this.donorRepository.findOne({
            where: [{ email }, { fiscalId }],
        });

        if (existingDonor) {
            throw new ConflictException('Email or Fiscal ID already exists');
        }

        // 2. Security: Hash the password using bcrypt before storing it
        const salt = await bcrypt.genSalt();
        const hashedPassword = await bcrypt.hash(password, salt);

        // 3. Blockchain Integration: Create a new Wallet for this Donor
        // We delegate the wallet creation logic to the WalletsService
        const newWallet = await this.walletsService.createWallet(WalletOwnerType.DONOR);

        // 4. Entity Instantiation: Create the Donor object in memory
        const donor = this.donorRepository.create({
            ...rest,
            email,
            fiscalId,
            password: hashedPassword,
            wallet: newWallet, // Associate the newly created wallet with this donor
            // Note: The 'role' field defaults to 'donor' as defined in the entity class
        });

        try {
            // 5. Persistence: Save the donor (and the wallet relation) to the database
            const savedDonor = await this.donorRepository.save(donor);

            // 6. Security: Remove the password from the returned object
            // We use 'as any' to bypass TypeScript checks for deleting a property
            delete (savedDonor as any).password;

            return savedDonor;
        } catch (error) {
            // Log the error in a real app, here we just throw a generic 500 error
            throw new InternalServerErrorException('Error creating donor account');
        }
    }

    /**
     * Retrieves all registered donors from the database.
     */
    async findAll(): Promise<Donor[]> {
        return this.donorRepository.find();
    }

    /**
     * Retrieves a single donor by their unique UUID.
     * @param id - The UUID of the donor
     */
    async findOne(id: string): Promise<Donor> {
        // Uses findOneBy shorthand for searching by ID
        const donor = await this.donorRepository.findOneBy({ id });

        if (!donor) {
            throw new NotFoundException(`Donor with ID ${id} not found`);
        }

        return donor;
    }

    /**
     * Helper method primarily used for Authentication (Login).
     * Explicitly selects the password field which is usually hidden.
     * @param email - The email address to search for
     */
    async findByEmail(email: string): Promise<Donor | null> {
        return this.donorRepository.findOne({
            where: { email },
            // We explicitly select sensitive fields needed for auth verification
            select: ['id', 'email', 'password', 'firstName', 'lastName', 'role']
        });
    }
}