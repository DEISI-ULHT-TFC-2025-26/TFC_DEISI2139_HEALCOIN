import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from './entities/campaign.entity';
import { Institution } from '../institutions/entities/institution.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { BlockchainService } from '../blockchain/blockchain.service';

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectRepository(Institution)
    private institutionRepository: Repository<Institution>,
    private blockchainService: BlockchainService,
  ) {}

  async create(dto: CreateCampaignDto) {
    const institution = await this.institutionRepository.findOne({
      where: { id: dto.institutionId },
    });

    if (!institution) {
      throw new NotFoundException('Institution not found');
    }

    if (!institution.walletAddress) {
      throw new NotFoundException('Institution has no wallet address');
    }

    let contractAddress: string;

    try {
      contractAddress = await this.blockchainService.createCampaignOnBlockchain(
        dto.title,
        dto.description || '',
        dto.targetAmount
      );
    } catch (error) {
      throw new InternalServerErrorException('Blockchain deployment failed: ' + error.message);
    }

    const campaign = this.campaignRepository.create({
      title: dto.title,
      description: dto.description,
      targetAmount: dto.targetAmount,
      contractAddress: contractAddress,
      status: 'ACTIVE',
      institution: institution,
    });

    return this.campaignRepository.save(campaign);
  }

  async findAll() {
    return this.campaignRepository.find({
      relations: ['institution'],
    });
  }
}
