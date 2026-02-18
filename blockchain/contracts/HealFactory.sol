// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/proxy/Clones.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./HealProject.sol";

/**
 * @title HealFactory
 * @dev Factory contract for creating minimal clones of HealProject
 * Uses EIP-1167 (Minimal Proxy Contract) to deploy campaigns cheaply
 * Each campaign is a lightweight clone with its own state
 */
contract HealFactory is Ownable {
    address public immutable implementation;  // Master logic contract address
    address[] public allProjects;             // Array of all deployed campaign addresses

    event ProjectCreated(address indexed projectAddress, string patientId);

    /**
     * @dev Sets the implementation contract to be cloned
     * @param _implementation Address of the deployed HealProject logic contract
     */
    constructor(address _implementation) Ownable(msg.sender) {
        implementation = _implementation;
    }

    /**
     * @dev Creates a new campaign by cloning the implementation contract
     * @param _patientId Unique identifier for the patient
     * @param _treatmentType Description of the medical treatment
     * @param _fundingGoal Target amount to be raised (in wei)
     * @return instance Address of the newly created campaign contract
     * Requirements:
     * - Only the factory owner (Admin) can create campaigns
     */
    function createProject(
        string memory _patientId,
        string memory _treatmentType,
        uint256 _fundingGoal
    ) external onlyOwner returns (address instance) {
        instance = Clones.clone(implementation);
        HealProject(payable(instance)).initialize(
            _patientId,
            _treatmentType,
            _fundingGoal,
            owner()
        );

        allProjects.push(instance);
        emit ProjectCreated(instance, _patientId);
    }

    /**
     * @dev Returns all deployed campaign addresses
     * @return Array of campaign contract addresses
     */
    function getProjects() external view returns (address[] memory) {
        return allProjects;
    }
}
