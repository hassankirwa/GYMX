# Alpha Fit — Detailed Screen Workflows & Flowcharts

> Companion to [ALPHA-FIT-PRODUCT-SPEC.md](./ALPHA-FIT-PRODUCT-SPEC.md).  
> ASCII wireframes and step-by-step flows for pitch, design, and NestJS event modeling.

---

## 1. Complete system architecture (guest → pass)

```
+------------------------------------------------------------------+
|                     GUEST / UNREGISTERED USER                     |
+------------------------------------------------------------------+
                              |
                              v
                    [ 1. Location Selection ]
                   (Harlequins Rugby Club, etc.)
                              |
                              v
                    [ 2. Main Discovery Hub ]
                              |
         +--------------------+--------------------+
         |                    |                    |
         v                    v                    v
  (Browse Schedule)   (Apply Membership)   (Ancillary Services)
         |                    |                    |
         v                    v                    v
  [ Session Type ]      [ Plan Tier ]         Physio / Bar
  • Included            • Unlimited
  • Add-On / Clinic     • 10-Class Pack
  • Drop-In             • Corporate
         |                    |
         v                    v
  [ Guest Checkout ]    [ Digital Onboarding ]
  • Name & phone        • Health info + waiver
  • Liability sign      • ID / corporate doc
         |                    |
         v                    v
    [ M-Pesa Express ]  [ Auto-Pay Mandate ]
         |                    |
         +---------+----------+
                   |
                   v
            [ TRANSACTION SUCCESS ]
                   |
                   v
           [ Generate Dynamic Pass ]
           • Guest single-use QR
           • Member digital QR
           • Service ticket (bar/physio)
```

---

## 2. Real-time synchronization map

| Customer action | System event | Admin / staff UI |
|-----------------|--------------|------------------|
| Scans QR at gate | `CheckInRequested` | Reception kiosk — validate, unlock |
| Books class slot | `BookingCreated` | Coach roster — add name, safety flags |
| Pre-orders smoothie | `CafeOrderCreated` | Barista POS — kitchen ticket |
| Submits membership | `ApplicationSubmitted` | KYC queue — verify docs, activate mandate |
| Logs health note | `SafetyNoteUpdated` | Coach roster — injury badge |
| Coach publishes WOD | `WodPublished` | Member home — today's workout |

**NestJS implementation (planned):** Domain event → BullMQ job → WebSocket channel push.

---

## 3. Workflow A — Location & session booking

### Screen 1: Location picker

```
┌──────────────────────────────────────────────────┐
│ [<] SELECT FACILITY                              │
├──────────────────────────────────────────────────┤
│ 📍 Near Ngong Road, Nairobi                      │
│                                                  │
│ [x] Alpha Fit HQ - Harlequins Rugby Club         │
│     • Distance: 1.2 km                           │
│     • Floor Traffic: 🟢 Moderate (42%)           │
│                                                  │
│ [ ] Alpha Fit Express - Upper Hill               │
│     • Distance: 4.5 km                           │
│     • Floor Traffic: 🔴 Busy (88%)               │
│                                                  │
│ [ CONTINUE TO SCHEDULE ]                         │
└──────────────────────────────────────────────────┘
```

### Screen 2: Interactive schedule

```
┌──────────────────────────────────────────────────┐
│ ALPHA FIT HQ | SCHEDULE              [ Filter ]  │
├──────────────────────────────────────────────────┤
│ < AUG 25, 2026 >                                 │
│ [ Mon ]  ( TUE )  [ Wed ]  [ Thu ]  [ Fri ]      │
│                                                  │
│ 05:30 PM - FUNCTIONAL FITNESS                    │
│ Coach: Sybren Jansma | 18/20 slots               │
│ 🏷️ INCLUDED IN YOUR TIER  [ BOOK INSTANTLY ]     │
│                                                  │
│ 07:00 PM - CALISTHENICS CLINIC                   │
│ Coach: Reese Dunn | 8/12 slots                   │
│ 🏷️ ADD-ON  [ RESERVE - KES 1,000 ]               │
└──────────────────────────────────────────────────┘
```

### Screen 3: Booking & payment modal

```
┌──────────────────────────────────────────────────┐
│ [X] CONFIRM BOOKING                              │
├──────────────────────────────────────────────────┤
│ SESSION: Calisthenics & Gymnastics Clinic        │
│ DATE: Tue, Aug 25 | 07:00 PM                     │
│                                                  │
│ ( ) Non-Member Drop-In .............. KES 2,500  │
│ (•) Standard Member Discount ........ KES 1,000  │
│ ( ) VIP Tier Member ................. FREE       │
│                                                  │
│ [ M-Pesa Express (*8890)                       ] │
│ [ PAY KES 1,000 & CONFIRM ]                      │
└──────────────────────────────────────────────────┘
```

---

## 4. Workflow B — Membership onboarding

### Plan selection → KYC → M-Pesa mandate

```
Plan Selection          Digital Onboarding           M-Pesa Mandate
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│ Unlimited    │       │ Name, phone,     │       │ First debit today│
│ KES 12,000/mo│  -->  │ emergency,       │  -->  │ Recurring: 25th  │
│ Corporate    │       │ medical notes,   │       │ Authorize PIN    │
│ KES 9,500/mo │       │ corp ID upload,  │       │                  │
│              │       │ liability waiver │       │ Pending OR Active│
└──────────────┘       └──────────────────┘       └──────────────────┘
                                                          |
                                                          v
                                                   Admin KYC Review
                                                   (if corporate/custom)
```

---

## 5. Workflow C — Reception QR check-in

```
Scanner View                    Verification Result
┌──────────────────┐           ┌──────────────────────────────┐
│ CAMERA ACTIVE    │           │ ALEX KIPROP (#AF-8942)       │
│ Align QR in box  │    -->    │ Tier: Unlimited Corporate    │
│ Manual search    │           │ Status: ACTIVE               │
└──────────────────┘           │ Booked: 5:30 PM Functional │
                               │ ⚠️ Right Shoulder            │
                               │ [ UNLOCK ] [ OVERRIDE ]      │
                               └──────────────────────────────┘
```

**Rules (from GYMX prototype — port to Nest):**

- Allow if membership Active OR valid temporary pass
- Deny if expired — reception can override
- Duplicate `access` event for audit
- Emit `check_in` workflow event

---

## 6. Workflow D — Coach floor roster

```
Active Roster                           Safety Drawer
┌─────────────────────────┐            ┌─────────────────────────┐
│ FUNCTIONAL FITNESS 5:30 │            │ ALEX KIPROP             │
│ 15 Members|2 Drop|1 Add │     -->    │ Shoulder impingement    │
│ [✓] Alex    ⚠️ SHOULDER  │            │ Scale: Landmine Press │
│ [✓] Sarah   💳 PAID      │            │ Log PR: [100 kg] SAVE  │
│ [ ] David   🆕 FIRST      │            └─────────────────────────┘
│ [ MARK ALL PRESENT ]     │
└─────────────────────────┘
```

**Attendance states:** Present | No-show | Cancelled  
**On Present:** increment member visit count

---

## 7. Workflow E — Barista fulfillment

```
Order Queue                         Push to member
┌─────────────────────────┐        ┌─────────────────────────┐
│ ORDER #108 | 06:30 PM   │        │ 🥤 Your shake is ready  │
│ Alex Kiprop (Paid app)  │  -->   │ at the Alpha Fit Bar    │
│ Whey + Espresso         │        └─────────────────────────┘
│ [Preparing] [Ready]     │
└─────────────────────────┘
```

**Status transitions:** New → Preparing → Ready → Collected (or Cancelled)

---

## 8. Admin modules — extended workflows (Phase 2+)

### Staff rostering & shift management

```
Manager assigns coach → slot on timetable
Coach requests cover → another coach accepts
→ Schedule updates + notify booked members
→ Hours logged for payroll
```

### M-Pesa reconciliation

```
Incoming paybill SMS/API → match confirmation code to member
Unmatched → flag for Brenda at reception
Corporate batch → generate invoices + payment tracking
```

### Equipment & maintenance

```
Scan equipment QR → log issue or service
Usage counter threshold → preventative service alert
Daily checklist: floor sanitize, Kids Area, evening reset
```

### Physio & nutrition (1-on-1)

```
Member books specialist slot (outside class timetable)
Therapist: calendar, notes, rehab progress
Nutritionist: meal plans, InBody/caliper logs
```

### Retention & safety

```
50/100/250 class milestones → push badge
Attendance drop >50% MoM → coach check-in task
Incident report: timestamp, photo, witnesses
Emergency dial from roster entry
```

---

## 9. GYMX prototype coverage checklist

Use when building NestJS modules — tick when Alpha Fit parity achieved:

### Customer app
- [ ] Location picker with occupancy
- [ ] Schedule with included/add-on/drop-in badges
- [ ] Tier-aware checkout modal
- [ ] Guest drop-in → M-Pesa → temp QR
- [ ] Membership apply → KYC upload → pending status
- [ ] Profile: medical notes, M-Pesa, family switcher
- [ ] WOD on home from API
- [ ] Café pre-order
- [ ] Digital member QR

### Admin / staff
- [ ] Executive dashboard (KES, M-Pesa, churn)
- [ ] Front desk scan + live feed
- [ ] KYC approve/reject/correct
- [ ] Coach roster + safety + attendance
- [ ] WOD programming studio
- [ ] Café queue + status transitions
- [ ] Real-time events (WebSocket)

### Phase 3+
- [ ] Virtuagym sync or migration path
- [ ] Shift management & cover requests
- [ ] M-Pesa reconciliation dashboard
- [ ] Equipment asset QR logs
- [ ] Physio/nutrition calendars
- [ ] Incident & emergency workflows

---

## 10. Event catalog (for NestJS / BullMQ)

Suggested domain events to implement:

| Event | Payload highlights | Subscribers |
|-------|-------------------|-------------|
| `ApplicationSubmitted` | memberId, planId, documents | KYC queue, audit |
| `ApplicationReviewed` | action, memberStatus | push to member, audit |
| `BookingCreated` | sessionId, memberId, tier, dropIn | roster cache, coach WS |
| `BookingCancelled` | bookingId, spots restored | roster, member push |
| `CheckInRecorded` | memberId, result, facility | front desk WS, access log |
| `SafetyNoteUpdated` | memberId, alert | coach roster refresh |
| `WodPublished` | wodId, date, facility | member home cache, push |
| `CafeOrderCreated` | orderId, items, pickupTime | barista WS |
| `CafeOrderStatusChanged` | orderId, status | member push if Ready |
| `PaymentReceived` | mpesaCode, amount, memberId | reconciliation, receipt |
| `MemberInactiveDetected` | memberId, daysSinceVisit | retention job, coach task |

---

## Related

- [ALPHA-FIT-PRODUCT-SPEC.md](./ALPHA-FIT-PRODUCT-SPEC.md)
- [LOGIC-AND-INTERCONNECTIONS.md](./LOGIC-AND-INTERCONNECTIONS.md)
