import { ethers, network } from "hardhat";
import { getDeploymentAddress, saveDeploymentAddress } from "./deployment-state";

async function main() {
    const networkName = network.name;
    const existingProjectAddress = getDeploymentAddress(networkName, "HealProject");

    if (existingProjectAddress) {
        console.log(`HealProject already deployed on ${networkName}: ${existingProjectAddress}`);
        return;
    }

    const [deployer] = await ethers.getSigners();
    console.log("Deploying HealProject with the account:", deployer.address);

    const healProjectFactory = await ethers.getContractFactory("HealProject");
    const healProject = await healProjectFactory.deploy();
    await healProject.waitForDeployment();

    const projectAddress = await healProject.getAddress();
    saveDeploymentAddress(networkName, "HealProject", projectAddress);

    console.log(`HealProject deployed to: ${projectAddress}`);
    console.log(`Saved to deployments.json under network: ${networkName}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
