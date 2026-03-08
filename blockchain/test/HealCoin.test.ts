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

  it("Should allow pull-based refund after cancellation", async function () {
    const { healToken, healFactory, donor } = await deployFixture();

    await healFactory.createProject("PT-002", "Treatment Y", ethers.parseEther("500"));
    const projectAddress = (await healFactory.getProjects())[0];
    const projectContract = await ethers.getContractAt("HealProject", projectAddress);

    await healToken.mint(donor.address, ethers.parseEther("40"));

    await healToken.connect(donor).approve(projectAddress, ethers.parseEther("40"));
    await projectContract.connect(donor).donate(await healToken.getAddress(), ethers.parseEther("40"));

    expect(await projectContract.donations(donor.address)).to.equal(ethers.parseEther("40"));
    expect(await healToken.balanceOf(projectAddress)).to.equal(ethers.parseEther("40"));

    await expect(projectContract.cancelCampaign())
      .to.emit(projectContract, "CampaignCancelled");

    await expect(projectContract.withdrawToken(await healToken.getAddress(), ethers.parseEther("1")))
      .to.be.revertedWith("campaign cancelled");

    await expect(projectContract.connect(donor).claimRefund())
      .to.emit(projectContract, "RefundClaimed")
      .withArgs(donor.address, ethers.parseEther("40"));

    expect(await projectContract.donations(donor.address)).to.equal(0);
    expect(await healToken.balanceOf(donor.address)).to.equal(ethers.parseEther("40"));
    expect(await healToken.balanceOf(projectAddress)).to.equal(0);
  });

  it("Should block donations once campaign is cancelled", async function () {
    const { healToken, healFactory, donor } = await deployFixture();

    await healFactory.createProject("PT-003", "Treatment Z", ethers.parseEther("250"));
    const projectAddress = (await healFactory.getProjects())[0];
    const projectContract = await ethers.getContractAt("HealProject", projectAddress);

    await healToken.mint(donor.address, ethers.parseEther("10"));
    await healToken.connect(donor).approve(projectAddress, ethers.parseEther("10"));

    await projectContract.cancelCampaign();

    await expect(
      projectContract.connect(donor).donate(await healToken.getAddress(), ethers.parseEther("10")),
    ).to.be.revertedWith("campaign cancelled");
  });
});
