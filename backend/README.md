# HealCoin Backend (NestJS)

API REST principal da plataforma HealCoin.

## O que este serviço faz

- Autenticacao e autorizacao com JWT e roles.
- Gestao de campanhas, doacoes, depositos e fluxos financeiros.
- Integracao com PostgreSQL (TypeORM).
- Integracao Web3 (ethers.js) para operacoes de carteira e contratos.

## Requisitos

- Node.js 20+
- npm 10+
- PostgreSQL ativo (via Docker Compose na raiz)
- Arquivo `.env` configurado na raiz do projeto

## Execucao recomendada (Docker)

Na raiz do monorepo:

```bash
docker-compose up -d backend postgres
```

API base URL: `http://localhost:3000/api/v1`

## Scripts

```bash
npm run start        # modo padrao
npm run start:dev    # modo desenvolvimento com watch
npm run start:debug  # debug com watch
npm run start:prod   # executa build de producao

npm run build        # build do projeto
npm run lint         # lint + autofix
npm run format       # formata arquivos TS

npm run test         # testes unitarios
npm run test:e2e     # testes e2e
npm run test:cov     # cobertura
```

## Testes

- Antes de rodar `npm run test:e2e`, confirme que o PostgreSQL esta ativo.
- Em caso de estado inconsistente de banco para e2e, reinicie containers:

```bash
docker-compose down
docker-compose up -d postgres
```

## Pontos de arquitetura

- Prefixo global da API: `/api/v1`.
- Estrategia de validacao de campanhas baseada em Factory/Strategy.
- Mutacoes financeiras usam locks para evitar condicoes de corrida.

## Troubleshooting rapido

- API nao sobe:
  - Verifique `.env` na raiz.
  - Verifique se a porta `${PORT}` (default `3000`) esta livre.
  - Verifique status do DB com `docker-compose ps`.

- Erros de conexao com DB:
  - Confirme credenciais e host no `.env`.
  - Se estiver em Docker, o backend usa `DB_HOST=postgres`.
