import { ethers } from "hardhat";

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    // 1. Deploy HealToken (The platform currency)
    const HealToken = await ethers.getContractFactory("HealToken");
    // Constructor requires (defaultAdmin, minter). Using deployer for both.
    const healToken = await HealToken.deploy(deployer.address, deployer.address);
    await healToken.waitForDeployment();

    const tokenAddress = await healToken.getAddress();
    console.log("HealToken deployed to:", tokenAddress);

    // 2. Deploy Master Logic Contract (HealProject)
    const HealProject = await ethers.getContractFactory("HealProject");
    const healProject = await HealProject.deploy();
    await healProject.waitForDeployment();

    const projectAddress = await healProject.getAddress();
    console.log("HealProject (Master) deployed to:", projectAddress);

    // 3. Deploy Factory (For cloning campaigns)
    const HealFactory = await ethers.getContractFactory("HealFactory");
    const healFactory = await HealFactory.deploy(projectAddress);
    await healFactory.waitForDeployment();

    const factoryAddress = await healFactory.getAddress();
    console.log("HealFactory deployed to:", factoryAddress);

    // Output addresses for Backend configuration
    console.log("\n--- COPY THESE ADDRESSES TO YOUR BACKEND .ENV ---");
    console.log("HEAL_TOKEN_ADDRESS=" + tokenAddress);
    console.log("FACTORY_CONTRACT_ADDRESS=" + factoryAddress);
    console.log("-------------------------------------------------");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});