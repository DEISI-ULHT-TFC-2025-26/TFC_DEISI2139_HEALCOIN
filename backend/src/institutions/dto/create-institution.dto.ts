export class CreateInstitutionDto {
  name: string;
  email: string;
  password: string;
  fiscalId: string;
  country: string;
  address: string;
  phone?: string;
  mobile?: string;
  district?: string;
  county?: string;
  zipCode?: string;
}
