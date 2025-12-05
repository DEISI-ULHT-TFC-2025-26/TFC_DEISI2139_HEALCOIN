// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

// Contrato individual de cada Campanha/Hospital
contract ProjectCampaign {
    address public factory;
    address public institutionWallet;
    string public projectName;

    // Evento para o Backend saber quando entra dinheiro
    event DonationReceived(address indexed donor, uint256 amount);

    constructor(address _institutionWallet, string memory _projectName) {
        factory = msg.sender;
        institutionWallet = _institutionWallet;
        projectName = _projectName;
    }

    // Função que permite ao contrato receber MATIC/POL nativo
    receive() external payable {
        emit DonationReceived(msg.sender, msg.value);
    }

    // Função para o Hospital levantar os fundos (simplificada para já)
    function withdraw() external {
        require(msg.sender == institutionWallet, "Apenas a instituicao pode levantar");
        payable(institutionWallet).transfer(address(this).balance);
    }
}

// A FÁBRICA PRINCIPAL
contract ProjectFactory is Ownable {
    // Lista de todos os projetos criados
    address[] public deployedProjects;

    event ProjectCreated(address indexed projectAddress, string name, address institution);

    constructor() Ownable(msg.sender) {}

    // Função chamada pelo Backend para criar nova campanha
    function createProject(address _institutionWallet, string memory _projectName) external onlyOwner {
        ProjectCampaign newProject = new ProjectCampaign(_institutionWallet, _projectName);
        deployedProjects.push(address(newProject));

        emit ProjectCreated(address(newProject), _projectName, _institutionWallet);
    }

    function getProjects() external view returns (address[] memory) {
        return deployedProjects;
    }
}
