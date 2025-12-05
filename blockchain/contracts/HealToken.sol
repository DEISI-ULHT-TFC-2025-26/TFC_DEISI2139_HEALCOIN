// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract HealToken is ERC20, Ownable {
    // Definimos o Supply Máximo como constante para leitura fácil
    // 21 Milhões (igual ao Bitcoin, como referido no projeto)
    uint256 public constant MAX_SUPPLY = 21_000_000 * 10**18;

    constructor() ERC20("HEALCOIN", "HEAL") Ownable(msg.sender) {
        // Ao fazer deploy, criamos todos os tokens e enviamos para a carteira que fez o deploy
        // (A carteira da Hotsmile Lda)
        _mint(msg.sender, MAX_SUPPLY);
    }
}
