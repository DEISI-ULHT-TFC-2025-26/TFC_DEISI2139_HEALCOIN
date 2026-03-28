# HealCoin Backend (NestJS)

API REST principal da plataforma HealCoin.

## O que este serviço faz

- Autenticação e autorização com JWT e roles.
- Gestão de campanhas, doações, depósitos e fluxos financeiros.
- Integração com PostgreSQL (TypeORM).
- Integração Web3 (ethers.js) para operações de carteira e contratos.

## Requisitos

- Node.js 20+
- npm 10+
- PostgreSQL ativo (via Docker Compose na raiz)
- Arquivo `.env` configurado na raiz do projeto

## Execução recomendada (Docker)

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
npm run start:prod   # executa build de produção

npm run build        # build do projeto
npm run lint         # lint + autofix
npm run format       # formata arquivos TS

npm run test         # testes unitários
npm run test:e2e     # testes e2e
npm run test:cov     # cobertura
```

## Testes

- Antes de rodar `npm run test:e2e`, confirme que o PostgreSQL está ativo.
- Em caso de estado inconsistente de banco para e2e, reinicie os containers:

```bash
docker-compose down
docker-compose up -d postgres
```

## Pontos de arquitetura

- Prefixo global da API: `/api/v1`.
- Estratégia de validação de campanhas baseada em Factory/Strategy.
- Mutações financeiras usam locks para evitar condições de corrida.

## Troubleshooting rápido

- API não sobe:
  - Verifique `.env` na raiz.
  - Verifique se a porta `${PORT}` (default `3000`) está livre.
  - Verifique status do DB com `docker-compose ps`.

- Erros de conexão com DB:
  - Confirme credenciais e host no `.env`.
  - Se estiver em Docker, o backend usa `DB_HOST=postgres`.
