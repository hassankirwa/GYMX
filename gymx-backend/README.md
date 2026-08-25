# GYMX Backend

Unified NestJS API for the Admin Portal and member mobile app.

## Stack

- NestJS 11 + TypeScript
- PostgreSQL + Drizzle ORM
- JWT access/refresh tokens
- Optional Redis/BullMQ, WebSockets, email/SMS stubs

## Run locally

```bash
cp .env.example .env
docker compose up -d postgres
pnpm install
pnpm db:push
pnpm db:seed
pnpm start:dev
```

API: `http://localhost:3000/api/v1`  
Health: `GET /api/v1/healthz`

Demo accounts (all passwords `passwordhere`): see [docs/DEMO-USERS.md](../docs/DEMO-USERS.md).

Staff: `rohit@gymx.com` · Member: `samantha.lee@email.com`

## OpenAPI

See `openapi.yaml`. Frontends should set:

- Admin: `VITE_API_URL=http://localhost:3000/api/v1`
- Mobile: `EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1`
