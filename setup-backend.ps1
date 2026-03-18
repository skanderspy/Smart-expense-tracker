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

Write-Host "Backend setup complete!" -ForegroundColor Green
