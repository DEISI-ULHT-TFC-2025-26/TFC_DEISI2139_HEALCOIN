import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Donation } from './entities/donation.entity';
import { Donor } from '../donors/entities/donor.entity';
import { Campaign } from '../campaigns/entities/campaign.entity';
import { CreateDonationDto } from './dto/create-donation.dto';

@Injectable()
export class DonationsService {
  constructor(
    @InjectRepository(Donation)
    private donationRepository: Repository<Donation>,
    @InjectRepository(Donor)
    private donorRepository: Repository<Donor>,
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
  ) {}

  /**
   * [TEMPORARY / TESTING ONLY]
   * Manually creates a "Confirmed" donation record.
   * * * In Production: The system would listen to Blockchain Events (Websockets/Indexer).
   * When a user sends crypto to the contract, the system detects it and creates the record automatically.
   * This endpoint exists solely to populate the database for testing the Fiscal Module.
   */
  async create(dto: CreateDonationDto) {
    // 1. Validate Donor
    // We need to fetch the full entity to create the relationship
    const donor = await this.donorRepository.findOne({
      where: { fiscalId: dto.donorNif },
    });
    if (!donor) {
      throw new NotFoundException(`Donor with NIF ${dto.donorNif} not found.`);
    }

    // 2. Validate Campaign
    const campaign = await this.campaignRepository.findOne({
      where: { id: dto.campaignId },
    });
    if (!campaign) {
      throw new NotFoundException('Campaign not found with the provided ID.');
    }

    // 3. MOCK: Generate Fake Transaction Data
    // Simulating a unique blockchain hash
    const fakeTxHash =
      '0x' + Date.now().toString(16) + Math.random().toString(16).substring(2);

    // Simulating token conversion (e.g., 1 EUR = 10 Tokens)
    const mockTokenAmount = dto.amountFiat * 10;

    // 4. Create the Donation Entity
    const donation = this.donationRepository.create({
      amountFiat: dto.amountFiat,
      amountToken: mockTokenAmount,
      currency: 'EUR',
      donorNif: dto.donorNif,
      txHash: fakeTxHash, // Mocked Hash
      status: 'CONFIRMED', // Force status to CONFIRMED so it appears in the Fiscal Report
      donationDate: new Date(), // Current timestamp

      // Relations
      donor: donor,
      campaign: campaign,
    });

    console.log(
      `[TESTING] Created MOCK donation: ${dto.amountFiat} EUR -> Tx: ${fakeTxHash}`,
    );

    return this.donationRepository.save(donation);
  }
}
