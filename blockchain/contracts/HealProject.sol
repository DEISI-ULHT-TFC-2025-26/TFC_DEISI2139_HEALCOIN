// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title HealProject
 * @dev Individual campaign contract for medical fundraising
 * Uses minimal clone pattern (EIP-1167) for gas-efficient deployment
 * Each instance represents a specific treatment campaign
 */
contract HealProject is Ownable, Initializable {
    using SafeERC20 for IERC20;

    string public patientId;      // Unique identifier for the patient
    string public treatmentType;  // Description of the medical treatment
    uint256 public fundingGoal;   // Target amount to be raised (in wei)

    event DonationReceived(address indexed donor, uint256 amount);
    event FundsWithdrawn(address indexed token, address indexed to, uint256 amount);

    /**
     * @dev Constructor disables initializers to prevent implementation contract misuse
     */
    constructor() Ownable(msg.sender) {
        _disableInitializers();
    }

    /**
     * @dev Initializes a new cloned campaign instance
     * @param _patientId Unique identifier for the patient
     * @param _treatmentType Description of the medical treatment
     * @param _fundingGoal Target amount to be raised (in wei)
     * @param _admin Address that will own and manage this campaign
     * Requirements:
     * - Can only be called once per clone
     * - All parameters must be valid (non-empty strings, positive goal)
     */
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

    /**
     * @dev Allows users to donate ERC-20 tokens to this campaign
     * @param _token Address of the ERC-20 token contract
     * @param _amount Amount of tokens to donate (in wei)
     * Requirements:
     * - Caller must have approved this contract to spend their tokens
     */
    function donate(address _token, uint256 _amount) external {
        IERC20(_token).safeTransferFrom(msg.sender, address(this), _amount);
        emit DonationReceived(msg.sender, _amount);
    }

    /**
     * @dev Withdraws tokens from the campaign to the owner
     * @param _token Address of the ERC-20 token contract
     * @param _amount Amount of tokens to withdraw (in wei)
     * Requirements:
     * - Only the campaign owner can call this function
     * - Used to transfer funds to beneficiary institution or burn tokens
     */
    function withdrawToken(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).safeTransfer(owner(), _amount);
        emit FundsWithdrawn(_token, owner(), _amount);
    }
}
