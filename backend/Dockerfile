# ==========================================
# STAGE 1: Build the NestJS application
# ==========================================
FROM node:20-alpine AS builder

# Set the working directory inside the container
WORKDIR /app

# Copy only the package.json and package-lock.json first
# This leverages Docker cache to avoid reinstalling dependencies if they haven't changed
COPY package*.json ./

# Install all dependencies (including dev tools)
RUN npm install

# Copy the rest of the application source code
COPY . .

# Compile TypeScript to JavaScript (generates dist/ folder)
RUN npm run build

# ==========================================
# STAGE 2: Production (Lean image)
# ==========================================
FROM node:20-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy only the necessary files from Stage 1
# This keeps the final image small and efficient
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Set default environment variables for production
ENV NODE_ENV=production
ENV PORT=3000

# Expose the application port
EXPOSE 3000

# Start the application
CMD ["npm", "run", "start:prod"]
