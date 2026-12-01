# 10 — Execution Timeline, Risk Register & Full Traceability Matrix

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed Execution Plan & Traceability Baseline (Stage 7)  
**Inputs:** [01-project-discovery.md](./01-project-discovery.md), [02-requirements.md](./02-requirements.md), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`–`ARCH-A6`), [05-database-design.md](./05-database-design.md), [06-api-design.md](./06-api-design.md), [07-use-cases-acceptance-criteria.md](./07-use-cases-acceptance-criteria.md), [08-product-backlog.md](./08-product-backlog.md), [09-sprint-milestone-plan.md](./09-sprint-milestone-plan.md)

---

## 1. Timeline Assumptions & Relative Estimation Model

Because **project start date, team size, working hours per day, and sprint velocity are not defined**, this execution plan strictly avoids inventing calendar dates or hour counts:

| Planning Basis | Definition |
| :--- | :--- |
| **Relative Time Unit (`U`)** | `1 U = 1 Relative Effort Point` from [08-product-backlog.md](./08-product-backlog.md) (`S = 2U`, `M = 3U`, `L = 5U`, `XL = 8U`). |
| **Total Backlog Volume** | **114 U** across **32 Tasks** (`TASK-01`–`TASK-32`) in **5 Relative Sprints** (`M1`–`M5`). |
| **Single-Stream Sequential Baseline** | If executed strictly one task at a time, cumulative relative duration is **114 U** (`M1: U1–U26`, `M2: U27–U53`, `M3: U54–U78`, `M4: U79–U103`, `M5: U104–U114`). |
| **Parallelized Critical-Path Floor** | When independent Backend, Frontend, and Integration tasks run concurrently within dependency rules, the theoretical critical-path duration is **59 U** (see Section 2.2). |
| **Gantt Baseline Convention** | The Mermaid Gantt chart below uses a symbolic origin (`U+001` = relative start `T0`) to visualize task sequence, parallelism, and milestone gates—**not** real calendar dates. |

---

## 2. Dependency-Aware Execution Sequence

### 2.1 Ordered Implementation Waves

| Sprint / Milestone | Wave | Tasks Executed (Parallelizable Within Wave) | Effort (`U`) | Blocking Upstream Dependencies | Unlocks |
| :---: | :---: | :--- | :---: | :--- | :--- |
| **Sprint 1 (`M1`)** | `W1.1` | `TASK-01` (Monorepo, TS, Lint, Env) | `2U` | None | All `/client` and `/server` work |
| **Sprint 1 (`M1`)** | `W1.2` | `TASK-02` (Next.js Shell/Proxy), `TASK-04` (Mongo Pool/Schemas/Indexes), `TASK-10` (Pure Domain Engine & Tests) | `10U` (`2+5+3`) | `TASK-01` | Express bootstrap, Frontend UIs, Domain logic |
| **Sprint 1 (`M1`)** | `W1.3` | `TASK-03` (Express App, Zod, Logger, `/api/health`) | `3U` | `TASK-01`, `TASK-04` | Better Auth mount, SSLCommerz & Email adapters |
| **Sprint 1 (`M1`)** | `W1.4` | `TASK-06` (Better Auth + Admin Plugin + Role Lock) | `5U` | `TASK-03`, `TASK-04` | RBAC middleware, Seed script |
| **Sprint 1 (`M1`)** | `W1.5` | `TASK-07` (RBAC/Ban Middleware & `/api/me`), `TASK-05` (Seed Script) | `6U` (`3+3`) | `TASK-04`, `TASK-06`, `TASK-10` | **Milestone M1 Gate** — All role-protected APIs & UIs |
| **Sprint 2 (`M2`)** | `W2.1` | `TASK-08` (Auth & Profile UI), `TASK-11` (Admin Stations & Trains API) | `6U` (`3+3`) | `TASK-02`, `TASK-04`, `TASK-07` | Authenticated frontend pages, Routes API |
| **Sprint 2 (`M2`)** | `W2.2` | `TASK-12` (Admin Multi-Stop Routes & Leg Fares API) | `3U` | `TASK-10`, `TASK-11` | Trip scheduling API |
| **Sprint 2 (`M2`)** | `W2.3` | `TASK-13` (Admin Trip Schedules & Protection API) | `5U` | `TASK-10`, `TASK-11`, `TASK-12` | Public trip search & availability API, Admin UI |
| **Sprint 2 (`M2`)** | `W2.4` | `TASK-15` (Public Stations, Search, Seat Layout & Availability APIs) | `5U` | `TASK-04`, `TASK-10`, `TASK-13` | Public search UI, Seat grid UI, Checkout API |
| **Sprint 2 (`M2`)** | `W2.5` | `TASK-16` (Public Trip Search UI) → `TASK-17` (Interactive `2+2` Seat Grid & Guest Gate UI) | `8U` (`3+5`) | `TASK-02`, `TASK-08`, `TASK-15` | **Milestone M2 Gate** — Search + `2+2` Seat Grid + Reusable Operator Grid |
| **Sprint 3 (`M3`)** | `W3.1` | `TASK-18` (SSLCommerz Adapter), `TASK-22` (Decoupled Email Adapter) | `6U` (`3+3`) | `TASK-03`, `TASK-04` | Checkout initiation, Atomic confirmation, Counter booking |
| **Sprint 3 (`M3`)** | `W3.2` | `TASK-19` (Online Checkout Init & `by-tran` APIs) | `3U` | `TASK-07`, `TASK-10`, `TASK-15`, `TASK-18` | Atomic confirmation callbacks, Checkout UI |
| **Sprint 3 (`M3`)** | `W3.3` | `TASK-20` (Atomic Online Confirmation TX + SSLCommerz `/success`, `/ipn`, `/fail`, `/cancel` + `E11000` Manual Refund) | `8U` | `TASK-10`, `TASK-18`, `TASK-19`, `TASK-22` | Passenger tickets API, Checkout result UI, Operator manifest, Admin dashboard |
| **Sprint 3 (`M3`)** | `W3.4` | `TASK-21` (Checkout & `/booking-result` UI), `TASK-23` (Passenger History & E-Ticket APIs) | `5U` (`3+2`) | `TASK-07`, `TASK-17`, `TASK-19`, `TASK-20` | Passenger Dashboard & Print E-Ticket UI |
| **Sprint 3 (`M3`)** | `W3.5` | `TASK-24` (Passenger Dashboard & Printable E-Ticket UI) | `3U` | `TASK-08`, `TASK-21`, `TASK-23` | **Milestone M3 Gate** — End-to-End Working Online Booking Workflow |
| **Sprint 4 (`M4`)** | `W4.1` | `TASK-09` (Admin Operators API & UI), `TASK-14` (Admin Master Data & Trips UI), `TASK-25` (Operator Counter Booking API) | `11U` (`3+5+3`) | `TASK-06`–`08`, `TASK-10`–`13`, `TASK-22` | PNR Verify & Manifest API, Admin Dashboard API |
| **Sprint 4 (`M4`)** | `W4.2` | `TASK-26` (Operator PNR Verify & Manifest APIs), `TASK-28` (Admin Dashboard, Bookings & Manual Refund APIs) | `6U` (`3+3`) | `TASK-07`, `TASK-20`, `TASK-25` | Operator Workspace UI, Admin Operational UI, Integration tests |
| **Sprint 4 (`M4`)** | `W4.3` | `TASK-27` (Operator Workspace UI), `TASK-29` (Admin Dashboard, Bookings & Manual Refund UI) | `8U` (`5+3`) | `TASK-08`, `TASK-17`, `TASK-25`, `TASK-26`, `TASK-28` | **Milestone M4 Gate** — Complete 3-Role Operational System |
| **Sprint 5 (`M5`)** | `W5.1` | `TASK-30` (Automated Concurrency & Integration Stress Suite) | `5U` | `TASK-20`, `TASK-25`, `TASK-26`, `TASK-28` | Final security & E2E verification |
| **Sprint 5 (`M5`)** | `W5.2` | `TASK-31` (RBAC Security Audit, `AC-E2E-01`–`06` & Responsive QA) | `3U` | `TASK-14`, `TASK-24`, `TASK-27`, `TASK-29`, `TASK-30` | Production release |
| **Sprint 5 (`M5`)** | `W5.3` | `TASK-32` (GitHub Actions CI, Dual-Project Vercel Deploy, Index Init & Runbook) | `3U` | `TASK-04`, `TASK-05`, `TASK-30`, `TASK-31` | **Milestone M5 Gate** — Verified Production Release |

### 2.2 Critical Path Analysis (`59 U` Minimum Elapsed Path)
Any delay on these linked tasks directly delays final release:
```text
TASK-01 (2U) -> TASK-04 (5U) -> TASK-03 (3U) -> TASK-06 (5U) -> TASK-07 (3U)
-> TASK-11 (3U) -> TASK-12 (3U) -> TASK-13 (5U) -> TASK-15 (5U)
-> TASK-19 (3U) -> TASK-20 (8U) -> TASK-26 (3U)
-> [Parallel Branch A: TASK-30 (5U) | Parallel Branch B: TASK-27 (5U)]
-> TASK-31 (3U) -> TASK-32 (3U)
Total Critical Path = 59 Relative Units (U)
```

---

## 3. Project Timeline (Mermaid Gantt Chart — Relative Units)

> **Symbolic Relative Scale Notice:** `U+001` marks relative start `T0` on a parallelized (2-track Backend/Frontend) schedule illustrating dependency flow and critical-path milestones (`~59 U` elapsed; `114 U` if run strictly single-threaded). **No real calendar dates, team size, or working hours are assumed.**

```mermaid
gantt
    title Railway Ticket Booking System — Relative Dependency Timeline (Units U)
    dateFormat YYYY-MM-DD
    axisFormat U+%j

    section M1: Foundation & Auth
    TASK-01 Monorepo & Env Templates (2U)           :crit, t01, 2000-01-01, 2d
    TASK-04 Mongo Pool, Schemas & Indexes (5U)      :crit, t04, after t01, 5d
    TASK-02 Next.js Shell & Rewrite Proxy (2U)      :t02, after t01, 2d
    TASK-10 Pure Domain Engine & Unit Tests (3U)    :t10, after t01, 3d
    TASK-03 Express App, Zod & Health (3U)          :crit, t03, after t04, 3d
    TASK-06 Better Auth & Role Lock (5U)            :crit, t06, after t03, 5d
    TASK-07 RBAC Middleware & /api/me (3U)          :crit, t07, after t06, 3d
    TASK-05 Sample Data Seed Script (3U)            :t05, after t06, 3d
    Milestone M1 Complete                           :milestone, m1, after t07, 0d

    section M2: Master Data & Seat Grid
    TASK-11 Admin Stations & Trains API (3U)        :crit, t11, after t07, 3d
    TASK-08 Auth & Profile Frontend UI (3U)         :t08, after t07, 3d
    TASK-12 Admin Multi-Stop Routes API (3U)        :crit, t12, after t11, 3d
    TASK-13 Admin Trip Schedules API (5U)           :crit, t13, after t12, 5d
    TASK-15 Public Search & Availability APIs (5U)  :crit, t15, after t13, 5d
    TASK-16 Public Trip Search UI (3U)              :t16, after t15, 3d
    TASK-17 Interactive 2+2 Seat Grid UI (5U)       :t17, after t16, 5d
    Milestone M2 Complete                           :milestone, m2, after t17, 0d

    section M3: E2E Online Booking (MVP)
    TASK-18 SSLCommerz Sandbox Adapter (3U)         :t18, after t03, 3d
    TASK-22 Decoupled Email Adapter (3U)            :t22, after t03, 3d
    TASK-19 Checkout Init & by-tran APIs (3U)       :crit, t19, after t15, 3d
    TASK-20 Atomic Confirm TX & Callbacks (8U)      :crit, t20, after t19, 8d
    TASK-23 Passenger History & Ticket APIs (2U)    :t23, after t20, 2d
    TASK-21 Checkout & Booking Result UI (3U)       :t21, after t20, 3d
    TASK-24 Passenger Dashboard & Print UI (3U)     :t24, after t21, 3d
    Milestone M3 Complete (E2E Online Flow)         :milestone, m3, after t24, 0d

    section M4: Operator & Admin Portals
    TASK-09 Admin Operators API & UI (3U)           :t09, after t08, 3d
    TASK-14 Admin Master Data & Trips UI (5U)       :t14, after t13, 5d
    TASK-25 Operator Counter Booking API (3U)       :t25, after t22, 3d
    TASK-26 PNR Verify & Trip Manifest APIs (3U)    :crit, t26, after t20, 3d
    TASK-28 Admin Dashboard & Refunds APIs (3U)     :t28, after t20, 3d
    TASK-27 Operator Workspace UI (5U)              :crit, t27, after t26, 5d
    TASK-29 Admin Dashboard & Refunds UI (3U)       :t29, after t28, 3d
    Milestone M4 Complete                           :milestone, m4, after t27, 0d

    section M5: QA, Security & Release
    TASK-30 Concurrency & Integration Suite (5U)    :crit, t30, after t26, 5d
    TASK-31 RBAC Security & E2E QA (3U)             :crit, t31, after t30, 3d
    TASK-32 CI & 2-Project Vercel Release (3U)      :crit, t32, after t31, 3d
    Milestone M5 Production Release                 :milestone, m5, after t32, 0d
```

---

## 4. Potential Blockers, Technical Risks & Mitigations

| Risk ID | Blocker / Technical Risk | Impacted Tasks | Severity | Mitigation Strategy |
| :--- | :--- | :---: | :---: | :--- |
| **RSK-01** | **Cross-Site Cookie Blocking on `*.vercel.app` (Public Suffix List):** Browser blocks Better Auth cookies between Client and Server Vercel domains in Safari/strict Chrome. | `TASK-02`, `TASK-06`, `TASK-32` | **High** | Enforce Next.js `next.config.ts` `/api/:path*` → `${SERVER_API_URL}/api/:path*` rewrite proxy from Sprint 1 (`ARCH-A2`), using standard `HttpOnly; Secure; SameSite=Lax` cookies; verify live in Safari during `TASK-32`. |
| **RSK-02** | **SSLCommerz Sandbox Async IPN Cannot Reach `localhost`:** Local Express cannot receive server-to-server IPN `POST`s directly. | `TASK-18`, `TASK-20`, `TASK-30` | **High** | Build mockable adapter harness (`TASK-18`) for deterministic local integration tests, and deploy an early Vercel Preview Server URL (or HTTPS tunnel) during Sprint 3 to test real SSLCommerz Sandbox `POST /success` & `POST /ipn` callbacks. |
| **RSK-03** | **MongoDB Multi-Document Transactions Fail on Uninitialized Collections/Indexes or Standalone Local `mongod`:** Transactions abort if collections/indexes do not exist beforehand or if local DB lacks replica set. | `TASK-04`, `TASK-20`, `TASK-25`, `TASK-30` | **High** | Always target a **MongoDB Atlas replica-set cluster** (even in dev/test per [04-architecture.md](./04-architecture.md#29-deployment--environment-strategy-2-vercel-projects)) and run `scripts/init-indexes` before any transaction traffic (`TASK-04`). |
| **RSK-04** | **Better Auth Stream Hang Behind `express.json()`:** Mounting `express.json()` globally before `/api/auth/*splat` hangs Better Auth POST requests. | `TASK-03`, `TASK-06` | **Medium** | Strictly mount `app.all("/api/auth/*splat", toNodeHandler(auth))` **before** `express.json()` and `express.urlencoded({ extended: true })` ([06-api-design.md](./06-api-design.md#21-better-auth-endpoint-handling-in-express)). |
| **RSK-05** | **Vercel Serverless Hobby 10s Timeout & MongoDB Atlas M0 Connection Limits:** Slow external SSLCommerz/Email calls inside DB transactions or uncached pools exhaust connections or time out. | `TASK-04`, `TASK-18`, `TASK-20`, `TASK-22` | **Medium** | Cache `MongoClient` on `globalThis` with `maxPoolSize: 10`; enforce 7s `fetch` timeouts on SSLCommerz; **never** run external HTTP calls inside MongoDB transactions (`DIR` Section 7). |
| **RSK-06** | **Concurrent Payment Conflict Confusion (`ARCH-A6`):** Because 10-minute seat holds and auto-refunds are deferred, a losing concurrent buyer might panic if the failure UI is vague. | `TASK-20`, `TASK-21`, `TASK-28`, `TASK-29` | **Medium** | Clearly display `tranId` and manual-refund status on `/booking-result?status=conflict`, guarantee `tranId`/`valId` preservation (`DIR-04`), and surface flagged bookings prominently on `/admin/reconciliation` and Admin dashboard badge. |
| **RSK-07** | **Overnight `Asia/Dhaka` Date Drift (`UTC+6`):** UTC date slicing causes 00:00–05:59 Bangladesh departures to fall on the previous UTC day. | `TASK-10`, `TASK-13`, `TASK-15` | **Medium** | Centralize `Asia/Dhaka` date conversion in `domain/asia-dhaka.ts` (`TASK-10`), persist server-derived `stops[].departureLocalDate`, and test midnight-crossing trips explicitly in Sprint 1 & Sprint 2. |
| **RSK-08** | **Email Provider Credentials / Daily Sandbox Quotas:** Brevo/SMTP credentials not ready during early sprints or rate-limited during stress testing. | `TASK-22`, `TASK-30` | **Low** | Implement `EMAIL_PROVIDER=console` fallback for local dev & automated stress tests, and keep email dispatch strictly isolated in `try/catch` (`NFR-REL-01`). |

---

## 5. End-to-End Traceability Matrix

Every approved requirement (`FR-*`, `NFR-*`, `CON-*`, and `ARCH-A1`–`A6`) traces cleanly from **Requirement → Use Case → User Story → Task → Acceptance Criteria → Test Scenario**:

### 5.1 Functional Requirements Traceability (`FR-*`)

| Requirement ID | Use Case(s) | User Story | Task(s) | Acceptance Criteria | Concrete Test Scenario (`TS-*`) |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **FR-AUTH-01** | `UC-01` | `US-03` | `TASK-06`, `TASK-08` | `AC-UC01-01`..`03` | `TS-AUTH-01`: Register with Name/Email/Password → `passenger` created, hashed password, duplicate email rejected, tampered `role: "admin"` ignored, 0 auth emails sent. |
| **FR-AUTH-02** | `UC-02` | `US-04` | `TASK-06`, `TASK-08` | `AC-UC02-01`, `02`, `04` | `TS-AUTH-02`: Login all 3 roles over `/api/*` rewrite, verify `HttpOnly` cookie & role redirect; wrong creds return generic `401`; logout invalidates session. |
| **FR-AUTH-03** | `UC-02`, `04`, `15`, `16`, `17` | `US-04` | `TASK-07`, `TASK-31` | `AC-UC02-03`, `AC-E2E-06` | `TS-AUTH-03`: Unauthenticated calls return `401`; Passenger hitting `/api/admin/*` or `/api/operator/*` returns `403`; Operator hitting `/api/admin/*` returns `403`. |
| **FR-AUTH-04** | `UC-16` | `US-06` | `TASK-05`, `TASK-09` | `AC-UC16-01`, `02` | `TS-AUTH-04`: Seeded Admin creates Operator; banning Operator immediately invalidates active session (`403 ACCOUNT_BANNED`); unban restores access. |
| **FR-AUTH-05** | `UC-03` | `US-05` | `TASK-07`, `TASK-08` | `AC-UC03-01` | `TS-AUTH-05`: Update `name` via `PATCH /api/me`; verify new bookings use updated name while prior confirmed ticket preserves old `customer.name`. |
| **FR-ADM-01** | `UC-04` | `US-07` | `TASK-11`, `TASK-14` | `AC-UC04-01`, `02` | `TS-ADM-01`: Create/edit station, reject duplicate `code` (`409`), block delete of referenced station (`409 REFERENTIAL_CONFLICT`), allow delete of unused station. |
| **FR-ADM-02** | `UC-05` | `US-08` | `TASK-11`, `TASK-14` | `AC-UC05-01`, `02` | `TS-ADM-02`: Reject capacity `0` or `101` (`400`), auto-inject `2+2` single-class layout, permit `INACTIVE` on train with booked trips. |
| **FR-ADM-03** | `UC-06` | `US-09` | `TASK-12`, `TASK-14` | `AC-UC06-01`, `02` | `TS-ADM-03`: Create 4-stop route; reject `< 2` stops or duplicate station; verify later route edit does not mutate existing scheduled trips. |
| **FR-ADM-04** | `UC-07` | `US-10` | `TASK-13`, `TASK-14` | `AC-UC07-01`, `03` | `TS-ADM-04`: Schedule 2 trips for same train on same day + 1 overnight trip; reject non-monotonic stop times (`422`); verify `INACTIVE` hides from search. |
| **FR-ADM-05** | `UC-06`, `UC-08` | `US-09`, `US-11` | `TASK-10`, `TASK-12` | `AC-UC06-01`, `AC-E2E-01` | `TS-ADM-05`: Reject `0`/negative/decimal leg fares; verify cumulative BDT sum for `[1,3)=350`, `[2,4)=400`, `[1,4)=600`. |
| **FR-ADM-06** | `UC-05`, `UC-07` | `US-08`, `US-10` | `TASK-11`, `TASK-13` | `AC-UC05-02`, `AC-UC07-02` | `TS-ADM-06`: Block deleting trip with confirmed booking (`409`); block lowering `seatCapacity` below highest confirmed seat (`422`); allow `INACTIVE` toggle. |
| **FR-ADM-07** | `UC-18` | `US-21` | `TASK-28`, `TASK-29` | `AC-UC18-01` | `TS-ADM-07`: Seed `CONFIRMED`, `PENDING`, and `FAILED` bookings; verify dashboard totals include strictly `CONFIRMED` revenue/seats plus `manualRefundRequiredCount`. |
| **FR-SRC-01** | `UC-08` | `US-12` | `TASK-10`, `TASK-15`, `TASK-16` | `AC-UC08-01`..`03` | `TS-SRC-01`: Reject `origin === destination` (`400`); exclude reverse-direction & `INACTIVE` trips; match overnight trip by boarding stop `Asia/Dhaka` date. |
| **FR-SRC-02** | `UC-08` | `US-11`, `US-12` | `TASK-10`, `TASK-15` | `AC-UC08-01`, `AC-E2E-01` | `TS-SRC-02`: Confirm Seat 12 on `[1,2)`; assert unavailable on `[1,3)` and `[1,4)` and available on `[2,3)` and `[2,4)`; assert `PENDING`/`FAILED` never block seats. |
| **FR-SRC-03** | `UC-08` | `US-12` | `TASK-15`, `TASK-16` | `AC-UC08-01` | `TS-SRC-03`: Verify search result cards render train, boarding/alighting `Asia/Dhaka` times, cumulative BDT fare, available count, and Sold Out state at `0`. |
| **FR-SRC-04** | `UC-08` | `US-12` | `TASK-15`, `TASK-16` | `AC-UC08-01` | `TS-SRC-04`: Sort search results by `departureAt` and `unitFareBdt`; toggle `hideSoldOut=true` and verify sold-out trips hide without altering counts. |
| **FR-BKG-01** | `UC-09` | `US-13` | `TASK-15`, `TASK-17` | `AC-UC09-01`, `03`, `AC-E2E-06` | `TS-BKG-01`: Render `1..seatCapacity` in `2+2` rows; overlapping confirmed seats disabled; Guest clicking checkout redirects to login/register. |
| **FR-BKG-02** | `UC-09` | `US-13` | `TASK-17`, `TASK-19` | `AC-UC09-02`, `AC-E2E-03` | `TS-BKG-02`: Select 15+ seats (up to all remaining available) in one booking and place a second booking on same trip; verify zero per-person cap. |
| **FR-BKG-03** | `UC-10` | `US-14` | `TASK-19`, `TASK-21` | `AC-UC10-01` | `TS-BKG-03`: Complete online checkout without any per-seat passenger form; verify `booking.customer` links to Passenger's `name` & `email`. |
| **FR-BKG-04** | `UC-10`, `11`, `12`, `14` | `US-14`–`16`, `US-19` | `TASK-19`, `TASK-20`, `TASK-25`, `TASK-30` | `AC-UC10-02`, `AC-UC12-03`, `04`, `AC-E2E-02` | `TS-BKG-04`: Pre-check returns `409` on already-confirmed seat; 10-way simultaneous confirmation yields strictly 1 `CONFIRMED` and 9 `FAILED`; multi-seat conflict rolls back all seats. |
| **FR-BKG-05** | `UC-09`, `10`, `13` | `US-13`, `14`, `18` | `TASK-17`, `TASK-21`, `TASK-23`, `TASK-24`, `TASK-31` | `AC-UC13-01`, `AC-E2E-06` | `TS-BKG-05`: Verify "No cancellations and no refunds" warning prior to payment and confirm zero cancel/refund UI buttons or API endpoints exist. |
| **FR-PAY-01** | `UC-10` | `US-14` | `TASK-18`, `TASK-19` | `AC-UC10-01` | `TS-PAY-01`: Checkout creates `PENDING` booking with unique `tranId`, server-computed BDT total (tampered client amount ignored), and returns SSLCommerz Sandbox `gatewayUrl`. |
| **FR-PAY-02** | `UC-11` | `US-15` | `TASK-18`, `TASK-20` | `AC-UC11-01`, `03`, `AC-E2E-03` | `TS-PAY-02`: Valid SSLCommerz Order Validation API confirms booking atomically (`valId`, `tranId`, `SSLCOMMERZ_SANDBOX`); forged `val_id` or amount mismatch rejects confirmation. |
| **FR-PAY-03** | `UC-12` | `US-16` | `TASK-20`, `TASK-21` | `AC-UC12-01`, `05`, `AC-E2E-04` | `TS-PAY-03`: Gateway `/fail` and `/cancel` mark `PENDING → FAILED` (`manualRefundRequired: false`), leave seats free, and never overwrite an already `CONFIRMED` booking. |
| **FR-PAY-04** | `UC-12` | `US-15` | `TASK-20`, `TASK-30` | `AC-UC12-02` | `TS-PAY-04`: Fire simultaneous `POST /success` and `POST /ipn` (plus replay) for same `tran_id`; verify 1 PNR, 1 set of `seatLegAllocations`, and 1 email. |
| **FR-TKT-01** | `UC-11`, `UC-14` | `US-15`, `US-19` | `TASK-04`, `TASK-10`, `TASK-20`, `TASK-25` | `AC-UC11-01`, `AC-UC14-01` | `TS-TKT-01`: Verify every `CONFIRMED` booking receives a DB-unique non-guessable PNR while `PENDING`/`FAILED` bookings keep `pnr: null`. |
| **FR-TKT-02** | `UC-13` | `US-18` | `TASK-23`, `TASK-24` | `AC-UC13-01`, `02` | `TS-TKT-02`: Passenger lists own bookings and opens e-ticket with all mandatory fields; requesting another Passenger's PNR returns `404`. |
| **FR-TKT-03** | `UC-11`, `UC-14` | `US-17` | `TASK-22`, `TASK-20`, `TASK-25` | `AC-UC11-01`, `AC-UC14-01`, `AC-E2E-03` | `TS-TKT-03`: Confirm online booking and counter booking with email → verify confirmation email content (PNR, segment, seats, BDT fare, non-refundable, disclaimer); 0 auth emails. |
| **FR-TKT-04** | `UC-11`, `UC-13`, `UC-14` | `US-17`, `US-18` | `TASK-22`, `TASK-24`, `TASK-30` | `AC-UC11-02`, `AC-UC13-01` | `TS-TKT-04`: Simulate email API error → booking remains `CONFIRMED` with `emailNotification.status = "FAILED"`; verify print CSS clean and zero resend UI button. |
| **FR-OPR-01** | `UC-15` | `US-20` | `TASK-26`, `TASK-27` | `AC-UC15-01`, `AC-E2E-05` | `TS-OPR-01`: Verify valid `ONLINE` and `COUNTER` PNRs return `valid: true` read-only; unknown/failed codes return `404`; confirm no check-in mutation exists. |
| **FR-OPR-02** | `UC-15` | `US-20` | `TASK-26`, `TASK-27` | `AC-UC15-02`, `AC-E2E-05` | `TS-OPR-02`: Open manifest for trip with Seat 12 reused on `1-2` and `3-4`; verify both passengers, segment spans, and accurate `distinctSeatsOccupied`. |
| **FR-OPR-03** | `UC-14` | `US-19` | `TASK-25`, `TASK-27`, `TASK-30` | `AC-UC14-01`..`03`, `AC-E2E-05` | `TS-OPR-03`: Create `COUNTER_CASH` booking with email (`SENT`) and without email (`SKIPPED`); verify `issuedByOperatorId`, instant PNR, and `409` rollback on conflict. |

### 5.2 Non-Functional Requirements, Constraints & Confirmed Architecture Decisions (`NFR-*`, `CON-*`, `ARCH-A1`–`A6`)

| ID | Use Case(s) | User Story | Task(s) | Acceptance Criteria | Concrete Test Scenario (`TS-*`) |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **NFR-CONC-01** | `UC-11`, `12`, `14`, `17` | `US-15`, `16`, `19`, `23` | `TASK-04`, `TASK-20`, `TASK-25`, `TASK-30` | `AC-UC12-03`, `AC-UC14-03`, `AC-E2E-02` | `TS-NFR-01`: 10-way concurrent online race + online-vs-counter race against MongoDB Atlas replica set produces `<= 1` confirmed owner per `(tripId, seatNumber, legIndex)`. |
| **NFR-SEC-01** | `UC-01`, `02`, `16` | `US-03`, `04`, `06` | `TASK-06`, `TASK-07`, `TASK-31` | `AC-UC01-01`, `AC-UC02-01` | `TS-NFR-02`: Inspect MongoDB `account`/`user` (no plaintext password), verify `document.cookie` cannot read session cookie (`HttpOnly`). |
| **NFR-SEC-02** | `UC-10`, `11`, `12` | `US-14`, `15`, `23` | `TASK-03`, `TASK-19`, `TASK-20`, `TASK-31` | `AC-UC10-01`, `AC-UC11-03` | `TS-NFR-03`: Tamper `totalFareBdt`, `status`, `role`, and `val_id` in requests; verify Zod + server calculation + SSLCommerz Validation API reject/ignore tampering. |
| **NFR-SEC-03** | `UC-18` | `US-01`, `23` | `TASK-01`, `TASK-03`, `TASK-31`, `TASK-32` | `AC-UC18-02` | `TS-NFR-04`: Scan Git repo, built `/client` JS bundles, and `/server` logs for `MONGODB_URI`, `BETTER_AUTH_SECRET`, `SSLCOMMERZ_STORE_PASSWD`, and `EMAIL_API_KEY` → zero leaks. |
| **NFR-REL-01** | `UC-11`, `14` | `US-17`, `23` | `TASK-20`, `TASK-22`, `TASK-25`, `TASK-30` | `AC-UC11-02` | `TS-NFR-05`: Inject email provider 500/timeout during online & counter confirmation; verify `CONFIRMED` booking and `seatLegAllocations` persist intact with `emailNotification.status = "FAILED"`. |
| **NFR-PERF-01** | `UC-08`, `09` | `US-12`, `13`, `23` | `TASK-04`, `TASK-15`, `TASK-31` | `NFR-PERF-01` | `TS-NFR-06`: Measure p95 latency of `GET /api/trips/search` and `GET /api/trips/:id/availability` on Vercel with seeded multi-trip data → `< 1.5s`; verify MongoDB `explain()` uses covered/multikey indexes. |
| **NFR-USAB-01** | `UC-09`, `13` | `US-01`, `13`, `18`, `23` | `TASK-02`, `TASK-16`, `TASK-17`, `TASK-24`, `TASK-31` | `AC-UC09-01`, `AC-UC13-01` | `TS-NFR-07`: Run search → `2+2` seat select → checkout → e-ticket at `375px` mobile and `1280px` desktop; verify non-color-only seat legend and visible educational disclaimer. |
| **NFR-DEPL-01** / **CON-08** | `UC-18` | `US-01`, `02`, `23` | `TASK-01`–`04`, `TASK-32` | `AC-UC18-02` | `TS-NFR-08`: Deploy `/client` and `/server` as 2 separate Vercel projects from Git; verify `/api/health` returns `200` and zero local filesystem writes occur. |
| **NFR-MAINT-01** | `UC-08`–`11` | `US-02`, `11` | `TASK-05`, `TASK-10`, `TASK-32` | `TASK-05`, `TASK-10` AC | `TS-NFR-09`: Run CI unit tests on pure `domain/*` modules (0 DB deps) and verify `scripts/seed` populates clean Bangladesh Railway–inspired sample data idempotently. |
| **CON-01**–`10` | `UC-01`–`18` | `US-01`–`23` | `TASK-02`, `06`, `11`, `17`, `18`, `21`, `22`, `24`, `31`, `32` | All `AC-UC*` & `AC-E2E-01`–`06` | `TS-CON-01`: Release checklist verifies disclaimer (`CON-01`), simplicity (`CON-02`), `≤ 100` flat single class (`CON-03`), no cancel/refund (`CON-04`), no seat limit (`CON-05`), 3 roles (`CON-06`), confirmation email only (`CON-07`), Vercel (`CON-08`), SSLCommerz Sandbox (`CON-09`), profile-linked booking (`CON-10`). |
| **ARCH-A1** (`UD-01`–`06`) | `UC-05`–`09`, `15` | `US-08`, `09`, `10`, `11`, `12`, `13` | `TASK-04`, `10`, `11`, `12`, `13`, `15`, `17` | `AC-UC05-02`, `AC-UC06-02`, `AC-UC07-01`–`03`, `AC-UC08-02`, `AC-UC09-01` | `TS-ARCH-01`: Verify trip snapshots survive route edits, multiple trips/train/day succeed, overnight `Asia/Dhaka` search matches boarding local date, integer BDT enforced, `2+2` grid renders, and `INACTIVE` trains/trips keep booked tickets valid. |
| **ARCH-A2**–`A5` | `UC-02`, `11`, `18` | `US-01`, `02`, `04`, `17` | `TASK-01`–`06`, `TASK-22`, `TASK-32` | `AC-UC02-01`, `AC-UC18-02` | `TS-ARCH-02`: Verify Next.js `/api/*` rewrite keeps Better Auth cookies same-origin across 2 Vercel projects, Express runs on Vercel Serverless, Mongoose shares native `MongoClient` with Better Auth, and Brevo/SMTP adapter delivers confirmation email. |
| **ARCH-A6** (`AMB-02` Tradeoff) | `UC-10`, `12`, `17`, `18` | `US-14`, `16`, `22` | `TASK-04`, `19`, `20`, `21`, `28`, `29`, `30` | `AC-UC10-01`, `AC-UC12-03`, `AC-UC17-01`, `02` | `TS-ARCH-03`: Confirm zero seat hold at `PENDING`, zero automated refund call on `E11000`, losing paid booking set to `FAILED` + `manualRefundRequired = true` with preserved `tranId`/`valId`, and Admin reconciles via `/api/admin/reconciliation/manual-refunds` + notes endpoint. |
