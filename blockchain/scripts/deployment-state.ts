import * as fs from "fs";
import * as path from "path";

export type DeploymentContractName = "HealToken" | "HealProject" | "HealFactory";

export type NetworkDeployments = Partial<Record<DeploymentContractName, string>>;

export type DeploymentsFile = Record<string, NetworkDeployments>;

const deploymentsFilePath = path.resolve(__dirname, "..", "deployments.json");

function readDeploymentsFile(): DeploymentsFile {
    if (!fs.existsSync(deploymentsFilePath)) {
        return {};
    }

    const rawContent = fs.readFileSync(deploymentsFilePath, "utf8");

    if (!rawContent.trim()) {
        return {};
    }

    try {
        return JSON.parse(rawContent) as DeploymentsFile;
    } catch {
        throw new Error(`Invalid deployments.json file at ${deploymentsFilePath}`);
    }
}

export function listDeployments(): DeploymentsFile {
    return readDeploymentsFile();
}

function writeDeploymentsFile(deployments: DeploymentsFile): void {
    fs.writeFileSync(deploymentsFilePath, `${JSON.stringify(deployments, null, 2)}\n`, "utf8");
}

export function getDeploymentAddress(networkName: string, contractName: DeploymentContractName): string | undefined {
    return readDeploymentsFile()[networkName]?.[contractName];
}

export function saveDeploymentAddress(
    networkName: string,
    contractName: DeploymentContractName,
    address: string,
): string {
    const deployments = readDeploymentsFile();
    const networkDeployments = deployments[networkName] ?? {};

    deployments[networkName] = {
        ...networkDeployments,
        [contractName]: address,
    };

    writeDeploymentsFile(deployments);
    return address;
}
