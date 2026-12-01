# 09 — Milestone and Sprint Plan

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed Delivery Plan (Stage 7 — Milestones & Sprint Boundaries)  
**Inputs:** [02-requirements.md](./02-requirements.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`–`ARCH-A6`), [07-use-cases-acceptance-criteria.md](./07-use-cases-acceptance-criteria.md), [08-product-backlog.md](./08-product-backlog.md)  
**Scope Boundary:** Delivery structuring only—no project start date, team size, working hours, or sprint velocity are invented. Sprints are organized as **relative sequential iterations** bounded by clean dependency gates and balanced relative effort points.

---

## 1. Delivery Strategy & Planning Assumptions

### 1.1 Prioritizing an End-to-End Working Booking Workflow
Rather than building every Admin UI screen before wiring checkout, the delivery plan uses a **vertical-slice strategy**:
- **Sprints 1–2 (`M1`–`M2`):** Establish MongoDB Atlas replica-set schemas/indexes, Better Auth same-origin sessions, pure domain overlap/fare logic, Master Data APIs + seed data, and the public Multi-Stop Search + interactive `2+2` (`1–100`) Seat Grid.
- **Sprint 3 (`M3` — Core MVP Milestone):** Deliver the **complete end-to-end Passenger online booking workflow** (Search → `2+2` Seat Selection → SSLCommerz Sandbox Checkout → Server Validation & Atomic `seatLegAllocations` Commit → Isolated Confirmation Email → Printable E-Ticket, plus fail/cancel/conflict handling).
- **Sprint 4 (`M4`):** Complete all staff workflows—Operator Counter Booking (`COUNTER_CASH`), PNR Verification, Trip Manifest, Admin Master Data UI, Admin Operator Provisioning, Admin Dashboard, and the `ARCH-A6` Manual Refund Reconciliation portal.
- **Sprint 5 (`M5`):** Execute concurrency stress testing, RBAC security/E2E sign-off (`AC-E2E-01`–`06`), CI automation, and two-project Vercel production release.

### 1.2 Documented Planning Assumptions (No Invented Schedule Parameters)
| ID | Unknown Parameter | Planning Assumption Applied |
| :--- | :--- | :--- |
| **PA-01** | **Project Start Date** | Unknown; not invented. All milestones use relative labels (`Sprint 1`–`Sprint 5`, `M1`–`M5`). |
| **PA-02** | **Team Size & Roles** | Unknown; not invented. Tasks are cleanly tagged by layer (Backend, Frontend, Database, Testing, DevOps) so a solo developer can run sequentially or a 2-person (FE + BE) team can parallelize within each sprint. |
| **PA-03** | **Working Hours & Sprint Capacity** | Unknown; not invented. Relative effort points (`114 pts` total) are balanced roughly evenly across core build sprints (`25–27 pts` per sprint) with an intentionally lighter stabilization/release sprint (`11 pts`) for bug fixes and live sandbox verification. |
| **PA-04** | **External Sandbox Provisioning** | Assumes MongoDB Atlas M0+ replica-set cluster, SSLCommerz Sandbox test store credentials, and Brevo/SMTP (or `console` dev mode) are available before Sprint 1 / Sprint 3 respectively. |

---

## 2. Epic-to-Milestone Relationship Diagram

```mermaid
flowchart LR
    subgraph Epics["Product Epics (EP-01 to EP-08)"]
        EP01["EP-01: Platform Foundation & DB Schema"]
        EP02["EP-02: Auth, Better Auth RBAC & Accounts"]
        EP03["EP-03: Admin Master Data & Trip Schedules"]
        EP04["EP-04: Domain Engine, Search & 2+2 Seat Grid"]
        EP05["EP-05: Online Checkout, SSLCommerz & Atomic TX"]
        EP06["EP-06: Confirmation Emails & Passenger E-Tickets"]
        EP07["EP-07: Operator Counter, PNR & Manifest"]
        EP08["EP-08: Admin Dashboard, Manual Refunds & Release"]
    end

    subgraph Milestones["Delivery Milestones (M1 to M5)"]
        M1["M1 / Sprint 1: Foundation, Auth API & Domain Engine (26 pts)"]
        M2["M2 / Sprint 2: Master Data APIs, Search & 2+2 Seat Grid (27 pts)"]
        M3["M3 / Sprint 3: End-to-End Online Booking & E-Tickets (25 pts)"]
        M4["M4 / Sprint 4: Operator Workspace & Full Admin Portals (25 pts)"]
        M5["M5 / Sprint 5: Concurrency QA, Security & Vercel Release (11 pts)"]
    end

    EP01 --> M1
    EP02 --> M1
    EP04 --> M1

    EP02 --> M2
    EP03 --> M2
    EP04 --> M2

    EP05 --> M3
    EP06 --> M3

    EP02 --> M4
    EP03 --> M4
    EP07 --> M4
    EP08 --> M4

    EP05 --> M5
    EP07 --> M5
    EP08 --> M5
```

---

## 3. Milestones & Sprint Breakdown

### Summary Matrix

| Milestone | Sprint | Primary Objective | Tasks Included | Task Count | Relative Effort | Key Vertical Slice Unlocked |
| :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| **M1** | **Sprint 1** | Foundation, Schema, Better Auth & Pure Domain Engine | `TASK-01`, `02`, `03`, `04`, `05`, `06`, `07`, `10` | 8 | `26 pts` | Running `/client` + `/server` proxy, MongoDB Atlas indexed + seeded, Auth & RBAC working, domain math unit-tested. |
| **M2** | **Sprint 2** | Master Data APIs, Multi-Stop Search & `2+2` Seat Grid | `TASK-08`, `11`, `12`, `13`, `15`, `16`, `17` | 7 | `27 pts` | Guests & Passengers register/login, search multi-stop/overnight trips, and pick seats on the interactive `2+2` (`1–100`) grid. |
| **M3** | **Sprint 3** | **End-to-End Online Booking, SSLCommerz & E-Tickets** | `TASK-18`, `19`, `20`, `21`, `22`, `23`, `24` | 7 | `25 pts` | **Full working Passenger booking loop**: Checkout → SSLCommerz Sandbox → Atomic TX → Email → Printable E-Ticket + conflict/fail handling. |
| **M4** | **Sprint 4** | Operator Counter Operations & Complete Admin Portals | `TASK-09`, `14`, `25`, `26`, `27`, `28`, `29` | 7 | `25 pts` | Operators issue atomic `COUNTER_CASH` tickets, verify PNRs, inspect manifests; Admins manage everything + manual refund queue (`ARCH-A6`). |
| **M5** | **Sprint 5** | Concurrency Verification, Security QA & Vercel Release | `TASK-30`, `31`, `32` | 3 | `11 pts` | 10-way concurrency tests proven, `AC-E2E-01`–`06` verified, CI green, both Vercel projects live & smoke-tested. |
| **Total** | **5 Sprints** | **Complete MVP Delivery** | **`TASK-01`–`TASK-32`** | **32** | **`114 pts`** | **Production-Ready Educational MVP on Vercel** |

---

### Milestone M1 — Sprint 1: Platform Foundation, Database Schema, Auth API & Domain Engine

- **Sprint Objective:** Stand up the dual-project `/client` + `/server` workspace, verify same-origin `/api/*` rewrites, create all 6 MongoDB Atlas Mongoose schemas and 18 pre-created indexes, integrate Better Auth with 3-role RBAC + signup role lock, unit-test all pure domain rules, and seed realistic sample railway data.
- **Included Tasks (`26 pts`):**
  - `TASK-01` (`EP-01`, `2 pts`): Monorepo `/client` + `/server` workspace, TypeScript, lint/test tooling, `.env.example`
  - `TASK-02` (`EP-01`, `2 pts`): Next.js client shell, `/api/*` rewrite proxy, responsive chrome & educational disclaimer
  - `TASK-04` (`EP-01`, `5 pts`): Cached MongoDB pool (`globalThis`), 6 Mongoose schemas & `scripts/init-indexes`
  - `TASK-03` (`EP-01`, `3 pts`): Express serverless bootstrap, Zod middleware, error envelopes, JSON logger & `/api/health`
  - `TASK-10` (`EP-04`, `3 pts`): Pure domain modules (`segment-overlap`, `fare-calculator`, `asia-dhaka`, `seat-layout`, `pnr`) + unit tests
  - `TASK-06` (`EP-02`, `5 pts`): Better Auth (`/api/auth/*splat` before `express.json()`), MongoDB adapter, Admin plugin & `passenger` role lock
  - `TASK-07` (`EP-02`, `3 pts`): Server-side session/RBAC/ban middleware & `/api/me` endpoints
  - `TASK-05` (`EP-01`, `3 pts`): Repeatable Bangladesh Railway–inspired seed script (stations, trains, routes, overnight/multi-trip schedules, Admin/Operator/Passenger users)
- **Sprint Deliverables:**
  - Bootable `/client` (`:3000`) proxying `/api/*` to `/server` (`:4000`) with zero CORS issues.
  - MongoDB Atlas dev DB initialized with all 18 indexes and seeded railway dataset.
  - Working Better Auth signup/login/logout/session + RBAC middleware.
  - Green domain unit test suite covering overlap truth table, integer BDT sums, and `Asia/Dhaka` midnight transitions.
- **Milestone M1 Completion Criteria:**
  1. `GET http://localhost:3000/api/health` returns `200` `{ status: "ok", database: "connected" }` through the Next.js rewrite proxy.
  2. `scripts/init-indexes` and `scripts/seed` execute twice consecutively with zero errors and zero duplicate records.
  3. Better Auth signup rejects role escalation (`role: "admin"` still persists `"passenger"`); RBAC returns `401`/`403` accurately.
  4. All Vitest unit tests in `TASK-10` pass 100%.

---

### Milestone M2 — Sprint 2: Master Data APIs, Multi-Stop Search & Interactive `2+2` Seat Grid

- **Sprint Objective:** Complete Admin Master Data & Trip Scheduling backend APIs (with snapshots, `Asia/Dhaka` dates, `INACTIVE` guards, and booked-trip protection), deliver frontend auth/profile flows, and ship the complete Guest/Passenger discovery experience from multi-stop search to the interactive `2+2` (`1–100`) seat grid.
- **Included Tasks (`27 pts`):**
  - `TASK-08` (`EP-02`, `3 pts`): Auth & Profile frontend pages (`/login`, `/register`, `/profile`) & role route guards
  - `TASK-11` (`EP-03`, `3 pts`): Admin Stations & Trains backend APIs (referential delete guard, `1..100` & `2+2`, `INACTIVE` allowed)
  - `TASK-12` (`EP-03`, `3 pts`): Admin Multi-Stop Routes & cumulative integer BDT leg-fare APIs
  - `TASK-13` (`EP-03`, `5 pts`): Admin Trip Schedule APIs (embedded snapshots, `Asia/Dhaka` dates, multiple trips/day, `INACTIVE` & capacity/delete guards)
  - `TASK-15` (`EP-04`, `5 pts`): Public Stations, Multi-Stop Trip Search, Seat Layout & Segment Availability APIs
  - `TASK-16` (`EP-04`, `3 pts`): Public Trip Search frontend UI (sort, hide sold-out, live availability counts)
  - `TASK-17` (`EP-04`, `5 pts`): Reusable interactive `2+2` (`1–100`) Seat Grid & Guest-to-Passenger checkout gate UI
- **Sprint Deliverables:**
  - Full OpenAPI-compliant Admin Master Data & Trip Schedule REST APIs.
  - End-to-end browser auth/session persistence across reloads via same-origin cookies.
  - Public search + interactive `2+2` seat picker displaying segment-accurate availability and dynamic integer BDT totals.
- **Milestone M2 Completion Criteria:**
  1. Guest can search seeded multi-stop & overnight trips without logging in, sort/filter results, open the `2+2` seat grid, select unlimited seats, and get prompted to log in on "Proceed to Checkout".
  2. API integration tests confirm `INACTIVE` trips/trains behave per `ARCH-A1`, reverse/same-station searches fail cleanly, and `seatLegAllocations` availability reflects overlapping vs. non-overlapping segments accurately.
  3. UI verified clean at `375px` mobile and `1280px` desktop widths with non-color-only seat status indicators (`NFR-USAB-01`).

---

### Milestone M3 — Sprint 3: End-to-End Online Booking, SSLCommerz Sandbox, Atomic Confirmation & E-Tickets *(Core MVP Milestone)*

- **Sprint Objective:** Deliver the **first complete, concurrency-safe end-to-end online ticket booking workflow** from seat selection through SSLCommerz Sandbox payment, server-side Order Validation API verification, atomic MongoDB `seatLegAllocations` confirmation, isolated confirmation email delivery, and printable e-tickets—plus full failure, cancellation, duplicate-webhook, and `ARCH-A6` concurrent seat-conflict handling.
- **Included Tasks (`25 pts`):**
  - `TASK-18` (`EP-05`, `3 pts`): Typed SSLCommerz Sandbox `fetch` adapter (`initSession`, `validateOrder`) & mock harness
  - `TASK-22` (`EP-06`, `3 pts`): Decoupled Confirmation Email adapter (`Brevo`/`SMTP`/`Console`), HTML template & isolated status logger
  - `TASK-19` (`EP-05`, `3 pts`): Online Checkout Initiation (`POST /api/bookings/checkout` + `Idempotency-Key` + pre-check) & `GET /api/bookings/by-tran/:tranId`
  - `TASK-20` (`EP-05`, `8 pts`): Shared idempotent atomic confirmation service (`seatLegAllocations` + `CONFIRMED` + PNR) & SSLCommerz `/success`, `/ipn`, `/fail`, `/cancel` callbacks + `E11000` conflict (`manualRefundRequired = true`)
  - `TASK-21` (`EP-05`, `3 pts`): Passenger Checkout review (final-sale notice) & `/booking-result` UI (failed/cancelled/conflict screens)
  - `TASK-23` (`EP-06`, `2 pts`): Passenger Booking History & private E-Ticket APIs (`404` cross-user isolation)
  - `TASK-24` (`EP-06`, `3 pts`): Passenger Dashboard (`/bookings`) & print-friendly E-Ticket (`/tickets/[pnr]`) UI
- **Sprint Deliverables:**
  - Live end-to-end Passenger online booking flow working against SSLCommerz Sandbox.
  - Atomic zero-double-booking transaction with idempotent `success` + `ipn` handling and `manualRefundRequired = true` fallback on `E11000`.
  - Automated booking confirmation email with failure isolation (`SENT` / `FAILED`) and clean print-ready e-ticket screen.
- **Milestone M3 Completion Criteria (Core MVP Vertical Slice Gate):**
  1. A Passenger completes a real SSLCommerz Sandbox test checkout (via Preview URL or tunnel) from search → `2+2` seat selection → payment → `303` redirect → `/tickets/[pnr]`, receives a unique PNR and confirmation email, and sees the booked seat disabled on overlapping segments while still available on non-overlapping segments (`AC-E2E-01`, `AC-E2E-03`).
  2. Aborting/failing on SSLCommerz Sandbox transitions booking to `FAILED` with zero seats occupied (`AC-E2E-04`).
  3. Simulated duplicate `success` + `ipn` calls produce 1 PNR and 1 email; simulated email provider outage leaves booking `CONFIRMED` with `emailNotification.status = "FAILED"`; simulated `E11000` race marks the losing booking `FAILED` with `manualRefundRequired: true` preserving `tranId` and `valId`.
  4. Zero cancel, refund, or resend-email buttons/endpoints exist anywhere (`CON-04`, `AMB-08`).

---

### Milestone M4 — Sprint 4: Operator Counter Operations & Complete Admin Portals

- **Sprint Objective:** Complete all staff-facing operational workflows for both `Operator` and `Admin` roles, turning the platform into a complete 3-role railway booking and operations system including `ARCH-A6` manual refund reconciliation.
- **Included Tasks (`25 pts`):**
  - `TASK-09` (`EP-02`, `3 pts`): Admin Operator account creation & ban/unban API + `/admin/operators` UI
  - `TASK-14` (`EP-03`, `5 pts`): Admin Master Data & Trip Scheduling UI (`/admin/stations`, `/trains`, `/routes`, `/trips`)
  - `TASK-25` (`EP-07`, `3 pts`): Operator Counter-Assisted Booking API (`POST /api/operator/bookings` — atomic `COUNTER_CASH` TX + optional email)
  - `TASK-26` (`EP-07`, `3 pts`): Operator Read-Only PNR Verification & Trip Manifest APIs
  - `TASK-27` (`EP-07`, `5 pts`): Operator Workspace UI (`/operator` — Counter Seat Grid, PNR Verifier, Trip Manifest)
  - `TASK-28` (`EP-08`, `3 pts`): Admin Dashboard KPIs, Bookings Explorer & Manual Refund Reconciliation APIs
  - `TASK-29` (`EP-08`, `3 pts`): Admin Dashboard, Bookings Explorer & Manual Refund Reconciliation UI (`/admin`, `/admin/bookings`, `/admin/reconciliation`)
- **Sprint Deliverables:**
  - Complete Operator workspace supporting walk-in counter booking (`COUNTER_CASH`), read-only PNR verification, and multi-segment trip passenger manifests.
  - Complete Admin portal covering Stations, Trains, Routes, Trips, Operators, confirmed-only KPIs, system bookings, and manual refund reconciliation queue + offline notes.
- **Milestone M4 Completion Criteria:**
  1. Admin creates a new Operator, creates Station → Train → Route → Trip in the UI, and disables/re-enables the Operator with instant session revocation (`UC-16`).
  2. Operator issues a `COUNTER_CASH` booking (with and without walk-in email), verifies the resulting PNR read-only, and sees both `ONLINE` and `COUNTER` segment spans on the Trip Manifest (`AC-E2E-05`).
  3. Admin dashboard accurately excludes `PENDING`/`FAILED` revenue while the Manual Refund Reconciliation page surfaces flagged `E11000` conflict records with preserved `tranId`/`valId` and saves offline notes without changing booking status (`UC-17`, `UC-18`).

---

### Milestone M5 — Sprint 5: Concurrency Stress Verification, Security QA & Dual-Project Vercel Release

- **Sprint Objective:** Prove zero-double-booking under high concurrency, audit all security/RBAC/responsive acceptance criteria (`AC-E2E-01`–`06`), automate CI, and deploy + verify both `/client` and `/server` Vercel production projects.
- **Included Tasks (`11 pts`):**
  - `TASK-30` (`EP-05`/`EP-07`/`EP-08`, `5 pts`): Automated Integration & Concurrency Stress Test Suite (10-way seat race, online-vs-counter race, multi-seat rollback, duplicate IPN/success, email outage isolation, forged callback rejection)
  - `TASK-31` (`EP-08`, `3 pts`): RBAC Security Audit, Payload Tamper Checks, `AC-E2E-01`–`06` Verification & Responsive/Performance QA (`375px`/`1280px`, `< 1.5s` p95)
  - `TASK-32` (`EP-08`, `3 pts`): GitHub Actions CI, Dual-Project Vercel Deployment (`/client` + `/server`), Production `init-indexes` + `seed`, Live Sandbox Smoke Test & Runbook
- **Sprint Deliverables:**
  - Automated concurrency & integration test suite running reproducibly against MongoDB Atlas replica set.
  - Completed RBAC & `AC-E2E-01`–`06` QA verification sign-off.
  - Live Client & Server Vercel deployments with GitHub Actions CI and operations runbook.
- **Milestone M5 (Release) Completion Criteria:**
  1. 10-way simultaneous booking race test passes 3 consecutive runs with strictly 1 `CONFIRMED`, 9 `FAILED` (`manualRefundRequired: true`), and 0 duplicate `seatLegAllocations` (`NFR-CONC-01`, `AC-E2E-02`).
  2. All 6 end-to-end acceptance scenarios (`AC-E2E-01`–`06`) and every `Must` requirement in [02-requirements.md](./02-requirements.md) pass with zero open P0/P1 bugs.
  3. Both Vercel production URLs deploy cleanly from Git, same-origin Better Auth cookies persist across Safari/Chrome on `*.vercel.app`, and a live SSLCommerz Sandbox checkout completes end-to-end.
