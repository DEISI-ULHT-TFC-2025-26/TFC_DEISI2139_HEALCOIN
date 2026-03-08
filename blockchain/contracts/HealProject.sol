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
    bool public isCancelled;      // True when campaign is aborted and refunds are enabled
    address public donationToken; // Single token accepted by this campaign (set on first donation)

    mapping(address => uint256) public donations; // Donor address => total donated amount

    event DonationReceived(address indexed donor, uint256 amount);
    event FundsWithdrawn(address indexed token, address indexed to, uint256 amount);
    event CampaignCancelled();
    event RefundClaimed(address indexed donor, uint256 amount);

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
        isCancelled = false;
    }

    /**
     * @dev Allows users to donate ERC-20 tokens to this campaign
     * @param _token Address of the ERC-20 token contract
     * @param _amount Amount of tokens to donate (in wei)
     * Requirements:
     * - Caller must have approved this contract to spend their tokens
     */
    function donate(address _token, uint256 _amount) external {
        require(!isCancelled, "campaign cancelled");
        require(_token != address(0), "token required");
        require(_amount > 0, "amount must be > 0");

        if (donationToken == address(0)) {
            donationToken = _token;
        } else {
            require(_token == donationToken, "unsupported token");
        }

        IERC20(_token).safeTransferFrom(msg.sender, address(this), _amount);
        donations[msg.sender] += _amount;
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
        require(!isCancelled, "campaign cancelled");
        IERC20(_token).safeTransfer(owner(), _amount);
        emit FundsWithdrawn(_token, owner(), _amount);
    }

    /**
     * @dev Cancels campaign and enables pull-based refunds for donors.
     * Requirements:
     * - Only owner can cancel
     * - Campaign cannot be already cancelled
     */
    function cancelCampaign() external onlyOwner {
        require(!isCancelled, "campaign already cancelled");
        isCancelled = true;
        emit CampaignCancelled();
    }

    /**
     * @dev Donor claims their own refund after campaign cancellation.
     * Uses CEI pattern to prevent reentrancy on external transfer.
     */
    function claimRefund() external {
        require(isCancelled, "campaign not cancelled");
        require(donationToken != address(0), "token not configured");

        uint256 amount = donations[msg.sender];
        require(amount > 0, "no refundable balance");

        // Effects
        donations[msg.sender] = 0;

        // Interaction
        IERC20(donationToken).safeTransfer(msg.sender, amount);

        emit RefundClaimed(msg.sender, amount);
    }
}
