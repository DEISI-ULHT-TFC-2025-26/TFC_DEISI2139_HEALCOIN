import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isNif', async: false })
export class IsNifConstraint implements ValidatorConstraintInterface {
  validate(nif: string, args: ValidationArguments) {
    if (typeof nif !== 'string') return false;

    const object = args.object as any;
    // Se o país não for Portugal, assumimos que não usamos esta validação estrita de NIF
    // (ou poderíamos adicionar validações para outros países no futuro)
    if (object.country && object.country !== 'PT') {
      return true;
    }

    const validationSets = {
      one: ['1', '2', '3', '5', '6', '8'],
      two: ['45', '70', '71', '72', '74', '75', '77', '79', '90', '91', '98', '99'],
    };

    if (nif.length !== 9) return false;
    
    if (
      !validationSets.one.includes(nif.substring(0, 1)) &&
      !validationSets.two.includes(nif.substring(0, 2))
    ) {
      return false;
    }

    const nifNumbers = nif.split('').map((c) => Number.parseInt(c));
    const total =
      nifNumbers[0] * 9 +
      nifNumbers[1] * 8 +
      nifNumbers[2] * 7 +
      nifNumbers[3] * 6 +
      nifNumbers[4] * 5 +
      nifNumbers[5] * 4 +
      nifNumbers[6] * 3 +
      nifNumbers[7] * 2;
      
    const modulo11 = Number(total) % 11;
    const checkDigit = modulo11 < 2 ? 0 : 11 - modulo11;
    
    return checkDigit === Number(nif[8]);
  }

  defaultMessage(args: ValidationArguments) {
    return 'O número de identificação fiscal (NIF) fornecido não é válido.';
  }
}

export function IsNif(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsNifConstraint,
    });
  };
}
