# GYMX — Tracking & Corrections

> **Your space.** Add notes, decisions, meeting outcomes, and "are we on track?" checkpoints here.  
> The AI and team should read this before major implementation steps.

---

## How to use this file

1. Add dated entries under **Log** when something changes (scope, customer, pricing, tech choice).
2. Update **Checklist** as phases complete.
3. Use **Corrections** to fix wrong assumptions in other docs (context, logic, architecture).
4. Use **Kenya setup notes** for real gym details (addresses, M-Pesa till, staff names).

---

## Current phase

**Phase:** Pre-build — documentation + git + logic inventory complete  
**Next:** Scaffold `gymx-backend` (NestJS + Drizzle + Phase 1 modules)

---

## Checklist

### Documentation
- [x] Project context (Kenya market)
- [x] Logic & interconnection inventory
- [x] Architecture plan (NestJS)
- [x] Alpha Fit product spec & workflows (client pitch reference)
- [x] Demo users & passwords (`docs/DEMO-USERS.md`)
- [x] Git repo initialized
- [x] GitHub remote pushed — https://github.com/hassankirwa/GYMX

### Backend (pending)
- [ ] NestJS scaffold + Drizzle schema
- [ ] Auth (JWT staff + member)
- [ ] Phase 1 CRUD APIs
- [ ] Catalog API (replace mobile static data)
- [ ] Wire Admin portal
- [ ] Wire Mobile app
- [ ] Redis + BullMQ + WebSockets
- [ ] M-Pesa + SMS

### Legacy decommission (do NOT tick until cutover verified)
- [ ] Remove Admin `artifacts/api-server`
- [ ] Remove Mobile `artifacts/api-server`

---

## Log

<!-- Add entries newest-first -->

### 2026-08-25
- Chose **TypeScript NestJS** over Laravel for unified backend
- Chose **clean REST + JWT** (no compatibility shim for `/records/{kind}`)
- Chose **Kenya slugs** (westlands, kilimani, harlequins) as canonical facility IDs
- Captured full logic inventory before any legacy file deletion
- Unified git repo `GYMX` under github.com/hassankirwa
- Added **Alpha Fit @ Harlequins** as primary reference customer — full pitch spec in `ALPHA-FIT-*.md`
- Key integrations to evaluate: **Virtuagym** (existing booking), **M-Pesa Daraja**, Africa's Talking SMS
- Pricing reference: Unlimited ~KES 12,000/mo, Corporate ~KES 9,500, drop-in specialty KES 2,500

---

## Corrections

<!-- When something in PROJECT-CONTEXT, LOGIC-AND-INTERCONNECTIONS, or ARCHITECTURE-PLAN is wrong, note it here -->

| Date | Doc | Correction |
|------|-----|------------|
| | | *(add rows as needed)* |

---

## Kenya setup notes

<!-- Real operational details for your gym(s) — fill in as you go -->

| Field | Value |
|-------|-------|
| Operator / brand | Alpha Fit Ltd |
| Primary facility | Kenya Harlequins Rugby Club, Ngong Road |
| Address | Ngong Road, Nairobi |
| Phone | 07 488 14 070 |
| Email | info@alphafit-ltd.com |
| M-Pesa paybill / till | |
| Typical monthly membership (KES) | |
| Class types offered | |
| Staff roles on site | |
| Target launch date | |

---

## "Are we on track?" review prompts

Use these when reviewing with stakeholders:

1. Does the member app flow match how Kenyan members actually join and pay (M-Pesa first)?
2. Are facility names and prices in KES, not EUR/USD demo data?
3. When a member books, does the coach see the roster without manual refresh?
4. Can reception deny entry for expired membership and issue a day pass?
5. Is there one database with one booking truth?

---

## Your notes

<!-- Paste free-form text below this line -->



