import { ethers, network } from "hardhat";
import { getDeploymentAddress, saveDeploymentAddress } from "./deployment-state";

async function main() {
    const networkName = network.name;
    const existingFactoryAddress = getDeploymentAddress(networkName, "HealFactory");

    if (existingFactoryAddress) {
        console.log(`HealFactory already deployed on ${networkName}: ${existingFactoryAddress}`);
        return;
    }

    const projectAddress = getDeploymentAddress(networkName, "HealProject");

    if (!projectAddress) {
        throw new Error(`Missing HealProject deployment for network ${networkName}. Run 02_deploy_project.ts first.`);
    }

    const [deployer] = await ethers.getSigners();
    console.log("Deploying HealFactory with the account:", deployer.address);
    console.log("Using HealProject implementation:", projectAddress);

    const healFactoryFactory = await ethers.getContractFactory("HealFactory");
    const healFactory = await healFactoryFactory.deploy(projectAddress);
    await healFactory.waitForDeployment();

    const factoryAddress = await healFactory.getAddress();
    saveDeploymentAddress(networkName, "HealFactory", factoryAddress);

    console.log(`HealFactory deployed to: ${factoryAddress}`);
    console.log(`Saved to deployments.json under network: ${networkName}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
