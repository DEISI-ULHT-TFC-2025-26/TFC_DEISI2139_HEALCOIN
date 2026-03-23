# HealCoin Frontend (Angular)

Aplicacao web da plataforma HealCoin (SPA Angular).

## O que este servico faz

- Interface para doadores e instituicoes.
- Fluxos de autenticacao e dashboards.
- Consumo da API do backend via proxy local.

## Requisitos

- Node.js 20+
- npm 10+
- Arquivo `.env` configurado na raiz do monorepo

## Execucao recomendada (Docker)

Na raiz do monorepo:

```bash
docker-compose up -d frontend backend postgres
```

Frontend (Docker/Nginx): `http://localhost:${FRONTEND_PORT}` (default `http://localhost:8080`)

### Proxy de API

No ambiente Docker, o Nginx do frontend encaminha chamadas `/api/v1/*` para o servico `backend:3000`.

Variaveis relevantes:

- `PORT` (porta exposta do backend no host)
- `FRONTEND_PORT` (porta exposta do frontend no host)

## Scripts

```bash
npm run start   # equivalente ao ng serve
npm run build   # build de producao
npm run watch   # build em watch (development)
npm run test    # testes (Vitest via ng test)
```

## Build

```bash
cd frontend
npm run build
```

Arquivos gerados ficam em `dist/`.

## Troubleshooting rapido

- Erro de chamada para API:
	- Verifique se o backend esta em execucao.
	- Em Docker, a API e encaminhada por Nginx para `backend:3000`.

- Problemas de build:

```bash
rm -rf .angular/cache
npm install
```
