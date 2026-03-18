# Development stage
FROM node:18-alpine AS development

WORKDIR /app

# Install system dependencies for node-gyp and other native modules
RUN apk add --no-cache python3 make g++

# Install ts-node-dev globally
RUN npm install -g ts-node-dev

# Set NODE_PATH to include node_modules
ENV NODE_PATH=/usr/local/lib/node_modules:/app/node_modules
# Add global node_modules/.bin to PATH
ENV PATH="/usr/local/lib/node_modules/.bin:${PATH}"

# Copy package files
COPY package*.json ./

# Install all dependencies including devDependencies
RUN npm install

# Copy the rest of the application
COPY . .

# Build the application
RUN npm run build

# Expose the port the app runs on
EXPOSE 5000

# Command to run the application in development
CMD ["sh", "-c", "npm run migrate && ts-node-dev --respawn --transpile-only src/index.ts"]

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Install system dependencies for node-gyp and other native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install all dependencies (needed for TypeScript compilation and migrations)
RUN npm install

# Copy source code and configuration
COPY src ./src
COPY knexfile.js ./
COPY knexfile.ts ./
COPY migrations ./migrations

# Build the TypeScript application
RUN npm run build

# Expose the port the app runs on
EXPOSE 5000

# Set NODE_ENV to production
ENV NODE_ENV=production

# Command to run the application in production
CMD ["node", "dist/index.js"]
