import { ethers, network } from "hardhat";
import { getDeploymentAddress, saveDeploymentAddress } from "./deployment-state";

async function main() {
    const networkName = network.name;
    const existingTokenAddress = getDeploymentAddress(networkName, "HealToken");

    if (existingTokenAddress) {
        console.log(`HealToken already deployed on ${networkName}: ${existingTokenAddress}`);
        return;
    }

    const [deployer] = await ethers.getSigners();
    console.log("Deploying HealToken with the account:", deployer.address);

    const healTokenFactory = await ethers.getContractFactory("HealToken");
    const healToken = await healTokenFactory.deploy(deployer.address, deployer.address);
    await healToken.waitForDeployment();

    const tokenAddress = await healToken.getAddress();
    saveDeploymentAddress(networkName, "HealToken", tokenAddress);

    console.log(`HealToken deployed to: ${tokenAddress}`);
    console.log(`Saved to deployments.json under network: ${networkName}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
