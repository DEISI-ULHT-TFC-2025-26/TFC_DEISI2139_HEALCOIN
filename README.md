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
└── docker-compose.yml  # Configuração da Base de Dados Local