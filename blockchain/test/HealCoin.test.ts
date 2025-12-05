import { expect } from "chai";
import { ethers } from "hardhat"; // Na v2, isto funciona sempre!

describe("Ecossistema HEALCOIN", function () {
  async function deployFixture() {
    const [admin, doador] = await ethers.getSigners();

    // 1. Deploy Token
    const HealToken = await ethers.getContractFactory("HealToken");
    const healToken = await HealToken.deploy(admin.address, admin.address);
    await healToken.waitForDeployment();

    // 2. Deploy Lógica Mestre
    const HealProject = await ethers.getContractFactory("HealProject");
    const projectImplementation = await HealProject.deploy();
    await projectImplementation.waitForDeployment();

    // 3. Deploy Fábrica
    const HealFactory = await ethers.getContractFactory("HealFactory");
    const healFactory = await HealFactory.deploy(await projectImplementation.getAddress());
    await healFactory.waitForDeployment();

    return { healToken, healFactory, admin, doador };
  }

  it("Deve executar o ciclo completo (Criar -> Mint -> Doar -> Levantar)", async function () {
    const { healToken, healFactory, admin, doador } = await deployFixture();

    // A. Criar Projeto
    await healFactory.createProject("PT-001", "Tratamento X", ethers.parseEther("1000"));
    const projectAddress = (await healFactory.getProjects())[0];

    // B. Mintar (Backend simula entrada de Euros)
    await healToken.mint(doador.address, ethers.parseEther("100"));
    expect(await healToken.balanceOf(doador.address)).to.equal(ethers.parseEther("100"));

    // C. Doar (Doador envia para o projeto)
    await healToken.connect(doador).transfer(projectAddress, ethers.parseEther("100"));
    expect(await healToken.balanceOf(projectAddress)).to.equal(ethers.parseEther("100"));

    // D. Levantar (Admin retira para queimar)
    const projectContract = await ethers.getContractAt("HealProject", projectAddress);
    await projectContract.withdrawToken(await healToken.getAddress(), ethers.parseEther("100"));

    // Verificar se voltou ao Admin
    expect(await healToken.balanceOf(admin.address)).to.equal(ethers.parseEther("100"));
  });
});
