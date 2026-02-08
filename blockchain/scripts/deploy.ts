import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Deploy Logic Contract (HealProject)
  const HealProject = await ethers.getContractFactory("HealProject");
  const healProject = await HealProject.deploy();
  await healProject.waitForDeployment();

  const projectAddress = await healProject.getAddress();
  console.log("HealProject (Master) deployed to:", projectAddress);

  // Deploy Factory
  const HealFactory = await ethers.getContractFactory("HealFactory");
  const healFactory = await HealFactory.deploy(projectAddress);
  await healFactory.waitForDeployment();

  const factoryAddress = await healFactory.getAddress();
  console.log("HealFactory deployed to:", factoryAddress);

  console.log("\nCOPY THIS ADDRESS TO BACKEND .ENV:");
  console.log("FACTORY_CONTRACT_ADDRESS=" + factoryAddress);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
