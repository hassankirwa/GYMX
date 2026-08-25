# GYMX — Architecture Plan (NestJS)

> Locked mini-plan for unified backend. Scaffold target: [`gymx-backend/`](../gymx-backend/)  
> Full Cursor plan: `.cursor/plans/gymx_nestjs_backend_ff9da21b.plan.md`

---

## Locked decisions

| # | Decision | Choice |
|---|----------|--------|
| 1 | Repo layout | `gymx-backend/` at GYMX root; legacy APIs removed after frontend cutover |
| 2 | Architecture | NestJS **modular monolith** |
| 3 | ORM / DB | **Drizzle** + **one PostgreSQL** |
| 4 | API | **REST + OpenAPI 3.1** → Orval for Admin + Mobile |
| 5 | Auth | **JWT** access + refresh; staff + member user types |
| 6 | Migration | **Clean break** — new `/api/v1/*` routes; no `/records/{kind}` shim |
| 7 | Infra (later) | Redis, BullMQ, WebSockets, email/SMS — stub modules day 1 |
| 8 | Geography | Kenya facility slugs (`westlands`, `kilimani`, `harlequins`) |

---

## Module map

```
gymx-backend/src/modules/
├── auth/           JWT, staff + member login, RBAC guards
├── facilities/     CRUD, slug lookup
├── trainers/       CRUD, facility assignments
├── classes/        Class templates
├── sessions/       Scheduled instances + availability
├── members/        Profiles, memberships
├── bookings/       Reserve, cancel, attendance
├── catalog/        Public/mobile read APIs
├── dashboard/      Aggregated stats
├── workflows/      Phase 2: frontdesk, coach, cafe, applications, audit
├── notifications/  Phase 2: email/SMS (stub)
├── queue/          Phase 2: BullMQ (stub)
└── realtime/       Phase 2: WebSocket gateway (stub)
```

---

## Phase 1 API routes (`/api/v1`)

### Auth
- `POST /auth/staff/login`
- `POST /auth/member/register`
- `POST /auth/member/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

### Admin resources (staff JWT)
- `GET|POST /facilities`, `GET|PATCH|DELETE /facilities/:id`
- `GET|POST /trainers`, `GET|PATCH|DELETE /trainers/:id`
- `GET|POST /classes`, `GET|PATCH|DELETE /classes/:id`
- `GET|POST /sessions`, `GET|PATCH|DELETE /sessions/:id`
- `GET|POST /members`, `GET|PATCH /members/:id`
- `GET|POST /bookings`, `PATCH /bookings/:id`
- `GET /dashboard`

### Mobile / catalog
- `GET /catalog/facilities`
- `GET /catalog/facilities/:slug/schedule`
- `GET /catalog/trainers`
- `GET /member/state`
- `POST /member/bookings`
- `DELETE /member/bookings/:id`
- `POST /member/memberships`

---

## Legacy → Nest mapping

| Legacy (Admin) | Nest module |
|----------------|-------------|
| `POST /auth/login` | `POST /auth/staff/login` |
| `GET /records/facility` | `GET /facilities` |
| `GET /records/trainer` | `GET /trainers` |
| `GET /records/class` | `GET /classes` |
| `GET /records/session` | `GET /sessions` |
| `POST /records/booking` | `POST /bookings` |
| `GET /dashboard` | `GET /dashboard` |
| `/workflow/*` | `workflows/*` (Phase 2) |

| Legacy (Mobile) | Nest module |
|-----------------|-------------|
| `GET /member-state` | `GET /member/state` |
| `POST /member-state/bookings` | `POST /member/bookings` |
| `DELETE /member-state/bookings` | `DELETE /member/bookings/:id` |
| `POST /member-state/memberships` | `POST /member/memberships` |
| Static `gymx.ts` | `GET /catalog/*` |

---

## Execution order

1. **Scaffold** — Nest + Drizzle + config + health + stub infra modules
2. **Phase 1 APIs** — auth → facilities → trainers → classes/sessions → members/bookings → catalog → dashboard
3. **Wire frontends** — Admin App.tsx + Mobile GymxContext → new API + JWT
4. **Decommission** — remove `GYMX-Admin-Portal/artifacts/api-server`, `GYMX-Mobile/artifacts/api-server`
5. **Infra** — Redis cache, BullMQ events, WebSockets, M-Pesa/SMS

---

## Database tables (Phase 1)

`facilities`, `staff_users`, `staff_facility_assignments`, `trainers`, `trainer_facility_assignments`, `class_templates`, `class_sessions`, `session_availability`, `members`, `memberships`, `bookings`, `payments`, `refresh_tokens`

Phase 2: `membership_applications`, `check_ins`, `temporary_passes`, `wods`, `safety_notes`, `cafe_orders`, `workflow_events`

---

## Do not delete until

- [ ] Logic inventory reviewed ([LOGIC-AND-INTERCONNECTIONS.md](./LOGIC-AND-INTERCONNECTIONS.md))
- [ ] Phase 1 Nest parity for bookings + auth
- [ ] Admin + Mobile wired and smoke-tested
- [ ] This checklist updated in [TRACKING.md](./TRACKING.md)
