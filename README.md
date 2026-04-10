# Gusto Resto

Restaurant platform monorepo: Next.js frontend, Spring Boot microservices, PostgreSQL per service, and Kafka for async integration.

## Quick start (local Docker)

1. Copy env: `cp .env.example .env` and set required variables (see comments in `.env.example`).
2. Run: `./scripts/run-local.sh` or `docker compose up --build` from the repo root.
3. Open the UI at [http://localhost:13000](http://localhost:13000) (defaults; overridable via `GUSTO_STACK_*` in `.env`).
4. **Google sign-in:** In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → your OAuth Web client → **Authorized JavaScript origins** and **Authorized redirect URIs**, add values that match `AUTH_URL` (see [.env.example](.env.example)). For local Docker, include `http://localhost:13000/api/auth/callback/google` (and `127.0.0.1` if you use it). **Google does not allow raw public IPs** in redirect URIs. Production: **[https://gustokitchen.hopto.org](https://gustokitchen.hopto.org/)** — set `AUTH_URL=https://gustokitchen.hopto.org` and register `https://gustokitchen.hopto.org/api/auth/callback/google` (details in [docs/DEPLOY_GCP_VM.md](docs/DEPLOY_GCP_VM.md) §8).

## Deploy on a GCP VM

Public site: **[https://gustokitchen.hopto.org](https://gustokitchen.hopto.org/)** (HTTPS via nginx → Docker frontend). Step-by-step: sync, Docker, firewall, `AUTH_URL`, OAuth — **[docs/DEPLOY_GCP_VM.md](docs/DEPLOY_GCP_VM.md)**. Push code with **`./scripts/deploy-vm.sh`** (configure `scripts/deploy-vm.env` from [`scripts/deploy-vm.env.example`](scripts/deploy-vm.env.example)).

## Architecture

System diagrams, ports, and service dependencies: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** (includes an embedded **[visual SVG](docs/architecture-diagram.svg)**).
