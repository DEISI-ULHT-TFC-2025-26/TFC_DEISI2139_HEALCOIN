import { validate } from 'class-validator';
import { CreateDepositDto } from './create-deposit.dto';

describe('CreateDepositDto', () => {
  it('should reject negative fiatAmount', async () => {
    const dto = new CreateDepositDto();
    dto.fiatAmount = -50;

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'fiatAmount')).toBe(true);
  });
});
