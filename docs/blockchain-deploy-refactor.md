# HealCoin - Refatoracao do Deploy Blockchain (Estado Implementado)

Data: 2026-04-11
Estado: Implementado
Escopo: Blockchain (Hardhat/Solidity), scripts de deploy, persistencia local

Objetivo do documento: registar a segregacao do deploy monolitico em scripts sequenciais e independentes, com persistencia local de enderecos por rede.

## 1) Objetivo Implementado

O deploy da camada blockchain foi separado em passos independentes para reduzir impacto de falhas de rede, gas ou interrupcoes durante a execucao.

O fluxo atual permite:
- executar cada contrato separadamente;
- retomar o deploy a partir do passo que falhou;
- evitar redeploy de contratos ja guardados em estado local;
- injetar o endereco do HealProject na factory a partir de memoria persistida.

## 2) Estrutura de Scripts

Os scripts vivem em `blockchain/scripts/` e seguem ordem numerada:

1. `01_deploy_token.ts`
   - Lanca `HealToken`.
   - Grava o endereco em `deployments.json`.

2. `02_deploy_project.ts`
   - Lanca `HealProject`.
   - Grava o endereco em `deployments.json`.

3. `03_deploy_factory.ts`
   - Le o endereco de `HealProject` a partir de `deployments.json`.
   - Lanca `HealFactory` com o endereco do master implementation.
   - Grava o endereco em `deployments.json`.

4. `04_show_deployments.ts`
   - Mostra o estado atual guardado em `deployments.json`.

## 3) Memoria de Deploy Implementada

Foi criada uma camada utilitaria simples em TypeScript para leitura e escrita de estado local:
- ficheiro: `blockchain/deployments.json`
- modulo: `blockchain/scripts/deployment-state.ts`

Formato base do estado:

```json
{
  "hardhat": {
    "HealToken": "0x...",
    "HealProject": "0x...",
    "HealFactory": "0x..."
  },
  "amoy": {
    "HealToken": "0x...",
    "HealProject": "0x...",
    "HealFactory": "0x..."
  }
}
```

## 4) Comandos Disponiveis

Foram adicionados atalhos explicitos por ambiente em `blockchain/package.json`:

### Local
- `npm run deploy:token:local`
- `npm run deploy:project:local`
- `npm run deploy:factory:local`
- `npm run deploy:all:local`

### Amoy
- `npm run deploy:token:amoy`
- `npm run deploy:project:amoy`
- `npm run deploy:factory:amoy`
- `npm run deploy:all:amoy`

### Inspecao
- `npm run deploy:show`

## 5) Comportamento Idempotente

Cada script verifica primeiro se o contrato ja existe em `deployments.json` para a rede atual.

Se o endereco ja estiver guardado:
- o script nao redeploya o contrato;
- a execucao termina de forma limpa;
- o fluxo pode ser retomado do passo seguinte.

Isto permite reexecucao segura sem duplicar contratos ja existentes na blockchain.

## 6) Integracao com a Factory

O script da factory depende do endereco do `HealProject` guardado na memoria local.

Se o endereco nao existir ainda para a rede atual:
- o script falha com mensagem explicita;
- o operador deve executar primeiro `02_deploy_project.ts`.

## 7) Regras Operacionais

- O deploy local usa a rede `hardhat`.
- O deploy em testnet usa a rede `amoy`.
- `deployments.json` e ignorado no Git para evitar commitar enderecos de ambiente.
- A documentacao de apoio foi alinhada com o novo fluxo de scripts sequenciais.

## 8) Verificacao

Validacao executada:
- `npx hardhat compile`

Resultado:
- compilacao sem erros;
- scripts TypeScript sem erros estaticos reportados.

---

Este documento representa o estado atual implementado do processo de deploy blockchain em 2026-04-11.
