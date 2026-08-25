# GYMX — Logic & Interconnection Inventory

> **Purpose:** Preserve how the prototype works before deleting legacy Express APIs.  
> **Source files:** Admin [`gym.ts`](../GYMX-Admin-Portal/artifacts/api-server/src/routes/gym.ts), Mobile [`member-state.ts`](../GYMX-Mobile/artifacts/api-server/src/routes/member-state.ts), Admin UI [`App.tsx`](../GYMX-Admin-Portal/artifacts/claude-design/src/App.tsx), Mobile [`gymx.ts`](../GYMX-Mobile/artifacts/gymx-mobile/data/gymx.ts)

**Last captured:** 2026-08-25

---

## 1. System overview (current — disconnected)

```mermaid
flowchart LR
  subgraph admin [Admin Portal]
    AdminUI[React SPA]
    AdminAPI[Express API]
    AdminDB[(Postgres gym_records)]
    AdminUI --> AdminAPI --> AdminDB
  end

  subgraph mobile [Mobile App]
    MobileUI[Expo App]
    MobileAPI[Express API]
    MobileDB[(Postgres member sync)]
    StaticData[gymx.ts static]
    MobileUI --> StaticData
    MobileUI --> MobileAPI --> MobileDB
  end

  admin -.->|NOT CONNECTED| mobile
```

---

## 2. Entity model (admin — JSONB records)

All operational data lives in `gym_records` with a `kind` discriminator:

| Kind | Purpose | Key payload fields |
|------|---------|-------------------|
| `facility` | Gym location | name, city, status, capacity, members, trainers, classes |
| `member` | Client profile | name, email, plan, facility, visits, points, status |
| `trainer` | Coach directory | name, speciality, facilities, sessions, attendance, rating |
| `class` | Class template | name, trainer, facility, schedule, capacity, booked |
| `session` | Scheduled instance | name, date, time, trainer, facility, capacity, status |
| `booking` | Client reservation | member, class, sessionRecordId, status, dropIn, addOnPass |
| `membership` | Plan product | name, price, billing, members count, mrr |
| `pass` | Class pass product | name, price, sold, revenue |
| `program` | Multi-week block | name, detail, members |
| `package` | Promotional bundle | name, window, price, discount |
| `transaction` | Payment record | member, type, amount, method, status |
| `access` | Door/entry event | member, facility, event, result |
| `staff` | Staff profile (links to login) | name, email in separate table; facilities[] in payload |
| `application` | Membership KYC | member, email, plan, documents[], status, kyc |
| `checkin` | Front desk visit | member, facility, method, result, reason |
| `temporary_pass` | Day pass | member, facility, passType, expiresAt, status |
| `wod` | Daily programming | title, workout, standards, scaling, status |
| `safety_note` | Coach alert | member, alert, guidance, status |
| `cafe_order` | Preorder | orderNumber, member, items, status |
| `workflow_event` | Audit log | eventType, entityType, summary, actor |

**Dedicated workflow kinds** cannot be created via generic `POST /records/{kind}` — must use workflow endpoints (405 otherwise).

---

## 3. Entity relationships

```mermaid
erDiagram
  Facility ||--o{ ClassTemplate : hosts
  Trainer ||--o{ ClassTemplate : teaches
  ClassTemplate ||--o{ Session : scheduled_as
  Session ||--o{ Booking : has
  Member ||--o{ Booking : makes
  Member ||--o{ Membership : holds
  Member ||--o{ Application : submits
  Member ||--o{ SafetyNote : has
  Member ||--o{ CheckIn : generates
  StaffUser ||--o{ StaffFacilityAssignment : scoped_to
  Session ||--o{ Wod : optional_programming
  Member ||--o{ CafeOrder : places
```

### Naming links (admin — string/name based, fragile)

- Class → trainer: **trainer name string** (e.g. "Rahul Verma")
- Class → facility: **facility name string** (e.g. "GYMX Downtown")
- Booking → member/class: resolved via `findNamedRecord()` on create
- Booking → session: `sessionRecordId` (auto-created if missing)
- Coach scope: staff record `facilities[]` matched to session `facility` string

### Mobile — separate IDs

- `clubId`: `westlands`, `kilimani` (slug)
- `classId`: `strength-1`, `yoga-1`, etc.
- Member identity: **email only** (no password)

**No FK between admin numeric IDs and mobile string IDs today.**

---

## 4. RBAC — staff roles

### API permissions (`rolePermissions` in gym.ts)

| Role | View | Edit |
|------|------|------|
| admin | * | * |
| manager | * | * |
| reception | member, booking, class, application, checkin, temporary_pass, access | application, checkin, temporary_pass |
| coach | class, wod | wod |
| trainer | class, wod | wod |
| bar / barista | cafe_order | cafe_order |

### UI screen access (`canOpenScreen` in App.tsx)

| Role | Screens |
|------|---------|
| admin / manager | All |
| reception | dashboard, frontdesk, applications, members, bookings, access |
| coach / trainer | dashboard, coach, programming, timetable, classes |
| bar / barista | dashboard, cafe |

### Coach facility scoping

- `assignedCoachFacilities()` loads `staff` record where email matches logged-in admin
- Coach workspace filters sessions where `session.facility` ∈ assigned facilities
- Attendance can only be recorded for sessions at assigned facilities

### Dev seed accounts

| Email | Role | Password |
|-------|------|----------|
| rohit@gymx.com | admin | passwordhere |
| wouter@gymx.com | manager | passwordhere |
| brenda@gymx.com | reception | passwordhere |
| elijah@gymx.com | coach | passwordhere |
| sarah.bar@gymx.com | bar | passwordhere |

---

## 5. Critical business rules (port to NestJS)

### 5.1 Admin booking creation (`POST /records/booking`)

1. Resolve member and class by **name** — 400 if missing
2. Begin transaction + **advisory lock** on session identity: `{classId}:{facility}:{date}:{time}`
3. Find existing session or **create new session** from class template
4. Validate session matches class/facility/date/time (409 on mismatch)
5. Count active bookings (exclude Cancelled, No-show) vs session capacity — 409 if full
6. Denormalize onto booking: memberRecordId, classRecordId, sessionRecordId, trainer, facility, date, time
7. Update class template `booked` count
8. Emit `workflow_event`: `booking_created`

### 5.2 Mobile booking (`POST /member-state/bookings`)

1. Validate email + classId
2. Ensure class exists in `gym_class_availability` (seeded from `gym-catalog.ts`)
3. Idempotent: return existing booking if same email+classId
4. Transaction: decrement `availableSpots` where > 0 (409 if none)
5. Insert booking with UUID id `booking-{uuid}`
6. Optional: insert payment record if paymentTitle/clubName/amount provided
7. Handle unique constraint race → return existing booking

**Gap:** Mobile booking does NOT create admin session/roster or workflow events.

### 5.3 Mobile cancellation

- Delete booking by id+email; increment availableSpots
- 404 if not found

### 5.4 Mobile membership purchase

- Cancel existing active membership for same email+clubId
- Create new active membership + payment record
- Tier: standard | vip

### 5.5 Front desk check-in

- Lookup member by id, name, or memberCode
- Eligible if status=Active OR has active temporary_pass
- Reception can override → allowed anyway
- Creates `checkin` + duplicate `access` record
- Emits `check_in` workflow event

### 5.6 Temporary pass

- Must be existing member
- Expires end of today (23:59:59)
- Emits `temporary_pass_issued` event

### 5.7 Application review

Actions: `approve` | `reject` | `correction`

- Only from `Pending review` or `Correction requested`
- **Approve:** create or update member → Active, link application
- **Reject / correction:** update application status only
- Emits `application_review` event

### 5.8 Coach roster (`GET /workflow/coach`)

- Load all sessions, bookings, safety_notes
- Filter sessions by coach facilities
- Build roster per session with safety note match (member name, case-insensitive)
- Count members / dropIns / addOnPasses on active roster

### 5.9 Attendance (`POST /workflow/attendance/:id`)

- Status: Present | No-show | Cancelled
- Facility check for coach/trainer
- If Present: increment member `visits`
- Emits `attendance` event
- Bookings cannot be PATCHed via generic API — must use this endpoint

### 5.10 WOD publish

- Requires title + workout
- Status Published; emits `wod_published`
- **Not pushed to mobile** in current code

### 5.11 Café order status

Valid transitions:

```
New → Preparing | Cancelled
Preparing → Ready | Cancelled
Ready → Collected
Collected → (none)
Cancelled → (none)
```

Updates `memberStatus` for member-facing copy. Emits `order_status` event.

### 5.12 Mobile class access pricing (`getClassAccess` in gymx.ts)

| classType | Member tier | Result |
|-----------|-------------|--------|
| included | standard/vip | Included (€0) |
| included | guest | Drop-In (guestPrice) |
| addon | vip | Included |
| addon | standard | Add-On (addonPrice) |
| addon | guest | Drop-In (guestPrice) |

---

## 6. Intended cross-app events (NOT implemented)

| Trigger | Expected staff effect | Current status |
|---------|----------------------|----------------|
| Member applies | Application in admin queue | Mobile UI only; no API |
| Member books class | Coach roster updates | Separate DBs |
| QR check-in | Front desk feed | Admin only |
| Café preorder | Barista queue | Admin seed only |
| Health note | Coach safety badge | Admin seed only |
| WOD publish | Member home | Admin only |

**NestJS step 5:** implement via domain events → BullMQ → WebSocket.

---

## 7. Auth differences

| | Admin | Mobile |
|---|-------|--------|
| Mechanism | Cookie session (14 days) | None |
| Password | scrypt hash | N/A |
| Identity | gym_admin_users | email string |
| Target | JWT access + refresh | JWT member auth |

---

## 8. Files to read before deleting legacy APIs

| File | Why |
|------|-----|
| `GYMX-Admin-Portal/artifacts/api-server/src/routes/gym.ts` | All admin rules + workflows |
| `GYMX-Admin-Portal/artifacts/api-server/src/lib/auth.ts` | Session + password hashing |
| `GYMX-Admin-Portal/artifacts/api-server/src/lib/gym-data.ts` | Seed data + relationships |
| `GYMX-Mobile/artifacts/api-server/src/routes/member-state.ts` | Booking/membership transactions |
| `GYMX-Mobile/artifacts/api-server/src/lib/gym-catalog.ts` | Published class availability seed |
| `GYMX-Mobile/artifacts/gymx-mobile/data/gymx.ts` | Catalog, pricing logic, Kenya clubs |
| `GYMX-Mobile/artifacts/gymx-mobile/context/GymxContext.tsx` | Client sync + AsyncStorage |
| `GYMX-Admin-Portal/attached_assets/*.txt` | Product workflow vision |

---

## 9. NestJS porting checklist

When implementing each module, verify against this doc:

- [ ] Booking: advisory lock + session auto-create + capacity
- [ ] Mobile booking: idempotent + spot decrement transaction
- [ ] RBAC: rolePermissions + canOpenScreen parity
- [ ] Coach facility scoping
- [ ] Application review state machine
- [ ] Café order transition graph
- [ ] Workflow audit events on every mutation
- [ ] Class access pricing (included/addon/drop-in)
- [ ] Unified facility slug (westlands, kilimani) across catalog + admin
