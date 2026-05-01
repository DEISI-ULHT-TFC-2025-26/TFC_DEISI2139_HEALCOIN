# ==========================================
# STAGE 1: Build the Angular application
# ==========================================
FROM node:20-alpine AS builder

# Set the working directory inside the container
WORKDIR /app

# Copy only the package.json and package-lock.json first
# This leverages Docker cache to avoid reinstalling dependencies if they haven't changed
COPY package*.json ./

# Install project dependencies
RUN npm install

# Copy the rest of the application source code
COPY . .

# Allow the Angular build configuration to be selected by the caller.
# Default to development so local developer builds remain dev-friendly when ENV is not set.
ARG ANGULAR_CONFIGURATION=development

# Build the Angular application using the selected configuration
# This will generate the static files inside the /app/dist/ folder
RUN npm run build --configuration=${ANGULAR_CONFIGURATION}

# ==========================================
# STAGE 2: Serve the application with Nginx
# ==========================================
FROM nginx:alpine

# Remove the default Nginx index.html file
RUN rm -rf /usr/share/nginx/html/*

# Copy our custom Nginx configuration file
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the compiled Angular output from the "builder" stage to the Nginx HTML folder
# IMPORTANT: Check your angular.json "outputPath" and adjust this path if necessary!
# In Angular 17+, the output is usually "dist/<project-name>/browser"
COPY --from=builder /app/dist/healcoin-app/browser /usr/share/nginx/html

# Expose port 80 to the outside world
EXPOSE 80

# Start the Nginx server in the foreground
CMD ["nginx", "-g", "daemon off;"]
