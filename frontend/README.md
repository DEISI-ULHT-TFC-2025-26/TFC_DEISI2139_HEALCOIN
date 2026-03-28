# HealCoin Frontend (Angular)

Aplicação web da plataforma HealCoin (SPA Angular).

## O que este serviço faz

- Interface para doadores e instituições.
- Fluxos de autenticação e dashboards.
- Consumo da API do backend via proxy local.

## Requisitos

- Node.js 20+
- npm 10+
- Arquivo `.env` configurado na raiz do monorepo

## Execução recomendada (Docker)

Na raiz do monorepo:

```bash
docker-compose up -d frontend backend postgres
```

Frontend (Docker/Nginx): `http://localhost:${FRONTEND_PORT}` (default `http://localhost:8080`)

### Proxy da API

No ambiente Docker, o Nginx do frontend encaminha chamadas `/api/v1/*` para o serviço `backend:3000`.

Variáveis relevantes:

- `PORT` (porta exposta do backend no host)
- `FRONTEND_PORT` (porta exposta do frontend no host)

## Scripts

```bash
npm run start   # equivalente ao ng serve
npm run build   # build de produção
npm run watch   # build em watch (development)
npm run test    # testes (Vitest via ng test)
```

## Build

```bash
cd frontend
npm run build
```

Arquivos gerados ficam em `dist/`.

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
