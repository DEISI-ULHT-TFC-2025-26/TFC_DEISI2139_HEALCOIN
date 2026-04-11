# HealCoin - Donor Gas Sponsorship (Estado Implementado)

Data: 2026-04-11
Estado: Implementado
Escopo: Backend (NestJS), Blockchain integration (ethers), persistencia PostgreSQL

Objetivo do documento: registar a implementacao de sponsorship de gas para doadores durante doacoes on-chain, incluindo limites anti-abuso e estado persistido em base de dados.

## 1) Objetivo Implementado

Quando um doador tenta doar e a sua wallet nao tem saldo nativo suficiente para gas:
- o backend valida se sponsorship esta ativo;
- aplica regras de cooldown e limite diario por wallet;
- envia um top-up de token nativo (POL em Amoy) a partir da wallet master;
- volta a validar saldo nativo;
- prossegue com o fluxo normal de approve + donate.

Se sponsorship nao estiver disponivel (desativado, cooldown, limite ou falha), a API devolve erro claro para top-up manual.

## 2) Arquitetura da Solucao

### 2.1 Servico de doacao on-chain

A logica foi integrada no fluxo de `donateHealCoins` no `BlockchainService`:
- pre-check de saldo nativo da wallet do doador;
- sponsorship condicional;
- continuidade do fluxo de doacao existente.

### 2.2 Wallet pagadora do gas patrocinado

O top-up de gas e enviado pela wallet administrativa configurada por `ADMIN_PRIVATE_KEY`.
A transferencia e feita por transacao nativa (`sendTransaction`) e aguardada ate confirmacao (`wait`).

### 2.3 Persistencia de limites em BD

O controlo de cooldown e limite diario deixou de estar em memoria e passou para PostgreSQL com TypeORM.

Entidade nova:
- `gas_sponsorship_limits`

Campos:
- `wallet_address` (unico)
- `top_up_count`
- `window_start_at`
- `last_top_up_at`
- `created_at`
- `updated_at`

Como o projeto usa `synchronize: true`, a tabela e criada automaticamente ao arrancar o backend.

## 3) Regras de Negocio Implementadas

1. Sponsorship so corre se `ENABLE_GAS_SPONSORSHIP=true`.
2. Se saldo nativo do doador >= `GAS_MIN_REQUIRED_POL`, nao existe top-up.
3. Se saldo nativo < minimo e sponsorship ativo:
   - valida cooldown por wallet (`GAS_TOPUP_COOLDOWN_SECONDS`);
   - valida limite diario por wallet (`GAS_TOPUP_MAX_PER_DAY`);
   - envia `GAS_TOPUP_AMOUNT_POL` para a wallet do doador.
4. Depois do top-up, o saldo nativo e revalidado.
5. Se ainda insuficiente, a doacao falha com mensagem explicita.

## 4) Configuracao de Ambiente

Variaveis adicionadas no bloco de Blockchain Configuration em `.env` e `.env.example`:

- `ENABLE_GAS_SPONSORSHIP=true`
- `GAS_TOPUP_AMOUNT_POL=0.02`
- `GAS_MIN_REQUIRED_POL=0.005`
- `GAS_TOPUP_COOLDOWN_SECONDS=600`
- `GAS_TOPUP_MAX_PER_DAY=3`
- `NATIVE_TOKEN_SYMBOL=POL`

## 5) Modulos e Ficheiros Alterados

Backend:
- `backend/src/blockchain/blockchain.service.ts`
  - Sponsorship integrado no fluxo de doacao.
  - Persistencia de limites por repositorio TypeORM.
- `backend/src/blockchain/blockchain.module.ts`
  - Registo de `TypeOrmModule.forFeature([GasSponsorshipLimit])`.
- `backend/src/blockchain/entities/gas-sponsorship-limit.entity.ts`
  - Nova entidade para estado de cooldown/limite diario.
- `backend/src/blockchain/blockchain.service.spec.ts`
  - Novos testes para sponsorship e regras de limite.

Root env:
- `.env`
- `.env.example`

## 6) Validacao Executada

Teste unitario executado:

```bash
cd backend
npm test -- blockchain.service.spec.ts
```

Resultado:
- Test suite a passar.
- Cenarios validados:
  - sponsorship ativo com saldo insuficiente;
  - sponsorship desativado;
  - cooldown entre top-ups.

## 7) Comportamento Esperado no Endpoint de Doacao

- Doador com HLC e sem POL:
  - backend tenta sponsorship automaticamente (se permitido);
  - se sucesso, doacao segue.
- Doador sem HLC suficiente:
  - doacao falha por saldo de token insuficiente (regra atual mantida).
- Doador sem POL e sponsorship indisponivel:
  - retorno com erro de gas insuficiente/top-up manual.

## 8) Consideracoes Operacionais

- O sponsorship transfere valor fixo configurado por env.
- O limite diario e por janela de 24h por wallet.
- O cooldown e por wallet para reduzir abuso por repeticao.
- Em ambientes com multiplas instancias, a persistencia em BD garante consistencia entre instancias (ao contrario da abordagem em memoria).

## 9) Proximos Melhoramentos (Opcional)

1. Adicionar observabilidade (metricas e auditoria de top-ups por endpoint).
2. Criar job de limpeza/arquivo para estados antigos.
3. Tornar o valor de top-up dinamico por estimativa de gas da rede.

---

Este documento representa o estado implementado de donor gas sponsorship em 2026-04-11.
