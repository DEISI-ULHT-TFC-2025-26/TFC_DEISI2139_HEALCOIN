import { Contract } from 'ethers';
import * as HealTokenABI from '../shared/abis/heal-token.abi.json';

export const FACTORY_ABI = [
  'function createProject(string _patientId, string _treatmentType, uint256 _fundingGoal) external returns (address)',
  'event ProjectCreated(address indexed projectAddress, string patientId)',
];

export const PROJECT_ABI = [
  'function donate(address _token, uint256 _amount) external',
  'function withdrawToken(address _token, uint256 _amount) external',
  'function cancelCampaign() external',
];

export function getHealTokenAbi(): Contract['interface']['fragments'] | any {
  return HealTokenABI.abi ? HealTokenABI.abi : HealTokenABI;
}
