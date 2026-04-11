# HealCoin Blockchain (Hardhat + Solidity)

Camada de smart contracts da plataforma HealCoin.

Estado do documento: implementado e alinhado com a camada blockchain atual (2026-03-28)
Objetivo do documento: referência operacional do serviço blockchain

## O que este serviço faz

- Define o token ERC-20 (`HealToken.sol`).
- Define contratos de campanha (`HealProject.sol`).
- Define contrato factory para criação de campanhas (`HealFactory.sol`).
- Compila contratos e gera typings em `typechain-types/`.

## Requisitos

- Node.js 20+
- npm 10+

## Execução recomendada (Local, fora do Docker)

Este serviço não é iniciado no `docker-compose` por padrão.
O fluxo recomendado é local: instalar dependências, compilar, testar e executar scripts Hardhat.

## Setup local

```bash
cd blockchain
npm install
```

## Comandos principais

```bash
# compilar contratos
npx hardhat compile

# executar testes de contrato
npx hardhat test  # testes de contrato (Hardhat)

# executar script de deploy local
npm run deploy:all:local

# executar deploy na testnet Amoy
npm run deploy:all:amoy

# executar passos individuais, se necessário
npm run deploy:token:local
npm run deploy:project:local
npm run deploy:factory:local

# ver o estado guardado em deployments.json
npm run deploy:show
```

## Estrutura principal

- `contracts/`: código Solidity.
- `scripts/`: scripts de deploy/utilitários.
- `deployments.json`: estado local com endereços já implantados por rede.
- `test/`: testes de contrato.
- `typechain-types/`: tipos TypeScript gerados.

## Integração com backend

- Endereços de contratos são lidos pelo backend via `.env` da raiz.
- Os scripts de deploy guardam os endereços em `deployments.json` na raiz de `blockchain/`.
- Variáveis comuns: `HEAL_TOKEN_ADDRESS` e `FACTORY_CONTRACT_ADDRESS`.

## Boas práticas do projeto

- Evite transferências diretas de ERC-20 para contrato de projeto sem chamada de função de negócio.
- No fluxo de doação, use `approve` no token e depois `donate()` no contrato.
- Para reembolsos, use pull pattern (`claimRefund()`).

## Troubleshooting rápido

- Erro de compilação por versão Solidity:
  - Confirme que os contratos estão em `pragma` compatível com `0.8.20`.

- Tipos desatualizados:

```bash
npx hardhat compile
```
