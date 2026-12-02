$ErrorActionPreference = 'Stop'

Write-Host "SYNERGIA Local Dev Preflight & Startup" -ForegroundColor Cyan

# Ensure Java 25 and Node exist or point to local portable toolchains
$localJdk = "$env:USERPROFILE\.synergia-local\jdk-25"
if (Test-Path "$localJdk\bin\java.exe") {
    $env:JAVA_HOME = $localJdk
    $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
}

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    throw "Java 25 is required. Install Eclipse Temurin JDK 25 LTS or extract to $localJdk."
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js 20+ LTS is required."
}

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example."
}

$dockerAvailable = $false
if (Get-Command docker -ErrorAction SilentlyContinue) {
    docker info *> $null
    if ($LASTEXITCODE -eq 0) {
        $dockerAvailable = $true
    }
}

if ($dockerAvailable) {
    Write-Host "Starting PostgreSQL, Valkey, and Mailpit via Docker Compose..."
    docker compose up -d
} else {
    Write-Host "Docker not running; checking local PostgreSQL on 127.0.0.1:5432..."
    $localPg = "$env:USERPROFILE\.synergia-local\postgres\bin\pg_ctl.exe"
    $localData = "$env:USERPROFILE\.synergia-local\pgdata"
    if (Test-Path $localPg) {
        & $localPg -D $localData status *> $null
        if ($LASTEXITCODE -ne 0) {
            & "$env:USERPROFILE\.synergia-local\postgres\bin\pg_ctl.exe" -D $localData -l "$env:USERPROFILE\.synergia-local\pg.log" start
        }
    }
}

Write-Host "Installing frontend dependencies if needed..."
Push-Location frontend
if (-not (Test-Path "node_modules")) {
    npm install
}
Pop-Location

Write-Host "Starting Spring Boot (dev profile) in new window..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; `$env:JAVA_HOME='$env:JAVA_HOME'; `$env:PATH='`$env:JAVA_HOME\bin;' + `$env:PATH; .\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=dev'"

Write-Host "Starting Vite dev server in new window..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev"

Write-Host "SYNERGIA URLs:" -ForegroundColor Green
Write-Host "  Frontend UI : http://localhost:5173"
Write-Host "  Backend API : http://localhost:8080/api/v1"
Write-Host "  Swagger Docs: http://localhost:8080/swagger-ui.html"
