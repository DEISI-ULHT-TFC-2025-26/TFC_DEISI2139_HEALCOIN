import { IsNotEmpty, IsString } from 'class-validator';

export class SubmitCampaignDocsDto {
  @IsNotEmpty()
  @IsString()
  bundleHash: string;

  @IsNotEmpty()
  @IsString()
  storageProvider: string;

  @IsNotEmpty()
  @IsString()
  storageRef: string;
}
