# GYMX demo users and passwords

Local seed accounts for the Admin Portal (staff) and the member mobile app.

**Shared password for every seeded login:** `passwordhere`

Override with `SEED_PASSWORD` in `gymx-backend/.env` before running `npm run db:seed`.

These are **development credentials only**. Do not use them in production.

---

## How to sign in

| App | Endpoint | Who |
|-----|----------|-----|
| Admin Portal | `POST /api/v1/auth/staff/login` | Staff, managers, coaches, bar |
| Member mobile app | `POST /api/v1/auth/member/login` | Customers / members |
| Guest browse | No login | Public catalog: facilities, schedule, trainers |

Re-seed after changing passwords:

```bash
cd gymx-backend
npm run db:setup
```

---

## Admin Portal — staff

Login URL: Admin web app → staff email + password.

| Name | Email | Password | Role | Typical screens | Home facility |
|------|-------|----------|------|-----------------|---------------|
| Rohit Sharma | `rohit@gymx.com` | `passwordhere` | admin | All screens | All |
| Wouter Visser | `wouter@gymx.com` | `passwordhere` | manager | Dashboard, facilities, members, reports | All |
| Brenda Njoroge | `brenda@gymx.com` | `passwordhere` | reception | Front desk, check-in, applications, bookings | Westlands |
| Elijah Ongeri | `elijah@gymx.com` | `passwordhere` | coach | Coach roster, WOD, timetable | Westlands |
| Sarah Otieno | `sarah.bar@gymx.com` | `passwordhere` | bar | Café / bar orders | — |

---

## Trainers / coaches

Trainers appear in the member app catalog. They also have **coach** staff logins for the Admin Portal.

| Name | Staff login (Admin) | Password | Role | Specialty | Facility |
|------|---------------------|----------|------|-----------|----------|
| Rahul Verma | `rahul@gymx.com` | `passwordhere` | coach | Strength & conditioning | Westlands |
| Emily Tran | `emily@gymx.com` | `passwordhere` | coach | Yoga & mobility | Kilimani |
| Jordan Kim | `jordan@gymx.com` | `passwordhere` | coach | HIIT & performance | Westlands |
| Nina Shah | `nina@gymx.com` | `passwordhere` | coach | Pilates & control | Kilimani |
| Elijah Ongeri | `elijah@gymx.com` | `passwordhere` | coach | Programming / WOD author | Westlands |

Trainers do **not** log into the member mobile app. Use the staff emails above on the Admin Portal.

---

## Mobile app — customers

Login: member mobile app → member email + password.

| Name | Email | Password | Plan | Status | What to test |
|------|-------|----------|------|--------|--------------|
| Samantha Lee | `samantha.lee@email.com` | `passwordhere` | Unlimited (VIP) | Active member | Home, booked class, QR check-in, café order, payments |
| Mercy Wanjiku | `mercy.w@email.com` | `passwordhere` | Standard / drop-in | Active + temporary pass | Guest-style member with a paid day pass |
| Guest Drop-in | `guest.dropin@email.com` | `passwordhere` | Drop-in | Active, no membership | Browse + book extra / drop-in classes without a membership |

### Guest without an account

No email or password. Open the catalog as anonymous:

- Nearby gyms (Westlands, Kilimani, Alpha Fit Harlequins)
- Class schedule
- Apply for membership from the app

### Membership application (not a login yet)

| Name | Email | Password | Status |
|------|-------|----------|--------|
| Alex Kiprop | `alex.kiprop@email.com` | — | Pending KYC review — no mobile login until reception approves |

Staff review this as **Brenda** (`brenda@gymx.com`) on Applications.

---

## Quick copy-paste

```text
# Admin
rohit@gymx.com          / passwordhere   (admin)
wouter@gymx.com         / passwordhere   (manager)
brenda@gymx.com         / passwordhere   (reception)
elijah@gymx.com         / passwordhere   (coach)
sarah.bar@gymx.com      / passwordhere   (bar)

# Trainers (Admin coach login)
rahul@gymx.com          / passwordhere
emily@gymx.com          / passwordhere
jordan@gymx.com         / passwordhere
nina@gymx.com           / passwordhere

# Mobile customers
samantha.lee@email.com  / passwordhere
mercy.w@email.com        / passwordhere
guest.dropin@email.com   / passwordhere
```
