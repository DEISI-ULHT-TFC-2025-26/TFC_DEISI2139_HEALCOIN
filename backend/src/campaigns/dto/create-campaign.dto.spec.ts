import { validate } from 'class-validator';
import { CampaignModelType } from '../enums/campaign-model-type.enum';
import { ValidationType } from '../enums/validation-type.enum';
import { CreateCampaignDto } from './create-campaign.dto';

describe('CreateCampaignDto', () => {
  const makeValidDto = (): CreateCampaignDto => {
    const dto = new CreateCampaignDto();
    dto.title = 'Campanha Teste';
    dto.description = 'Descricao';
    dto.targetAmount = 100;
    dto.institutionId = '11111111-1111-1111-1111-111111111111';
    dto.validationType = ValidationType.AUTO_GOAL;
    dto.modelType = CampaignModelType.ALL_OR_NOTHING;
    dto.minClinicalAmount = 0;
    return dto;
  };

  it('should reject negative targetAmount', async () => {
    const dto = makeValidDto();
    dto.targetAmount = -10;

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'targetAmount')).toBe(
      true,
    );
  });

  it('should reject negative minClinicalAmount', async () => {
    const dto = makeValidDto();
    dto.minClinicalAmount = -1;

    const errors = await validate(dto);

    expect(
      errors.some((error) => error.property === 'minClinicalAmount'),
    ).toBe(true);
  });
});
