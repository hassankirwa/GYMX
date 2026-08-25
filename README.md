# GYMX

Unified fitness platform for multi-location gym operations in Kenya — admin portal, member mobile app, and (in progress) NestJS backend.

## Repository layout

| Path | Purpose | Status |
|------|---------|--------|
| [`GYMX-Admin-Portal/`](GYMX-Admin-Portal/) | Staff/admin web portal + Express API (legacy) | Prototype — to be rewired to NestJS |
| [`GYMX-Mobile/`](GYMX-Mobile/) | Member Expo app + Express API (legacy) | Prototype — to be rewired to NestJS |
| [`gymx-backend/`](gymx-backend/) | Unified NestJS API (target single backend) | Scaffold started |
| [`docs/`](docs/) | Project context, logic inventory, architecture plan, tracking | Living documentation |

## Documentation (read first)

1. **[docs/ALPHA-FIT-PRODUCT-SPEC.md](docs/ALPHA-FIT-PRODUCT-SPEC.md)** — Alpha Fit client pitch (features, screens, gap analysis)
2. **[docs/ALPHA-FIT-WORKFLOWS.md](docs/ALPHA-FIT-WORKFLOWS.md)** — Wireframes, flowcharts, NestJS event catalog
3. **[docs/PROJECT-CONTEXT.md](docs/PROJECT-CONTEXT.md)** — Kenya market, competitive landscape
4. **[docs/LOGIC-AND-INTERCONNECTIONS.md](docs/LOGIC-AND-INTERCONNECTIONS.md)** — Current prototype logic (preserve before deleting APIs)
5. **[docs/ARCHITECTURE-PLAN.md](docs/ARCHITECTURE-PLAN.md)** — NestJS migration plan
6. **[docs/TRACKING.md](docs/TRACKING.md)** — Your notes and corrections (edit anytime)
7. **[docs/DEMO-USERS.md](docs/DEMO-USERS.md)** — Seed staff, trainer, and mobile customer logins

## Current state

- **Two separate backends** (Admin + Mobile), **two PostgreSQL schemas**, **not connected**
- Mobile catalog is mostly **static mock data**; bookings/memberships sync to Mobile API only
- Admin has full **staff workflows** (front desk, coach roster, KYC, café, audit) on JSONB `gym_records`
- Target: **one NestJS backend**, **one Postgres**, JWT auth, Redis/BullMQ/WebSockets in later phase

## Quick start (legacy workspaces)

Each sub-project is a pnpm workspace:

```bash
# Admin API
cd GYMX-Admin-Portal
pnpm --filter @workspace/api-server run dev

# Mobile API + Expo
cd GYMX-Mobile
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/gymx-mobile run dev
```

Requires `DATABASE_URL` and `PORT` per workspace.

## Owner

[Hassan Kirwa](https://github.com/hassankirwa) · Dotcreative · Nairobi, Kenya
