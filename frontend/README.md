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

## Requisitos

- Node.js 20+
- npm 10+
- Ficheiro `.env` configurado na raiz do monorepo

## Execução recomendada (Docker)

Na raiz do monorepo:

```bash
docker-compose up -d frontend backend postgres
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
npm run build   # build de produção
npm run watch   # build em watch (development)
npm run test    # testes (Jasmine + Karma via ng test)
```

## Build

```bash
cd frontend
npm run build
```

Ficheiros gerados ficam em `dist/`.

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
