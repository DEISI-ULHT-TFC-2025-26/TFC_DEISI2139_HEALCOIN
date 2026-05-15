# HealCoin - Blockchain Service Refactor (Estado Implementado)

Data: 2026-05-15
Estado: Implementado
Escopo: Backend (NestJS), modulo blockchain, servicos de integracao on-chain

Objetivo do documento: registar a refatoracao aplicada para reduzir acoplamento, melhorar coesao e remover duplicacao na camada blockchain, mantendo compatibilidade funcional com os modulos consumidores.

## 1) Contexto

A implementacao atual da camada blockchain funciona, mas concentra multiplas responsabilidades num unico servico e repete inicializacao de contratos/configuracao entre servicos.

Pontos-alvo desta implementacao:
1. Separar responsabilidades do BlockchainService (SRP/SOLID).
2. Centralizar criacao de contratos e configuracao compartilhada (DRY + melhor aplicacao de pattern de Factory/Provider).

## 2) Objetivos da Refatoracao

1. Manter a mesma API publica usada pelos modulos de dominio (campaigns, donations, deposits, etc.).
2. Preservar regras atuais: create campaign, donate (approve + donate), release funds, cancel campaign, sponsorship de gas.
3. Reduzir complexidade interna e risco de regressao futura.
4. Melhorar testabilidade isolando fluxos por caso de uso.

## 3) Fora de Escopo

1. Alterar comportamento funcional de negocio.
2. Mudar schema de base de dados nesta iteracao.
3. Alterar contratos Solidity.
4. Refatorar frontend.

## 4) Estado Atual (Resumo)

Problemas de arquitetura observados:
1. Um servico concentra multiplas responsabilidades de casos de uso blockchain.
2. Setup de provider/wallet/contract/ABI aparece distribuido em mais de um servico.
3. Regras de erro e validacao de entradas podem evoluir de forma inconsistente se continuarem acopladas.

## 5) Solucao Implementada

### 5.1 Nova organizacao por responsabilidade

Criar servicos focados por caso de uso:
1. CampaignLifecycleChainService
   - createCampaignOnChain
   - releaseCampaignFunds
   - cancelCampaignOnChain
2. DonationChainService
   - donateHealCoins
   - validacoes de amount/address
   - fluxo approve + donate
3. GasSponsorshipService
   - ensureGasBalanceForDonation
   - cooldown, limite diario, top-up, persistencia de estado

Compatibilidade aplicada:
- BlockchainService foi mantido como facade fina, preservando a API publica usada por CampaignsService e DonationsService.

### 5.2 Centralizacao de setup on-chain

Introduzir um provider/factory interno para instancias de contrato:
1. BlockchainContractFactory
   - getFactoryWriteContract()
   - getHealTokenReadContract()
   - getHealTokenWriteContract()
   - getProjectWriteContract(projectAddress)
2. Responsavel por:
   - resolver ABI de forma unica
   - usar provider/wallet compartilhados
   - validar enderecos basicos

Resultado implementado:
- reducao do wiring repetido nos servicos scanner/writer/core via factory central.

### 5.3 Tratamento de erro padronizado

Criar mapper utilitario de erros blockchain para excecoes HTTP:
1. BlockchainErrorMapper
2. Regras atuais preservadas:
   - insufficient funds -> BadRequestException com mensagem de gas
   - campaign cancelled -> ConflictException
   - unsupported token -> BadRequestException
   - amount must be > 0 -> BadRequestException

## 6) Fases Executadas

### Fase 1 - Preparacao sem alterar comportamento (concluida)

1. Criar BlockchainContractFactory e manter BlockchainConfigService como fonte de configuracao.
2. Extrair helper de erro (BlockchainErrorMapper).
3. Modulo core atualizado para exportar BlockchainContractFactory.

### Fase 2 - Extracao por casos de uso (concluida)

1. Extrair DonationChainService.
2. Extrair GasSponsorshipService.
3. Extrair CampaignLifecycleChainService.
4. Manter BlockchainService como facade de compatibilidade (delegacao simples).

### Fase 3 - Limpeza e consolidacao (concluida)

1. Remover codigo duplicado de setup de contratos em scanner/writer quando aplicavel.
2. Reforcar nomes e fronteiras de modulo para leitura arquitetural.
3. Atualizar testes unitarios para refletir a nova fronteira de responsabilidades.

## 7) Impacto Tecnico Observado

1. SOLID
   - SRP: cada servico com uma responsabilidade clara.
   - DIP: consumidores dependem de interfaces/facades estaveis.
2. DRY
   - setup de contrato e ABI em ponto unico.
3. Design Patterns
   - Factory/Provider para criar contratos.
   - Facade transitoria para manter compatibilidade.
4. Escalabilidade de manutencao
   - onboarding mais simples.
   - mudancas isoladas por fluxo.

## 8) Impacto por Endpoint (Sem Breaking Change)

Impacto funcional observado nos endpoints que dependem da camada blockchain:

1. Criacao de campanha
   - Fluxo: `CampaignsService.create` -> `BlockchainService.createCampaignOnBlockchain`.
   - Efeito da refatoracao: chamada continua identica para o dominio; execucao delegada internamente para `CampaignLifecycleChainService`.
   - Resultado: sem alteracao de contrato de API e sem alteracao de payload/resposta.

2. Doacao de tokens para campanha
   - Fluxo: `DonationsService.create` -> `BlockchainService.donateHealCoins`.
   - Efeito da refatoracao: sponsorship de gas e logica approve + donate foram movidos para servicos dedicados (`GasSponsorshipService` e `DonationChainService`).
   - Resultado: mesmas validacoes de negocio expostas ao endpoint e mesmas mensagens de erro relevantes.

3. Liberacao de fundos de campanha
   - Fluxo: ciclo de validacao em `CampaignsService` -> `BlockchainService.releaseCampaignFunds`.
   - Efeito da refatoracao: operacao delegada para `CampaignLifecycleChainService` com setup de contratos centralizado.
   - Resultado: sem alteracao de comportamento esperado para transicao de estado e auditoria associada.

4. Cancelamento de campanha para reembolso (pull pattern)
   - Fluxo: ciclo de validacao em `CampaignsService` -> `BlockchainService.cancelCampaignOnChain`.
   - Efeito da refatoracao: delegacao interna para `CampaignLifecycleChainService`.
   - Resultado: sem breaking change no endpoint; sem alteracao no modelo de reembolso on-chain (claim por doador).

5. Fluxos administrativos de mint/top-up
   - Fluxo: `DepositsService.approveTopUp` -> `BlockchainWriterService.mintHealCoins`.
   - Efeito da refatoracao: `BlockchainWriterService` passou a reutilizar `BlockchainContractFactory`.
   - Resultado: endpoint administrativo mantido, com menor duplicacao de setup blockchain.

## 9) Ficheiros Alterados

Novos ficheiros:
1. `backend/src/blockchain/blockchain-contracts.ts`
2. `backend/src/blockchain/blockchain-contract.factory.ts`
3. `backend/src/blockchain/blockchain-error.mapper.ts`
4. `backend/src/blockchain/gas-sponsorship.service.ts`
5. `backend/src/blockchain/donation-chain.service.ts`
6. `backend/src/blockchain/campaign-lifecycle-chain.service.ts`
7. `backend/src/blockchain/gas-sponsorship.service.spec.ts`

Ficheiros atualizados:
1. `backend/src/blockchain/blockchain-core.module.ts`
2. `backend/src/blockchain/blockchain.module.ts`
3. `backend/src/blockchain/blockchain.service.ts`
4. `backend/src/blockchain/blockchain.service.spec.ts`
5. `backend/src/blockchain-writer/blockchain-writer.service.ts`
6. `backend/src/blockchain-scanner/blockchain-scanner.service.ts`
7. `backend/src/blockchain-scanner/blockchain-scanner.module.ts`

## 10) Riscos e Mitigacoes

1. Risco: regressao em fluxos de doacao.
   Mitigacao: manter facade + testes de fluxo approve/donate + gas sponsorship.
2. Risco: mudanca de dependencia entre modulos Nest.
   Mitigacao: refatoracao incremental por fase e validacao de build a cada passo.
3. Risco: divergencia de mensagens de erro.
   Mitigacao: mapper unico com asserts de mensagem em testes.

## 11) Criterios de Aceite

1. Sem quebra de contrato dos endpoints atuais.
2. Fluxos create, donate, release, cancel e sponsorship operacionais.
3. Reducao visivel de responsabilidades no servico principal.
4. Setup de contratos centralizado e reutilizado.
5. Testes unitarios focados a passar.

## 12) Validacao Executada

1. Backend build executado:
   - npm run build
2. Testes unitarios focados executados:
   - npm test -- blockchain.service.spec.ts gas-sponsorship.service.spec.ts

Resultado:
1. Build sem erros.
2. 2 suites de teste a passar.
3. 8 testes a passar.

Nota operacional:
- Os testes e2e completos nao foram executados nesta iteracao para manter foco na refatoracao da camada blockchain.

## 13) Decisoes Finais

1. Mantida facade de compatibilidade em BlockchainService para evitar breaking change nos consumidores atuais.
2. Sponsorship de gas foi extraido para servico dedicado com repositorio e regras preservadas.
3. Scanner e writer passaram a reutilizar factory central para setup de contratos/provider.
4. Erros de doacao on-chain foram padronizados em mapper unico.

---

Este documento representa o estado implementado da refatoracao da camada blockchain em 2026-05-15.
