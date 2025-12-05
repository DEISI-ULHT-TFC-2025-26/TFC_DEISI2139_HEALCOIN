// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract HealProject is Ownable, Initializable {
    string public patientId;
    string public treatmentType;
    uint256 public fundingGoal;

    event DonationReceived(address indexed donor, uint256 amount);
    event FundsWithdrawn(address indexed token, address indexed to, uint256 amount);

    constructor() Ownable(msg.sender) {
        _disableInitializers();
    }

    function initialize(
        string memory _patientId,
        string memory _treatmentType,
        uint256 _fundingGoal,
        address _admin
    ) public initializer {
        _transferOwnership(_admin);
        patientId = _patientId;
        treatmentType = _treatmentType;
        fundingGoal = _fundingGoal;
    }

    // Função para levantar tokens (para fazer Burn ou pagar)
    function withdrawToken(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).transfer(owner(), _amount);
        emit FundsWithdrawn(_token, owner(), _amount);
    }
}
