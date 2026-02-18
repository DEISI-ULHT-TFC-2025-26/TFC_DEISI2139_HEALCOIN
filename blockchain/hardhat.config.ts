import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: "0.8.20", // Compatible with OpenZeppelin v5
  networks: {
    hardhat: {
      chainId: 31337,
    },
  },
};

export default config;
