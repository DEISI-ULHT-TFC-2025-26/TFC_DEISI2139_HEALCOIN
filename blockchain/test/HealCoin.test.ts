import { expect } from "chai";
import { ethers } from "hardhat";

describe("HEALCOIN Ecosystem", function () {
  async function deployFixture() {
    const [admin, donor] = await ethers.getSigners();

    // 1. Deploy HealToken (ERC-20)
    const HealToken = await ethers.getContractFactory("HealToken");
    const healToken = await HealToken.deploy(admin.address, admin.address);
    await healToken.waitForDeployment();

    // 2. Deploy Master Logic Contract (HealProject Implementation)
    const HealProject = await ethers.getContractFactory("HealProject");
    const projectImplementation = await HealProject.deploy();
    await projectImplementation.waitForDeployment();

    // 3. Deploy Factory Contract (HealFactory)
    const HealFactory = await ethers.getContractFactory("HealFactory");
    const healFactory = await HealFactory.deploy(await projectImplementation.getAddress());
    await healFactory.waitForDeployment();

    return { healToken, healFactory, admin, donor };
  }

  it("Should execute complete cycle (Create -> Mint -> Donate -> Withdraw)", async function () {
    const { healToken, healFactory, admin, donor } = await deployFixture();

    // A. Create Project
    await healFactory.createProject("PT-001", "Treatment X", ethers.parseEther("1000"));
    const projectAddress = (await healFactory.getProjects())[0];

    // B. Mint tokens (Backend simulates fiat-to-crypto conversion)
    await healToken.mint(donor.address, ethers.parseEther("100"));
    expect(await healToken.balanceOf(donor.address)).to.equal(ethers.parseEther("100"));

    // C. Donate (Donor sends tokens to the project)
    const projectContract = await ethers.getContractAt("HealProject", projectAddress);
    await healToken.connect(donor).approve(projectAddress, ethers.parseEther("100"));
    await projectContract.connect(donor).donate(await healToken.getAddress(), ethers.parseEther("100"));
    expect(await healToken.balanceOf(projectAddress)).to.equal(ethers.parseEther("100"));

    // D. Withdraw (Admin retrieves funds to burn)
    await projectContract.withdrawToken(await healToken.getAddress(), ethers.parseEther("100"));

    // Verify funds returned to Admin
    expect(await healToken.balanceOf(admin.address)).to.equal(ethers.parseEther("100"));
  });
});
