# Start development environment: Postgres, backend build, frontend static server
Write-Host "Starting development environment..."

Push-Location (Split-Path -Parent $MyInvocation.MyCommand.Definition)

# Start docker compose
Write-Host "Bringing up docker-compose services..."
docker-compose up -d

# Build backend (try wrapper, then system gradle)
Write-Host "Building backend..."
Push-Location ../backend
if (Test-Path "./gradlew") {
    & ./gradlew bootJar
} elseif (Get-Command gradle -ErrorAction SilentlyContinue) {
    gradle bootJar
} else {
    Write-Host "Gradle not found. Please install Gradle or generate the Gradle wrapper." -ForegroundColor Yellow
}
Pop-Location

# Start frontend static server
Write-Host "Starting frontend static server on port 4200..."
Push-Location ../frontend
if (Test-Path "node_modules") {
    npx http-server -c-1 . -p 4200 &
} else {
    Write-Host "Installing frontend dependencies..."
    npm ci
    npx http-server -c-1 . -p 4200 &
}
Pop-Location

Pop-Location

Write-Host "Dev environment should be available: backend http://localhost:8080, frontend http://localhost:4200"
