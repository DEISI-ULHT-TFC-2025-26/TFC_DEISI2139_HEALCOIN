# HealCoin Frontend (Angular)

Aplicação web da plataforma HealCoin (SPA Angular).

Estado do documento: implementado e alinhado com o frontend atual (2026-03-28)
Objetivo do documento: referência operacional do serviço frontend

## O que este serviço faz

- Interface para doadores e instituições.
- Fluxos de autenticação e dashboards.
- Consumo da API do backend via proxy local.

## Autenticação no Frontend (atual)

- Login via `POST /api/v1/auth/login`.
- O backend retorna `access_token` (JWT).
- O frontend envia o token em `Authorization: Bearer <token>` através do interceptor HTTP.

Notas de role:

- As guards de rota do frontend estão orientadas para `donor` e `institution`.
- Fluxos de administração existem no backend/API, mas o frontend atual não está estruturado como dashboard de admin.
- O claim `role` vem no JWT; ao integrar novos fluxos, preferir obter role a partir do token para manter consistência com o backend.

## Donor Dashboard (atual)

- O dashboard do donor consome dados em chamadas separadas:
	- `GET /api/v1/donors/profile` para dados do perfil
	- `GET /api/v1/donors/balance` para saldo e endereço da carteira
- O frontend trata estes dados como responsabilidades distintas, o que simplifica refresh, caching e manutenção.
- O fluxo de update/deactivate do donor usa `PATCH /api/v1/donors/me` e `DELETE /api/v1/donors/me`.
- O frontend atual não inclui um dashboard admin completo; os endpoints de admin continuam disponíveis na API.

## Requisitos

- Node.js 20+
- npm 11.6.1+
- Ficheiro `.env` configurado na raiz do monorepo

## Ambientes do Frontend

O frontend usa três configurações de build via `src/environments`:

- `development`: execução local e debug-friendly.
- `staging`: pré-produção em URL real, com dados/serviços não produtivos.
- `production`: valores finais para release.

Por padrão, `ng build` e `npm run build` usam `development` neste repositório. Para compilar outro ambiente, usa a configuração explícita:

```bash
ng build --configuration staging
ng build --configuration production
```

## Execução recomendada (Docker)

Na raiz do monorepo:

```bash
docker compose up -d frontend backend postgres
```

Frontend (Docker/Nginx): `http://localhost:${FRONTEND_PORT}` (default `http://localhost:8080`)

### Proxy da API

No ambiente Docker, o Nginx do frontend encaminha chamadas `/api/v1/*` para o serviço `backend:3000`.

Variáveis relevantes:

- `FRONTEND_PORT` (porta exposta do frontend no host)
- `PORT` e `BACKEND_HOST` (usadas no `ng serve` via `proxy.conf.js` para encaminhar `/api/v1/*`)

## Scripts

```bash
npm run start   # equivalente ao ng serve
npm run build   # build de desenvolvimento (default)
npm run watch   # build em watch (development)
npm run test    # testes (Jasmine + Karma via ng test)
```

## Build

```bash
cd frontend
npm run build
```

Ficheiros gerados ficam em `dist/`.

Para produzir uma build de staging ou produção, usa explicitamente a configuração:

```bash
ng build --configuration staging
ng build --configuration production
```

## Troubleshooting rápido

- Erro de chamada para API:
	- Verifique se o backend está em execução.
	- Em Docker, a API é encaminhada por Nginx para `backend:3000`.

- Problemas de build:

```bash
# Linux/macOS
rm -rf .angular/cache

# PowerShell (Windows)
Remove-Item -Recurse -Force .angular/cache

npm install
```

## Notas de integração

- Para obter o perfil autenticado do donor no frontend, use o serviço de donor da dashboard.
- Para obter o saldo, use o serviço de wallet da dashboard.
- Se precisares de uma visão consolidada no futuro, cria um endpoint dedicado, mas o contrato atual mantém as chamadas separadas.
