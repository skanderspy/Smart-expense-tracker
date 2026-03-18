# Create necessary directories
if (!(Test-Path -Path "backend")) {
    New-Item -ItemType Directory -Path "backend"
}

# Install backend dependencies
Set-Location backend

# Initialize npm if not already initialized
if (!(Test-Path -Path "package.json")) {
    npm init -y
}

# Install required dependencies
npm install express cors dotenv knex pg @types/express @types/cors @types/node typescript ts-node-dev --save

# Install dev dependencies
npm install @types/pg @types/cors @types/express @types/node ts-node --save-dev

# Create necessary directories
$directories = @(
    "src/controllers",
    "src/routes",
    "src/models",
    "src/config",
    "migrations",
    "seeds"
)

foreach ($dir in $directories) {
    if (!(Test-Path -Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force
    }
}

# Create .env file if it doesn't exist
if (!(Test-Path -Path ".env")) {
    @"
    # Database Configuration
    DB_HOST=db
    DB_PORT=5432
    DB_USER=postgres
    DB_PASSWORD=postgres
    DB_NAME=expense_tracker

    # Server Configuration
    PORT=5000
    NODE_ENV=development
    "@ | Out-File -FilePath ".env" -Encoding utf8
}

# Build the TypeScript code
npx tsc

# Install frontend dependencies (if needed)
Set-Location ..
npm install

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host "To start the application, run: docker-compose up --build" -ForegroundColor Cyan
