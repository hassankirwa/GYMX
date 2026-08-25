# GYMX — Project Context (Kenya)

> Living document. Update as product positioning evolves.  
> **Add your corrections in [TRACKING.md](./TRACKING.md).**

---

## Product summary

GYMX is a **multi-location gym management platform** for operators running facilities in **Nairobi, Kenya** — combining:

- **Admin & staff portal** — facilities, classes, timetables, memberships, payments, coach workflows
- **Member mobile app** — discover clubs, book classes, memberships, QR access, rewards, store
- **Unified backend (planned)** — NestJS, one PostgreSQL, JWT, real-time staff workflows

**Primary reference customer:** [Alpha Fit](https://nairobionline.com/articles/top-5-fitness-gyms-in-nairobi/) at **Kenya Harlequins Rugby Club, Ngong Road** — see full spec in [ALPHA-FIT-PRODUCT-SPEC.md](./ALPHA-FIT-PRODUCT-SPEC.md) and [ALPHA-FIT-WORKFLOWS.md](./ALPHA-FIT-WORKFLOWS.md).

Mobile prototype uses **Westlands** and **Kilimani** as fictional GYMX multi-club slugs; production target should align with **Harlequins HQ** (+ optional express locations).

---

## Kenya fitness market (research snapshot, Aug 2026)

### Market dynamics

Nairobi's fitness sector is growing quickly — driven by young professionals, social media, boutique studios, and flexible memberships. Gyms are concentrated in **Westlands**, **Kilimani**, **Upper Hill**, and along **Ngong Road**. See [The Star — wellness revolution 2025](https://www.the-star.co.ke/news/2025-12-28-inside-kenyas-wellness-revolution-in-2025).

### Typical pricing (Nairobi)

| Segment | Indicative range | Notes |
|---------|------------------|-------|
| Budget / community | KES 5,000–7,000/month | Common entry tier |
| Mid-market | KES 8,000–12,000/month | e.g. [Alpha Fit ~KES 12,000/month](https://nairobionline.com/articles/top-5-fitness-gyms-in-nairobi/) |
| Premium / boutique | KES 14,000+/month | AFROFIT, Momentum, club-style amenities |
| Day pass | KES 500–1,000 | Drop-in / guest access |

*Prototype UI still shows EUR (€) — **must convert to KES** for production Kenya deployment.*

### Notable Nairobi locations (competitive reference)

| Gym | Area | Relevance to GYMX |
|-----|------|-------------------|
| [Alpha Fit](https://nairobionline.com/articles/top-5-fitness-gyms-in-nairobi/) | Harlequins Rugby Club, Ngong Road | Pitch-deck reference; HIIT, kickboxing, functional fitness |
| [AFROFIT](https://adskenya.co.ke/listing/afrofit-gym-delta-chambers-dc/) | Westlands (Delta Chambers) | Premium + outdoor gym + café + recovery |
| [Ultra Fitness](https://nairobionline.com/articles/top-5-fitness-gyms-in-nairobi/) | Kilimani | CrossFit, personal training |
| [Jenga Fit](https://www.jengaleo.co.ke/gym/) | Westlands (Muthithi Rd) | Class-heavy schedule, group fitness |
| GYMX (prototype) | Westlands + Kilimani | Fictional multi-club brand in mobile app |

### Payments & compliance (Kenya)

- **M-Pesa** is the default for memberships, drop-ins, and in-app purchases (STK Push, Paybill, Till)
- Local competitors already ship M-Pesa: [Fitness254](https://www.fitness254.com/), [GymGrid](https://gymgrid.co.ke/), [EliteTeQ POS](https://eliteteqpos.com/ke/industries/gyms/)
- **KRA eTIMS** invoicing may apply for formal gym operators
- SMS reminders (renewals, class reminders) expected via Africa's Talking / similar

**GYMX status:** M-Pesa and SMS are **vision only** — not implemented in code.

---

## GYMX canonical geography (target)

When consolidating to NestJS, standardize on **Kenya facilities**:

| Slug | Display name | Location | Prototype source |
|------|--------------|----------|------------------|
| `westlands` | GYMX Westlands | Muthangari Drive, Nairobi | Mobile `gymx.ts` |
| `kilimani` | GYMX Kilimani | Argwings Kodhek Rd, Nairobi | Mobile `gymx.ts` |
| `harlequins` | Alpha Fit HQ | Kenya Harlequins RFC, Ngong Road | **Primary client reference** — see Alpha Fit spec |
| *(future)* | Additional clubs | Karen, Upper Hill, etc. | TBD |

Admin seed data (US cities: New York, Chicago, Austin) is **legacy demo data** — replace during migration.

---

## Target customer → staff workflows (product intent)

From `GYMX-Admin-Portal/attached_assets/` — **planned, not fully wired**:

| Member action | Staff outcome |
|---------------|---------------|
| Apply for membership | Reception/admin KYC review → approve/reject/correct |
| Book class / pay drop-in | Coach roster auto-populates |
| Scan QR at front desk | Reception live entry feed |
| Pre-order café item | Barista queue |
| Log injury / health note | Coach safety alert on roster |
| Coach publishes WOD | Member home screen |

---

## Competitive positioning (why build GYMX)

Local tools ([Fitness254](https://www.fitness254.com/features), [GymGrid](https://gymgrid.co.ke/)) focus on **billing, check-in, and basic member portal**.

GYMX differentiators in the vision:

- **Integrated member experience** — booking, marketplace, rewards, health tracking, café preorders
- **Role-based staff workspaces** — coach roster with safety notes, programming, front desk, audit trail
- **Multi-club discovery** — one app, many locations (Westlands, Kilimani, etc.)
- **Custom operator brand** — white-label for chains like a Harlequins-style deployment

---

## Open questions (fill in TRACKING.md)

- [ ] Primary launch customer: fictional GYMX brand vs Harlequins/Alpha Fit pilot?
- [ ] Pricing in KES tiers for Westlands vs Kilimani?
- [ ] M-Pesa provider: Daraja direct vs Paystack vs IntaSend?
- [ ] SMS provider: Africa's Talking?
