# HEALCOIN | Hotsmile Lda

> **Trabalho Final de Curso (TFC) - Engenharia Informática**
> *Universidade Lusófona*

Estado do documento: baseline operacional atual (atualizado em 2026-03-28)
Objetivo do documento: visão global do monorepo e guia rápido de execução

## 📖 Sobre o Projeto
O **HEALCOIN** é uma plataforma híbrida de financiamento descentralizado focada na saúde, especificamente no tratamento do Pé Diabético. Desenvolvido em parceria com a **Hotsmile Lda**, a entidade promotora do projeto, a solução utiliza a tecnologia Blockchain (Layer 2) para garantir a transparência total das doações e viabilizar micro-transações através de baixos custos operacionais.

O sistema combina a usabilidade da Web2 (pagamentos fiat, gestão custodial) com a auditabilidade da Web3.

### Identificadores de autenticação

- `sub` no JWT corresponde ao `userId` do perfil autenticado (donor/admin/institution).
- `accountId` identifica a conta de autenticação em `auth_accounts`.
- Os endpoints de donor mantêm `GET /api/v1/donors/profile` e `GET /api/v1/donors/balance` separados por desenho.

---

## 🛠️ Stack Tecnológica

O projeto segue uma arquitetura **Monorepo** dividida em três camadas principais:

| Camada | Tecnologia | Descrição |
| :--- | :--- | :--- |
| **Blockchain** | **Hardhat / Solidity** | Smart Contracts (ERC-20 + Factory) na rede **Polygon (L2)**. Testes com Hardhat. |
| **Backend** | **NestJS (Node.js)** | API REST, gestão de carteiras (ethers.js) e integração com DB. Testes com Jest. |
| **Frontend** | **Angular (TypeScript)** | Dashboards para Doadores e Parceiros Clínicos. Testes com Jasmine + Karma. |
| **Base de Dados** | **PostgreSQL** | Persistência de dados off-chain (Docker). |

---

## 📂 Estrutura do Projeto

```text
/healcoin-tfc
│
├── /blockchain     # Contratos Inteligentes, Testes e Scripts de Deploy
├── /backend        # API Central, Serviços Web3 e Lógica de Negócio
├── /frontend       # Aplicação Web (SPA)
└── docker-compose.yml  # Configuração local (DB + serviços opcionais)
```

---

## 🚀 Setup Rápido (Docker)

### 1) Configurar variáveis de ambiente

```bash
cp .env.example .env
```

PowerShell (Windows):

```powershell
Copy-Item .env.example .env
```

### 2) Subir stack

```bash
docker compose up -d
```

> Nota: a camada `blockchain` não sobe via `docker-compose` por padrão; para compilar/testar contratos, consulte `blockchain/README.md`.

### 3) Endpoints

- Frontend: `http://localhost:${FRONTEND_PORT}` (default `http://localhost:8080`)
- API: `http://localhost:${PORT}/api/v1` (default `http://localhost:3000/api/v1`)
- PostgreSQL: `localhost:${POSTGRES_PORT}` (default `5432`)

### 4) Autenticação (estado atual)

- Login único via `POST /api/v1/auth/login`.
- O backend responde com `access_token` (JWT Bearer).
- O JWT inclui:
	- `sub`: id do perfil (donor/admin/institution)
	- `role`: `donor` | `admin` | `institution`
	- `accountId`: id interno da conta de autenticação
- Credenciais e autorização (role) ficam centralizadas em `auth_accounts`.
- As tabelas de perfil (`donors`, `admins`, `institutions`) guardam apenas dados de domínio (sem `password` e sem `role`).

Regras de criação de utilizadores:

- `donor`: registo público.
- `admin`: criação protegida por role `admin`.
- `institution`: criação protegida por role `admin`.

---

## 📘 Documentação por Serviço

- Backend: [backend/README.md](backend/README.md)
- Frontend: [frontend/README.md](frontend/README.md)
- Blockchain: [blockchain/README.md](blockchain/README.md)
- Modelo de Dados (PostgreSQL): [docs/database-data-model-spec.md](docs/database-data-model-spec.md)

### Frontend: ambientes de build

O frontend Angular mantém três ambientes em `src/environments`:

- `development` para uso local.
- `staging` para pré-produção em URL real, mas fora da produção.
- `production` para release final.

Neste momento, `ng build` usa `development` por omissão no frontend. Para gerar uma build de staging ou produção, usa a configuração explícita no diretório `frontend/`:

```bash
ng build --configuration staging
ng build --configuration production
```

---

## 🧪 Comandos Úteis

```bash
# executar stack completa via Docker
docker compose up -d

# parar stack
docker compose down
```

```bash
# acompanhar logs
docker compose logs -f

# reiniciar apenas a API
docker compose restart backend
```

Para detalhes de scripts, testes e resolução de problemas, consulte os READMEs de cada pasta.
