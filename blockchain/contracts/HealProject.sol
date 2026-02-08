// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract HealProject is Ownable, Initializable {
    using SafeERC20 for IERC20;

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
        require(bytes(_patientId).length > 0, "patientId required");
        require(bytes(_treatmentType).length > 0, "treatmentType required");
        require(_fundingGoal > 0, "fundingGoal must be > 0");
        require(_admin != address(0), "admin required");

        _transferOwnership(_admin);
        patientId = _patientId;
        treatmentType = _treatmentType;
        fundingGoal = _fundingGoal;
    }

    function donate(address _token, uint256 _amount) external {
        IERC20(_token).safeTransferFrom(msg.sender, address(this), _amount);
        emit DonationReceived(msg.sender, _amount);
    }

    // Function to withdraw tokens (burn or payout)
    function withdrawToken(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).safeTransfer(owner(), _amount);
        emit FundsWithdrawn(_token, owner(), _amount);
    }
}
