# ScribeRS — comandos de desenvolvimento

default:
    @just --list

# Sobe o backend e o Angular dev server (proxy de /api) juntos.
dev:
    #!/usr/bin/env bash
    set -euo pipefail
    cargo run --manifest-path apps/server/Cargo.toml &
    server=$!
    trap 'kill "$server" 2>/dev/null || true' EXIT
    cd apps/web
    npm start

dev-server:
    cargo run --manifest-path apps/server/Cargo.toml

dev-web:
    cd apps/web && npm start

build:
    cd apps/web && npm run build
    cargo build --release --manifest-path apps/server/Cargo.toml

test:
    cargo test --manifest-path apps/server/Cargo.toml
    cd apps/web && npm run build

check:
    cargo check --manifest-path apps/server/Cargo.toml
    cd apps/web && npm run build
