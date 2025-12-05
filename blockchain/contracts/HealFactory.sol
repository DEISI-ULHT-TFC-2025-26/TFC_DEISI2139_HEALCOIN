// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/proxy/Clones.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./HealProject.sol";

contract HealFactory is Ownable {
    address public immutable implementation;
    address[] public allProjects;

    event ProjectCreated(address indexed projectAddress, string patientId);

    constructor(address _implementation) Ownable(msg.sender) {
        implementation = _implementation;
    }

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

    function getProjects() external view returns (address[] memory) {
        return allProjects;
    }
}
