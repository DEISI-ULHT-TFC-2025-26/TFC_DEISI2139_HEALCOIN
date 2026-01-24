# --- Etapa 1: Build (A imagem "Gorda") ---
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar ficheiros de dependências
COPY package*.json ./

# Instalar tudo (incluindo ferramentas de dev)
RUN npm install

# Copiar o código fonte
COPY . .

# Compilar TypeScript -> JavaScript (cria a pasta dist/)
RUN npm run build

# --- Etapa 2: Production (A imagem "Magra") ---
FROM node:20-alpine

WORKDIR /app

# Copiar apenas o necessário da Etapa 1
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Variáveis de ambiente padrão
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Comando de arranque
CMD ["npm", "run", "start:prod"]
