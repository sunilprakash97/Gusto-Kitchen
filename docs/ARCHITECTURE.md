# Architecture

This document describes the runtime architecture of the Gusto Resto monorepo for local Docker and VM deployments.

## Combined architecture diagram (SVG)

The SVG includes:
- A **high-level topology** (clients, edge, services, data stores, external providers).
- A **low-level flow** (reservation/order async processing and payment confirmation path).

Open [`architecture-diagram.svg`](architecture-diagram.svg) directly, or view it inline below.

![Gusto Resto runtime architecture](architecture-diagram.svg)

## High-level architecture

### Layers

1. **Experience layer**: `frontend` (Next.js) serves customer and staff UI.
2. **Edge layer**: `api-gateway` is the single browser ingress for backend APIs.
3. **Domain services**:
   - `identity-service`: auth/profile.
   - `ops-service`: venue settings, menu, reservations operations.
   - `order-service`: cart/order lifecycle and order workflow.
   - `payment-service`: payment orchestration with Stripe.
4. **Data/messaging layer**:
   - Dedicated Postgres per bounded context: `identity-db`, `order-db`, `ops-db`.
   - Kafka for asynchronous placement and workflow processing.

### Core principles

- **Single ingress for browser APIs**: frontend talks to `api-gateway`, not directly to internal services.
- **Database ownership per service**: each service owns schema and lifecycle of its own data store.
- **Asynchronous spikes handled via Kafka**: reservations and order placements are queued and processed asynchronously.
- **Direct internal service calls only where needed**: internal HTTP is kept explicit (`order -> identity`, `order -> ops`, `payment -> order`).

### Runtime endpoints and default host ports

- Frontend: `localhost:13000` (container `3000`)
- API gateway: `localhost:13070` (container `8070`)
- Kafka: `localhost:13093` (internal `kafka:29092`)
- Databases: `13101` (identity), `13102` (order), `13103` (ops)

See `docker-compose.yml` and `deploy/runtime/docker-compose.yml` for environment-specific overrides.

## Low-level architecture

### Gateway route segmentation

`api-gateway` maps API path groups to services:

- `/api/auth/**`, `/api/profile/**` -> `identity-service`
- `/api/menu/**`, `/api/reservations/**`, `/api/venue/**`, `/api/staff/...reservation/menu/venue...` -> `ops-service`
- `/api/orders/**`, `/api/staff/orders/**`, `/api/staff/customers/**` -> `order-service`
- `/api/payments/**` -> `payment-service`

This keeps routing explicit and allows service-local authorization and validation after edge-level CORS/rate-limiting concerns.

### Request and event flows

1. **Reservation placement (async)**
   - Frontend -> Gateway -> `ops-service` `POST /api/reservations`
   - `ops-service` enqueues slot commands to Kafka.
   - Reservation workflow consumers process placement.
   - Client polls placement status via `/api/reservations/placement/{placementId}`.

2. **Order placement (async)**
   - Frontend -> Gateway -> `order-service` `POST /api/orders`
   - `order-service` publishes placement/workflow events to Kafka.
   - Worker listeners execute workflow transitions and persist outcomes.
   - Client polls `/api/orders/placement/{placementId}` then fetches order details.

3. **Payment confirmation (sync + external)**
   - Frontend starts payment intent through `payment-service` (Stripe integration).
   - Stripe confirmation/webhook path is handled by payment and order APIs.
   - `payment-service` calls `order-service` internal APIs to finalize paid state.

### Internal trust boundaries

- Browser traffic is controlled at gateway CORS and route level.
- Service-to-service calls use internal network addresses in compose (`http://<service>:<port>`).
- Internal auth secret (`INTERNAL_AUTH_JWT_SECRET`) secures internal service communication.

## Service ownership map

| Service | Owns | Depends on |
|---|---|---|
| `identity-service` | auth and profile APIs, identity schema | `identity-db` |
| `ops-service` | menu, reservations, venue operations | `ops-db`, Kafka |
| `order-service` | orders and order workflows | `order-db`, Kafka, `identity-service`, `ops-service` |
| `payment-service` | payment orchestration | Stripe, `order-service` |
| `api-gateway` | browser ingress, route mapping, CORS/rate limiting | all backend services |
| `frontend` | customer/staff UI + NextAuth session handling | `api-gateway`, Google OAuth, Stripe publishable key |

## Repository structure (implementation view)

- `frontend/`: Next.js app and UI/BFF behavior.
- `backend/api-gateway/`: Spring Cloud Gateway edge routing.
- `backend/identity-service/`: auth/profile domain.
- `backend/ops-service/`: menu/reservations/venue domain.
- `backend/order-service/`: order domain and workflow processors.
- `backend/payment-service/`: Stripe/payment orchestration.
- `docker/compose/*.yml`: service definitions split by concern.
- `docker-compose.yml`: top-level compose include/orchestration.
