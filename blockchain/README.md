# HealCoin Blockchain (Hardhat + Solidity)

Camada de smart contracts da plataforma HealCoin.

## O que este servico faz

- Define o token ERC-20 (`HealToken.sol`).
- Define contratos de campanha (`HealProject.sol`).
- Define contrato factory para criacao de campanhas (`HealFactory.sol`).
- Compila contratos e gera typings em `typechain-types/`.

## Requisitos

- Node.js 20+
- npm 10+

## Execucao recomendada

Este servico nao e iniciado no `docker-compose` por padrao. O uso normal e local para compilar, testar e fazer deploy dos contratos.

## Setup local

```bash
cd blockchain
npm install
```

## Compilar contratos

```bash
cd blockchain
npx hardhat compile
```

## Estrutura principal

- `contracts/`: codigo Solidity.
- `scripts/`: scripts de deploy/utilitarios.
- `test/`: testes de contrato.
- `typechain-types/`: tipos TypeScript gerados.

## Comandos uteis

```bash
# compilar
npx hardhat compile

# rodar testes de contrato
npx hardhat test

# executar script de deploy local
npx hardhat run scripts/deploy.ts --network hardhat
```

## Integracao com backend

- Enderecos de contratos sao lidos pelo backend via `.env` da raiz.
- Variaveis comuns: `HEAL_TOKEN_ADDRESS` e `FACTORY_CONTRACT_ADDRESS`.

## Boas praticas do projeto

- Evite transferencias diretas de ERC-20 para contrato de projeto sem chamada de funcao de negocio.
- No fluxo de doacao, use `approve` no token e depois `donate()` no contrato.
- Para reembolsos, use pull pattern (`claimRefund()`).

## Troubleshooting rapido

- Erro de compilacao por versao Solidity:
  - Confirme que os contratos estao em `pragma` compativel com `0.8.20`.

- Tipos desatualizados:

```bash
npx hardhat compile
```
