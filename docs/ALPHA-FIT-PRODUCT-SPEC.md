# Alpha Fit — Product Specification & Client Pitch Reference

> **Primary reference customer** for GYMX mobile + admin platform.  
> Use this doc to validate features, wireframes, and staff workflows against the NestJS build.  
> **Your corrections:** [TRACKING.md](./TRACKING.md)

**Facility:** Kenya Harlequins Rugby Club, Ngong Road, Nairobi  
**Contact:** 07 488 14 070 · info@alphafit-ltd.com  
**Booking (current):** Virtuagym platform + reception desk

---

## 1. Brand & training model

Alpha Fit is a **community-driven functional training gym** focused on long-term physical, mental, and athletic adaptation.

### Core methodology

| Pillar | Description |
|--------|-------------|
| Constantly varied programming | Weightlifting + gymnastics (calisthenics) + metabolic conditioning |
| Energy pathways | Aerobic and anaerobic systems — endurance, strength, explosive power |
| Process-driven | Lifestyle and body composition through habit-building, not quick fixes |

### Classes & services

- **Group:** Functional Fitness, HIIT, Bootcamp, Kickboxing, Weightlifting, Powerlifting, Yoga, Dance
- **Specialized:** Corporate programs, rugby/athletic training, physiotherapy, nutrition
- **Facility:** ~600 m² open gym, custom Netherlands equipment, Kids Area, on-site bar

### Key people (pitch personas)

| Role | Names |
|------|-------|
| Management | Sybren Jansma, Wouter Visser |
| Reception | Brenda |
| Coaches | Elijah Ongeri, Joan Mumbi, Edmund Mujumba, Reese Dunn |

---

## 2. Member mobile app — feature hubs

### Hub 1: Home & daily dashboard

- Today's WOD preview, movement breakdowns, energy pathways
- Upcoming booked classes — 1-tap check-in or cancel
- Community feed: Wall of Fame, announcements, workshops

### Hub 2: Class booking & schedule

- Interactive timetable (Virtuagym integration target)
- Filter by type (Functional Fitness, HIIT, Kickboxing, Yoga, Powerlifting) or trainer
- Live capacity + waitlists
- Calendar sync (iOS/Android)

### Hub 3: Performance & athletic tracking

- PR loggers (lifts, benchmark WOD times, calisthenics)
- Body composition trends
- Opt-in leaderboards

### Hub 4: Membership & ancillary services

- Physio + nutrition booking
- Digital QR access pass (Harlequins facility)
- Bar/café pre-order
- Corporate / Kids account switcher

### Additional high-value features (pitch)

| Category | Features |
|----------|----------|
| Revenue & retention | In-app shop, M-Pesa/card renewals, Alpha Points loyalty, referrals |
| Coach connection | 1-on-1 messaging, private PT booking, rugby conditioning |
| Smart facility | Peak hours occupancy, push alerts (class, waitlist, weather) |
| Community | Workout partner matcher, workshop/event ticketing |
| Integrations | Apple Health, Google Fit, Garmin, WHOOP; HR zone gym screens |
| Retention automation | Win-back (7–14 day inactive), targeted clinic invites |
| Onboarding | Digital waivers, health questionnaires |

---

## 3. Session & pricing terminology

| Type | Definition | Pricing logic |
|------|------------|---------------|
| **Included class** | Standard membership sessions (Functional Fitness, HIIT, Bootcamp) | Free on standard+ tier |
| **Add-on / specialty** | Physio, gymnastics clinics, powerlifting workshops | Guest: full price · Standard member: discount · VIP: included |
| **Drop-in** | Single session, no subscription | One-time M-Pesa payment → day/slot QR pass |

### Schedule badges (UX)

- 🟢 Included with your plan — 1-tap book
- 🔵 Add-on session — member vs non-member price
- 🟡 Drop-in available — guest rate

---

## 4. Customer onboarding architecture

```mermaid
flowchart TB
  Landing[Entry / Landing]
  Guest[Continue as Guest]
  Member[Member Sign-In]
  Locations[Browse Nearby Gyms]
  SelectGym[Select Gym Location]
  Schedule[Browse Schedule]
  Apply[Apply for Membership]
  Dashboard[Dashboard / QR Pass]

  Landing --> Guest
  Landing --> Member
  Guest --> Locations
  Member --> SelectGym
  Locations --> Schedule
  Locations --> Apply
  SelectGym --> Dashboard
  Dashboard --> Schedule

  Schedule --> Included[Included Session]
  Schedule --> Addon[Add-On Session]
  Schedule --> DropIn[Drop-In Booking]

  Included --> MemberBook[1-Tap Book]
  Addon --> TierCheckout[Discounted / Full Fee]
  DropIn --> MpesaGuest[M-Pesa Express]

  Apply --> PlanTier[Select Plan Tier]
  PlanTier --> KYC[Upload ID / KYC]
  KYC --> MpesaMandate[M-Pesa Auto-Pay]
  MpesaMandate --> AdminApproval[Admin Approval / Active Pass]

  MpesaGuest --> GuestQR[Guest QR Pass]
  TierCheckout --> Calendar[Calendar Sync]
  MemberBook --> Calendar
```

### Guest flow

1. Browse schedule without account
2. Tap open slot → name, phone, emergency contact
3. M-Pesa Express one-time payment
4. Single-use QR valid for that day/time slot

### Membership application flow

1. Compare tiers: Unlimited, 10-Class Pack, Corporate, Student
2. Digital onboarding: details, emergency contact, photo, waiver, health questionnaire
3. Corporate ID upload if applicable
4. M-Pesa recurring mandate or card
5. Instant activation (standard) or **Pending Verification** (corporate/custom)

### Guest → member conversion

- After drop-in: offer to credit fee toward first month if upgrade within 48h
- Guest history migrates to permanent profile

---

## 5. Customer screen wireframes (reference)

### Daily member hub

```
+--------------------------------------------------+
|  [≡] ALPHA FIT                       [QR Code]   |
+--------------------------------------------------+
|  WELCOME BACK, ALEX                              |
|  TODAY'S WOD: "NGONG ROAD BURN"                  |
|  • 5 Rounds: 15 KB Swings, 400m Run              |
|  [ View Movement Standards ]                     |
|  YOUR UPCOMING CLASS                             |
|  Functional Fitness w/ Sybren | Today 5:30 PM    |
|  [ Cancel Slot ]        [ Add to Calendar ]      |
|  QUICK ACTIONS                                   |
|  [ Book Class ]  [ Pre-Order Smoothie ]  [ PRs ] |
+--------------------------------------------------+
|  [Home]    [Schedule]    [Progress]   [Shop]     |
+--------------------------------------------------+
```

### Location discovery

```
+--------------------------------------------------+
| [<] FIND A LOCATION                  [Map View]  |
+--------------------------------------------------+
|  NEARBY GYMS                                     |
|  ALPHA FIT - HQ (HARLEQUINS RUGBY CLUB)          |
|  Ngong Road (1.2 km) | Floor: Moderate 45%       |
|  [ View Schedule ]    [ Apply Membership ]       |
+--------------------------------------------------+
```

### Profile & settings modules

- Identity, member ID, QR pass, tier, facility
- Emergency & medical notes → **surfaces on coach roster**
- Athletic benchmarks (1RM, 5k, pull-ups)
- M-Pesa/card, auto-renewal, invoices
- Notification prefs, wearables, biometrics, family switcher

### Schedule module

- Month/day picker, category filters
- ~89 classes/week reference scale
- Workshops block (e.g. Calisthenics with Reese Dunn)

### Other core pages

| Page | Purpose |
|------|---------|
| Analytics & progress | Classes/month, calories (~374/class ref), strength/endurance trends |
| Shop & refreshment | Smoothie pre-order, merch, class packs, drop-ins |
| Coach admin (member-facing toggle) | N/A on member app — separate staff portal |

---

## 6. Customer → staff real-time architecture

```mermaid
flowchart LR
  subgraph customer [Customer App]
    A1[Apply Membership]
    A2[Book Class]
    A3[Scan QR]
    A4[Pre-order Café]
    A5[Log Health Note]
  end

  subgraph staff [Staff Admin Portal]
    S1[KYC Review]
    S2[Coach Roster]
    S3[Front Desk Feed]
    S4[Barista Queue]
    S5[Safety Alert on Roster]
    S6[WOD on Member Home]
  end

  A1 -->|event| S1
  A2 -->|event| S2
  A3 -->|event| S3
  A4 -->|event| S4
  A5 -->|event| S5
  S6 -.->|publish| customer
```

| Customer action | Staff outcome |
|-----------------|---------------|
| Applies for membership | KYC queue → approve/reject/correct |
| Books class / drop-in | Roster auto-populates |
| Scans front-desk QR | Live entry feed + gate |
| Pre-orders smoothie | Barista ticket queue |
| Logs injury/health note | Coach safety badge on roster |
| Coach publishes WOD | Member home screen |

**GYMX prototype status:** Admin workflows exist in isolation; **no real-time link from mobile**.

---

## 7. Admin & coach screens (full matrix)

| Module | Primary user | Core functions |
|--------|--------------|----------------|
| Executive dashboard | Wouter, Sybren | MRR, drop-in sales, bar/merch, occupancy, churn risk, M-Pesa export |
| Front-desk kiosk | Brenda | QR scan, manual lookup, gate override, temp pass, live entry feed |
| Coach roster | Elijah, Joan, Edmund | Attendance, injury flags, first-class markers, drop-in/add-on counts, PR logging |
| Programming studio | Head coach | WOD publish, videos, scaling, energy pathway tags |
| Membership & KYC hub | Back-office | Pending applications, corporate doc verify, freeze/upgrade/refund |
| Bar & café POS | Barista | Order queue, preparing→ready→push, inventory alerts |
| Facility maintenance | Fredrick, Tyson | Equipment issues, sanitation checklists, Kids Area inspection |

### Extended processes (future / Phase 2+)

| Process | Description |
|---------|-------------|
| Staff rostering & shifts | 89 classes/week scheduling, cover requests, payroll hours |
| M-Pesa reconciliation | Match paybill/till codes to members; flag unmatched |
| Equipment asset lifecycle | QR tags on gear, usage counters, preventative service |
| 1-on-1 specialist scheduling | Physio calendars, nutrition desk, InBody logs |
| Member engagement | Milestone badges (50/100/250 classes), inactivity alerts |
| Safety & incidents | Injury reports, emergency contact dial from roster |

---

## 8. Master functionality matrix

| Function | Customer app | Coach view | Reception | Back-office |
|----------|--------------|------------|-----------|-------------|
| Location discovery | ✓ | assigned location | — | manage locations |
| Class booking | ✓ | roster + capacity | manual book | limits & schedules |
| QR gate access | display QR | — | scan & unlock | access logs |
| M-Pesa payments | checkout + mandate | — | OTC M-Pesa | audit & export |
| Safety & medical | log notes | badges + scale | waiver flags | liability records |
| WOD publishing | view WOD | scaling notes | — | publish studio |
| Bar pre-orders | order | — | — | prep queue |
| Retention | streaks & PRs | log PRs in class | temp passes | inactive alerts |

---

## 9. Pitch deck structure (12 slides)

1. Title & vision — community + frictionless ops
2. Member UX — WOD, Virtuagym booking, QR check-in
3. Business & revenue — M-Pesa, café, merch, referrals
4. Operations & staff — coach tools, waivers, occupancy
5. Location & discovery — multi-gym picker, floor traffic
6. Booking logic — included / add-on / drop-in tiers
7. Membership onboarding — KYC, M-Pesa mandate, corporate
8. Customer → staff sync — real-time event diagram
9. Admin screen tour — dashboard, front desk, roster, programming
10. Extended ops — shifts, M-Pesa recon, physio, retention
11. Integrations — Virtuagym, M-Pesa Daraja, wearables
12. Roadmap & GYMX delivery phases

---

## 10. Mapping to GYMX prototype (gap analysis)

| Alpha Fit spec | GYMX today | NestJS target |
|----------------|------------|---------------|
| Harlequins HQ location | Mobile: westlands/kilimani; Admin: US cities | `harlequins` slug + Kenya seed |
| Virtuagym sync | Not integrated | Phase 2 integration or replace with native schedule |
| M-Pesa | Vision only | Phase 2 payments module |
| WOD on home | Admin publish exists; mobile static | Event: WOD published → catalog API |
| Coach roster + safety | Admin `/workflow/coach` | Workflows module + WS push |
| KYC applications | Admin `/workflow/applications` | Member apply API → same workflow |
| Café pre-order | Admin café queue seeded | Member order API → queue event |
| 89 classes/week | Demo scale | Seed + performance test |
| Kids / corporate switcher | Not in prototype | Members module: linked accounts |
| Executive M-Pesa dashboard | Admin dashboard (EUR demo) | Dashboard module + KES |

---

## 11. Pricing reference (Alpha Fit market)

| Item | Indicative KES |
|------|----------------|
| Unlimited monthly | ~12,000 |
| Corporate unlimited | ~9,500 |
| Drop-in / guest specialty | 2,500 (full) |
| Member add-on clinic | 1,000 (discounted) |
| VIP add-on | Free (included) |

*Verify with client before production.*

---

## 12. External integrations to plan

| System | Purpose | Priority |
|--------|---------|----------|
| Virtuagym | Existing class booking | Evaluate: sync vs replace |
| M-Pesa Daraja | STK Push, paybill, recurring | P0 for Kenya |
| Africa's Talking | SMS reminders | P1 |
| Apple Health / Google Fit | Wearables | P2 |
| Access control hardware | Turnstile/gate | P2 (simulation in prototype) |

---

## Related docs

- [PROJECT-CONTEXT.md](./PROJECT-CONTEXT.md) — Kenya market overview
- [LOGIC-AND-INTERCONNECTIONS.md](./LOGIC-AND-INTERCONNECTIONS.md) — Current prototype business rules
- [ARCHITECTURE-PLAN.md](./ARCHITECTURE-PLAN.md) — NestJS migration plan
- [TRACKING.md](./TRACKING.md) — Decisions and corrections
