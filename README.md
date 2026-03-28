# HEALCOIN | Hotsmile Lda

> **Trabalho Final de Curso (TFC) - Engenharia Informática**
> *Universidade Lusófona*

## 📖 Sobre o Projeto
O **HEALCOIN** é uma plataforma híbrida de financiamento descentralizado focada na saúde, especificamente no tratamento do Pé Diabético. Desenvolvido em parceria com a **Hotsmile Lda**, a entidade promotora do projeto, a solução utiliza a tecnologia Blockchain (Layer 2) para garantir a transparência total das doações e viabilizar micro-transações através de baixos custos operacionais.

O sistema combina a usabilidade da Web2 (pagamentos fiat, gestão custodial) com a auditabilidade da Web3.

---

## 🛠️ Stack Tecnológica

O projeto segue uma arquitetura **Monorepo** dividida em três camadas principais:

| Camada | Tecnologia | Descrição |
| :--- | :--- | :--- |
| **Blockchain** | **Hardhat / Solidity** | Smart Contracts (ERC-20 + Factory) na rede **Polygon (L2)**. |
| **Backend** | **NestJS (Node.js)** | API REST, gestão de carteiras (ethers.js) e integração com DB. |
| **Frontend** | **Angular (TypeScript)** | Dashboards para Doadores e Parceiros Clínicos. |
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

### 2) Subir stack

```bash
docker-compose up -d
```

> Nota: a camada `blockchain` não sobe via `docker-compose` por padrão; para compilar/testar contratos, consulte `blockchain/README.md`.

### 3) Endpoints

- Frontend: `http://localhost:${FRONTEND_PORT}` (default `http://localhost:8080`)
- API: `http://localhost:${PORT}/api/v1` (default `http://localhost:3000/api/v1`)
- PostgreSQL: `localhost:${POSTGRES_PORT}` (default `5432`)

---

## 📘 Documentação por Serviço

- Backend: [backend/README.md](backend/README.md)
- Frontend: [frontend/README.md](frontend/README.md)
- Blockchain: [blockchain/README.md](blockchain/README.md)

---

## 🧪 Comandos Úteis

```bash
# executar stack completa via Docker
docker-compose up -d

# parar stack
docker-compose down
```

```bash
# acompanhar logs
docker-compose logs -f

# reiniciar apenas a API
docker-compose restart backend
```

Para detalhes de scripts, testes e troubleshooting, consulte os READMEs de cada pasta.
