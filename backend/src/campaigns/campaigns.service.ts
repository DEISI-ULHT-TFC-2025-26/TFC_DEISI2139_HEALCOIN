import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectRepository(Institution)
    private institutionRepository: Repository<Institution>,
  ) {}

  /**
   * [TEMPORARY / TESTING ONLY]
   * Creates a Campaign in the database with a mocked Smart Contract Address.
   * * In the real production environment, this might be triggered by a Blockchain Event
   * or require real interaction with the Factory Contract to deploy a new campaign.
   */
  async create(dto: CreateCampaignDto) {
    // 1. Verify if the Institution exists
    const institution = await this.institutionRepository.findOne({
      where: { id: dto.institutionId },
    });

    if (!institution) {
      throw new NotFoundException(
        'Institution not found with the provided ID.',
      );
    }

    // 2. MOCK: Generate a fake Ethereum Address
    // Since we are not deploying a real contract yet, we simulate a random 0x address
    // to satisfy the database unique constraint and allow testing.
    const fakeContractAddress =
      '0x' +
      Array(40)
        .fill(0)
        .map(() => Math.floor(Math.random() * 16).toString(16))
        .join('');

    console.warn(
      `[TESTING] Creating Campaign with FAKE contract address: ${fakeContractAddress}`,
    );

    // 3. Create the entity
    const campaign = this.campaignRepository.create({
      title: dto.title,
      description: dto.description,
      targetAmount: dto.targetAmount,
      contractAddress: fakeContractAddress, // Mocked address
      status: 'ACTIVE',
      institution: institution,
    });

    return this.campaignRepository.save(campaign);
  }

  /**
   * [TESTING HELPER]
   * Lists all campaigns so we can easily copy IDs for testing Donations.
   */
  async findAll() {
    return this.campaignRepository.find({
      relations: ['institution'], // Include institution info in the response
    });
  }
}
