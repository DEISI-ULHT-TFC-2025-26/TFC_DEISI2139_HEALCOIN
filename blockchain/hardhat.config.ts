import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config({ path: '../.env' });

const config: HardhatUserConfig = {
  solidity: "0.8.20", // Compatible with OpenZeppelin v5
  networks: {
    hardhat: {
      chainId: 31337,
    },
    amoy: {
      url: process.env.BLOCKCHAIN_RPC_URL || "",
      accounts: process.env.ADMIN_PRIVATE_KEY ? [process.env.ADMIN_PRIVATE_KEY] : [],
      chainId: 80002,
    },
  },
};

export default config;
