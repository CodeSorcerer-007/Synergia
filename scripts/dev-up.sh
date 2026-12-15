#!/usr/bin/env bash
set -euo pipefail

echo "SYNERGIA Local Dev Startup (macOS/Linux)"

command -v java >/dev/null 2>&1 || { echo "Java 25 is required."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ is required."; exit 1; }

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
fi

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  echo "Starting Docker Compose (PostgreSQL 18 + Valkey 8 + Mailpit)..."
  docker compose up -d
else
  echo "Docker daemon unavailable. Ensure PostgreSQL 17/18 is running on localhost:5432 with database 'synergia'."
fi

(cd frontend && [ -d node_modules ] || npm install)

echo "Starting backend and frontend..."
trap 'kill 0' EXIT

(cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev) &
(cd frontend && npm run dev) &

wait
