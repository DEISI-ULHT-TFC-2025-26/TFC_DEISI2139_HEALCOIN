import { listDeployments } from "./deployment-state";

function main() {
    const deployments = listDeployments();

    if (Object.keys(deployments).length === 0) {
        console.log("No deployments found in deployments.json");
        return;
    }

    console.log(JSON.stringify(deployments, null, 2));
}

main();
