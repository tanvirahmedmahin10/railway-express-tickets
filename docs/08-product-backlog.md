# 08 — Product Backlog (Epics, User Stories & Development Tasks)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed Delivery Backlog (Stage 7 — Epics, User Stories & Actionable Tasks)  
**Inputs:** [02-requirements.md](./02-requirements.md), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`–`ARCH-A6`), [05-database-design.md](./05-database-design.md), [06-api-design.md](./06-api-design.md), [07-use-cases-acceptance-criteria.md](./07-use-cases-acceptance-criteria.md)  
**Estimation Note:** Team size, working hours, and sprint velocity are intentionally not assumed. All effort estimates use **relative sizing** (`S = 2 pts`, `M = 3 pts`, `L = 5 pts`, `XL = 8 pts` on a modified Fibonacci scale) representing relative technical complexity and verification effort.

---

## 1. Epic Overview

| Epic ID | Epic Title | Scope & Value Delivered | Mapped Requirements & Decisions | Target Milestone |
| :--- | :--- | :--- | :--- | :---: |
| **EP-01** | Platform Foundation, Database Schema & Seed Baseline | Single-repo `/client` (Next.js App Router) + `/server` (Express TS), `/api/*` rewrite proxy, MongoDB Atlas cached pool, 6 Mongoose schemas, pre-created unique/partial/covered indexes, `/api/health`, and Bangladesh Railway–inspired seed script. | `ARCH-A1`–`ARCH-A5`, `CON-01`, `CON-02`, `CON-08`, `NFR-DEPL-01`, `NFR-MAINT-01`, `NFR-SEC-03` | `M1` |
| **EP-02** | Authentication, Better Auth RBAC & Account Management | Better Auth `/api/auth/*splat` + MongoDB adapter + Admin plugin, Passenger self-registration, same-origin `HttpOnly` sessions, 3-role RBAC + ban enforcement, profile edit, and Admin Operator provisioning. | `FR-AUTH-01`–`05`, `NFR-SEC-01`, `CON-06`, `CON-10`, `AMB-06-A` | `M1`, `M2`, `M4` |
| **EP-03** | Admin Master Data & Trip Schedule Management | Stations, Trains (`1..100`, single flat class, `2+2`, `INACTIVE` allowed), Multi-Stop Routes with cumulative integer BDT leg fares, and Trips with embedded snapshots, `Asia/Dhaka` overnight dates, multiple trips/day, and booked-inventory protection. | `FR-ADM-01`–`06`, `CON-03`, `ARCH-A1`, `AMB-01-A`, `AMB-05` | `M2`, `M4` |
| **EP-04** | Pure Domain Engine, Multi-Stop Trip Search & `2+2` Seat Grid | Framework-free domain modules (`segment-overlap`, `fare-calculator`, `asia-dhaka`, `pnr`, `seat-layout`), public trip search with live segment availability, and responsive `2+2` (`1–100`) interactive seat picker with Guest checkout gate. | `FR-SRC-01`–`04`, `FR-BKG-01`, `FR-BKG-02`, `NFR-PERF-01`, `NFR-USAB-01`, `NFR-MAINT-01`, `CON-03`, `CON-05`, `AMB-04-A` | `M1`, `M2` |
| **EP-05** | Online Checkout, SSLCommerz Sandbox & Atomic Seat Allocation | Idempotent online checkout (`PENDING`), typed SSLCommerz Sandbox `fetch` adapter, server-side Order Validation API, idempotent `success`/`ipn` handlers, atomic MongoDB ACID `seatLegAllocations` commit, fail/cancel guards, and `E11000` conflict → `FAILED` + `manualRefundRequired = true`. | `FR-BKG-03`–`05`, `FR-PAY-01`–`04`, `FR-TKT-01`, `NFR-CONC-01`, `NFR-SEC-02`, `CON-04`, `CON-09`, `AMB-03-B`, `ARCH-A6` | `M3` |
| **EP-06** | Confirmation Emails, Passenger Dashboard & Printable E-Tickets | Decoupled `EmailAdapter` (Brevo/SMTP/Console) with isolated `SENT`/`FAILED`/`SKIPPED` tracking, Passenger booking history, and print-friendly e-ticket screen with disclaimer & final-sale notice. | `FR-TKT-02`–`04`, `FR-BKG-05`, `NFR-REL-01`, `NFR-USAB-01`, `CON-01`, `CON-04`, `CON-07`, `AMB-08` | `M3` |
| **EP-07** | Operator Counter Operations, PNR Verification & Trip Manifest | Instant atomic `COUNTER_CASH` counter bookings (walk-in name + optional email), read-only PNR verification, trip passenger manifest with segment spans, and Operator UI workspace. | `FR-OPR-01`–`03`, `NFR-CONC-01`, `NFR-REL-01`, `AMB-07-A`, `AMB-09` | `M4` |
| **EP-08** | Admin Dashboard, Manual Refund Reconciliation & Release Hardening | Confirmed-only Admin KPIs, system bookings browser, manual refund reconciliation queue (`tranId`, `valId`) & offline notes (`ARCH-A6`), concurrency/security/E2E verification suite, CI pipeline, and dual-project Vercel deployment. | `FR-ADM-07`, `ARCH-A6`, `AC-E2E-01`–`06`, `NFR-CONC-01`, `NFR-SEC-01`–`03`, `NFR-USAB-01`, `NFR-DEPL-01` | `M4`, `M5` |

---

## 2. User Stories (`US-01`–`US-23`)

| Story ID | Parent Epic | User Story | Linked Use Cases | Priority (MoSCoW) | Linked Tasks |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **US-01** | `EP-01` | As a developer, I want a clean `/client` (Next.js) and `/server` (Express TS) repository with a same-origin `/api/*` rewrite proxy, standardized error envelopes, and structured logging, so that both apps deploy independently on Vercel without cross-site cookie failures. | `UC-02`, `UC-18` | Must | `TASK-01`, `TASK-02`, `TASK-03` |
| **US-02** | `EP-01` | As a developer, I want a serverless-safe MongoDB Atlas connection pool, Mongoose schemas with pre-created unique/partial/covered indexes, a `/api/health` check, and a repeatable Bangladesh Railway–inspired seed script, so that ACID seat transactions and local/preview testing work reliably from day one. | `UC-18` | Must | `TASK-04`, `TASK-05` |
| **US-03** | `EP-02` | As a Guest, I want to register a Passenger account using only my name, email, and password, so that I can book train tickets without unnecessary form friction or privilege-escalation risk. | `UC-01` | Must | `TASK-06`, `TASK-08` |
| **US-04** | `EP-02` | As a Passenger, Operator, or Admin, I want to log in and log out securely with same-origin `HttpOnly` sessions and strict server-side role/ban checks, so that I only access features authorized for my role. | `UC-02` | Must | `TASK-06`, `TASK-07`, `TASK-08` |
| **US-05** | `EP-02` | As an authenticated user, I want to view my profile and update my display name, so that future bookings reflect my preferred name without altering historical tickets. | `UC-03` | Should | `TASK-07`, `TASK-08` |
| **US-06** | `EP-02` | As an Admin, I want to create Operator accounts and enable or disable them with immediate session revocation, so that only authorized railway counter staff can issue or verify tickets. | `UC-16` | Must | `TASK-09` |
| **US-07** | `EP-03` | As an Admin, I want to create, update, deactivate, and safely delete unreferenced railway stations, so that the station catalog remains accurate without breaking existing routes or trips. | `UC-04` | Must | `TASK-11`, `TASK-14` |
| **US-08** | `EP-03` | As an Admin, I want to manage single-class trains with 1–100 `2+2` seats and deactivate trains even if existing trips are booked, so that train master data stays flexible while protecting active bookings. | `UC-05` | Must | `TASK-11`, `TASK-14` |
| **US-09** | `EP-03` | As an Admin, I want to define directional multi-stop routes with positive integer BDT fares per consecutive leg, so that intermediate journey fares calculate accurately and predictably. | `UC-06` | Must | `TASK-12`, `TASK-14` |
| **US-10** | `EP-03` | As an Admin, I want to schedule multiple trips per train per day with embedded route/fare snapshots, `Asia/Dhaka` stop times, `INACTIVE` toggling, and booked-trip deletion/capacity guards, so that schedule changes never corrupt active tickets. | `UC-07` | Must | `TASK-13`, `TASK-14` |
| **US-11** | `EP-04` | As a developer, I want isolated, unit-tested domain modules for half-open segment overlap, cumulative integer BDT fare calculation, `Asia/Dhaka` local dates, `2+2` seat geometry, and PNR generation, so that core railway invariants are verifiably correct. | `UC-08`, `UC-09`, `UC-10`, `UC-11` | Should | `TASK-10` |
| **US-12** | `EP-04` | As a Guest or Passenger, I want to search multi-stop trips by origin, destination, and `Asia/Dhaka` boarding date with live segment availability, cumulative BDT fare, sorting, and sold-out filtering, so that I can find valid journeys including overnight trains. | `UC-08` | Must (`FR-SRC-04` Could) | `TASK-15`, `TASK-16` |
| **US-13** | `EP-04` | As a Guest or Passenger, I want to inspect an accessible `2+2` (`1–100`) seat grid showing live segment status and select any number of available seats (with a login prompt for Guests), so that I can choose my exact seats before checkout. | `UC-09` | Must | `TASK-15`, `TASK-17` |
| **US-14** | `EP-05` | As a Passenger, I want to initiate an idempotent online checkout linked to my profile with a clear final-sale notice and server-computed BDT fare on SSLCommerz Sandbox, so that I can pay safely without tampering or duplicate attempts. | `UC-10` | Must | `TASK-18`, `TASK-19`, `TASK-21` |
| **US-15** | `EP-05` | As a Passenger, I want my SSLCommerz Sandbox payment to be validated server-side and my seats claimed atomically in MongoDB with idempotent callback/IPN handling, so that I receive a unique PNR with zero chance of double-booking. | `UC-11`, `UC-12` | Must | `TASK-18`, `TASK-20`, `TASK-30` |
| **US-16** | `EP-05` | As a Passenger, I want failed, cancelled, or concurrently conflicting payments to resolve safely without double-booking and to show clear outcome details (including manual-refund conflict notice when applicable), so that I always know my exact booking state. | `UC-12` | Must | `TASK-20`, `TASK-21`, `TASK-30` |
| **US-17** | `EP-06` | As a Passenger (or walk-in counter customer providing an email), I want an automated confirmation e-ticket email sent independently of booking persistence, so that I receive my PNR by email while an email outage never cancels my confirmed seat. | `UC-11`, `UC-14` | Must (`FR-TKT-04` Should) | `TASK-22` |
| **US-18** | `EP-06` | As a Passenger, I want to browse my own booking history and open a print-friendly e-ticket showing journey details, seats, BDT fare, final-sale policy, and educational disclaimer, so that I always have reliable access to my confirmed tickets. | `UC-13` | Must (`FR-TKT-04` Should) | `TASK-23`, `TASK-24` |
| **US-19** | `EP-07` | As an Operator, I want to issue instant atomic `COUNTER_CASH` bookings on the `2+2` seat grid with walk-in customer name and optional email, so that counter passengers get immediate confirmed PNRs without overlapping online bookings. | `UC-14` | Must | `TASK-25`, `TASK-27`, `TASK-30` |
| **US-20** | `EP-07` | As an Operator, I want to verify any ticket read-only by PNR and inspect a trip's passenger manifest with segment spans and occupancy totals, so that I can validate travelers and understand seat reuse across intermediate stations. | `UC-15` | Must | `TASK-26`, `TASK-27` |
| **US-21** | `EP-08` | As an Admin, I want an operational overview dashboard showing confirmed-only trip, seat, and BDT revenue metrics plus a filterable system bookings table, so that I can monitor platform activity accurately. | `UC-18` | Should | `TASK-28`, `TASK-29` |
| **US-22** | `EP-08` | As an Admin, I want a dedicated manual refund reconciliation queue displaying preserved `tranId` and `valId` values for paid seat-conflict bookings with offline note tracking, so that rare concurrent payment conflicts can be reconciled manually without automated gateway refunds. | `UC-17` | Must (`ARCH-A6`) | `TASK-28`, `TASK-29` |
| **US-23** | `EP-08` | As a product owner, I want automated concurrency/RBAC/E2E verification, CI checks, and a documented dual-project Vercel deployment setup, so that the completed MVP is reliable, secure, responsive, and easy to deploy. | `UC-01`–`UC-18` | Must | `TASK-30`, `TASK-31`, `TASK-32` |

---

## 3. Actionable Development Tasks (`TASK-01`–`TASK-32`)

> **Priority Scale:** `P0 (Critical Path / Must)` | `P1 (Core Feature / Must)` | `P2 (Polish / Should-Could)`  
> **Effort Scale (Relative):** `S (2 pts)` | `M (3 pts)` | `L (5 pts)` | `XL (8 pts)` — Total Backlog: **32 Tasks / 114 Relative Effort Points**

### Epic EP-01: Platform Foundation, Database Schema & Seed Baseline

#### TASK-01: Initialize `/client` & `/server` Monorepo Structure, Tooling & Env Templates
- **Parent:** `EP-01` / `US-01` | **Layer:** Platform / Docs | **Priority:** `P0` | **Effort:** `S` (`2 pts`)
- **Dependencies:** None
- **Description:** Create single-repository layout containing `/client` (Next.js App Router + TypeScript + Tailwind CSS) and `/server` (Express + TypeScript + Zod + Vitest), shared linting/formatting configs, `.gitignore`, and `.env.example` files for both projects documenting all required variables (`ARCH-A2`, `ARCH-A3`, `ARCH-A4`, `NFR-SEC-03`).
- **Acceptance Criteria:**
  - `npm run typecheck` and `npm run lint` run cleanly in both `/client` and `/server`.
  - `.env.example` in `/server` lists `MONGODB_URI`, `BETTER_AUTH_*`, `CLIENT_URL`, `SERVER_URL`, `SSLCOMMERZ_*`, and `EMAIL_*` with zero real secrets; `/client/.env.example` lists only `SERVER_API_URL`.
- **Completion Definition:** Both projects install, typecheck, and boot locally without errors; README documents local setup.

#### TASK-02: Build Next.js Client Shell, `/api/*` Rewrite Proxy & Shared UI Chrome
- **Parent:** `EP-01` / `US-01` | **Layer:** Frontend | **Priority:** `P0` | **Effort:** `S` (`2 pts`)
- **Dependencies:** `TASK-01`
- **Description:** Configure `client/next.config.ts` rewrites (`/api/:path*` → `${SERVER_API_URL}/api/:path*`), typed same-origin API fetch wrapper parsing `{ data, pagination, error }` envelopes, responsive root layout, role-aware navigation shell, and prominent independent educational project disclaimer banner/footer (`CON-01`, `ARCH-A2`, `NFR-USAB-01`).
- **Acceptance Criteria:**
  - Browser requests to `http://localhost:3000/api/health` proxy seamlessly to Express without CORS errors and forward cookies.
  - Non-official Bangladesh Railway–inspired educational disclaimer renders visibly on desktop (`1280px`) and mobile (`375px`).
- **Completion Definition:** Shared layout, API client helper, and rewrite proxy verified against running local Express server.

#### TASK-03: Bootstrap Express Serverless App, Zod Middleware, Error Handler, Logger & `/api/health`
- **Parent:** `EP-01` / `US-01` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-01`, `TASK-04`
- **Description:** Configure Express app export compatible with both local dev and Vercel Serverless Functions (`ARCH-A3`), mounting `express.json()` and `express.urlencoded({ extended: true })` cleanly after the `/api/auth/*splat` slot, generic Zod validation middleware (`body`/`query`/`params`), canonical error envelope middleware (`400`–`503`), secret-redacting structured JSON logger, and `GET /api/health` performing a 3s MongoDB `ping`.
- **Acceptance Criteria:**
  - Invalid request bodies return `{ error: { code: "VALIDATION_ERROR", message, details } }` with status `400`.
  - `GET /api/health` returns `200` when MongoDB Atlas responds and `503` when unreachable without leaking `MONGODB_URI`.
  - Logger outputs JSON to stdout and redacts passwords, cookies, and secret keys.
- **Completion Definition:** Express app exports cleanly for Vercel; unit/supertest checks pass for health and error formatting.

#### TASK-04: Implement Cached MongoDB Pool, 6 Mongoose Models & `scripts/init-indexes`
- **Parent:** `EP-01` / `US-02` | **Layer:** Database / Backend | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-01`
- **Description:** Implement `globalThis`-cached Mongoose/native `MongoClient` singleton (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, sharing the native client with Better Auth per `ARCH-A5`), define all 6 Mongoose schemas (`stations`, `trains`, `routes`, `trips`, `bookings`, `seatLegAllocations`) matching [05-database-design.md](./05-database-design.md), and build an idempotent `scripts/init-indexes` script pre-creating all 18 indexes (including unique `{ tripId, seatNumber, legIndex }`, covered `{ tripId, legIndex, seatNumber }`, partial unique `pnr` and `payment.tranId`, sparse `payment.manualRefundRequired`, and multikey search index).
- **Acceptance Criteria:**
  - Running `scripts/init-indexes` against MongoDB Atlas creates all collections and exact unique/partial/covered/multikey indexes idempotently.
  - Attempting to insert duplicate `(tripId, seatNumber, legIndex)` throws MongoDB `E11000`.
  - Integer BDT validators reject decimals or values `< 1`; `seatCapacity` rejects `< 1` or `> 100`.
- **Completion Definition:** All 6 models and `init-indexes` verified against MongoDB Atlas replica set; schema validation tests pass.

#### TASK-05: Build Repeatable Bangladesh Railway–Inspired Seed Script
- **Parent:** `EP-01` / `US-02` | **Layer:** Database / Tooling | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-04`, `TASK-06`, `TASK-10`
- **Description:** Create idempotent `scripts/seed` populating realistic educational sample data: stations (`DHK`, `BHB`, `CML`, `CGP`, `SYL`, `RJH`), active single-class `2+2` trains (e.g., *Suborna Express*, *Parabat Express*, ≤ 100 seats), multi-stop directional routes with integer BDT leg fares, upcoming `SCHEDULED` trips (including an overnight trip crossing midnight in `Asia/Dhaka` and two trips for the same train on one day), plus initial seeded `admin`, `operator`, and demo `passenger` accounts via Better Auth (`A2`, `A4`, `NFR-MAINT-01`).
- **Acceptance Criteria:**
  - Running `scripts/seed` twice produces zero duplicate records and zero errors.
  - Seeded Admin, Operator, and Passenger credentials authenticate successfully via Better Auth.
  - Seeded overnight trip has accurate `Asia/Dhaka` `departureLocalDate` per stop.
- **Completion Definition:** Seed script documented and verified idempotent on a fresh MongoDB Atlas dev database.

---

### Epic EP-02: Authentication, Better Auth RBAC & Account Management

#### TASK-06: Integrate Better Auth (`/api/auth/*splat`), MongoDB Adapter, Admin Plugin & Role Lock
- **Parent:** `EP-02` / `US-03`, `US-04` | **Layer:** Backend / Security | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-03`, `TASK-04`
- **Description:** Configure Better Auth using the shared native MongoDB client (`mongodbAdapter`), `emailAndPassword` auth (`scrypt`), built-in `admin` plugin with roles `passenger`, `operator`, `admin`, `trustedOrigins` (`CLIENT_URL` + localhost), and `HttpOnly; Secure; SameSite=Lax` cookies. Mount `toNodeHandler(auth)` at `/api/auth/*splat` **before** `express.json()`. Enforce server-side signup hook locking public registration strictly to `role = "passenger"` (`FR-AUTH-01`, `DIR-08`).
- **Acceptance Criteria:**
  - `POST /api/auth/sign-up/email` creates `passenger` only (even if payload contains `role: "admin"`), hashes password, and sends zero auth emails.
  - `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, and `GET /api/auth/get-session` work via Next.js `/api/*` rewrite without body-parser hangs.
  - Banned users cannot sign in (`403 ACCOUNT_BANNED`).
- **Completion Definition:** Auth endpoints pass integration tests covering signup, role-tampering rejection, login, logout, and banned-account lockout.

#### TASK-07: Implement Server-Side Session/RBAC/Ban Middleware & `/api/me` Profile Endpoints
- **Parent:** `EP-02` / `US-04`, `US-05` | **Layer:** Backend / Security | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-06`
- **Description:** Build reusable Express middleware (`requireAuth`, `requireRole(...roles)`) resolving session via `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`, returning `401 UNAUTHENTICATED` if absent, `403 ACCOUNT_BANNED` if `banned === true`, and `403 FORBIDDEN` if role mismatches (`FR-AUTH-03`). Implement `GET /api/me` and `PATCH /api/me` (`name` 2–100 chars; email/role immutable per `FR-AUTH-05`).
- **Acceptance Criteria:**
  - Unauthenticated calls to protected routes return `401`; cross-role calls return `403`.
  - `PATCH /api/me` updates `user.name` without modifying historical confirmed `bookings.customer.name`.
- **Completion Definition:** Middleware and `/api/me` unit/integration tests pass for all 3 roles plus Guest and banned Operator.

#### TASK-08: Build Auth & Profile Frontend Pages (`/login`, `/register`, `/profile`) & Role Guards
- **Parent:** `EP-02` / `US-03`, `US-04`, `US-05` | **Layer:** Frontend | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-02`, `TASK-07`
- **Description:** Implement Better Auth client integration over same-origin `/api/auth/*`, responsive `/register` (`name`, `email`, `password` only), `/login` (with return-URL redirect for Guest checkout flow), `/profile` display-name editor, header auth state + logout button, and client-side role route guards for `/bookings`, `/operator/*`, and `/admin/*`.
- **Acceptance Criteria:**
  - Guest registering or logging in from a pending seat-selection flow returns smoothly to the selected trip/segment.
  - Session persists across page reload; logout immediately clears UI state and blocks protected pages.
- **Completion Definition:** All auth/profile flows verified manually across Passenger, Operator, and Admin accounts on desktop & mobile.

#### TASK-09: Implement Admin Operator Account Provisioning & Ban API + UI
- **Parent:** `EP-02` / `US-06` | **Layer:** Full-Stack (Backend + Frontend) | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-06`, `TASK-07`, `TASK-08`
- **Description:** Implement `GET /api/admin/operators`, `POST /api/admin/operators` (`auth.api.createUser` with `role: "operator"`), and `PATCH /api/admin/operators/:operatorId/status` (`banUser`/`unbanUser` with immediate session revocation; rejects non-operator targets with `422`) (`FR-AUTH-04`). Build `/admin/operators` management page.
- **Acceptance Criteria:**
  - Admin can create an Operator, list/filter Operators, and disable/re-enable an Operator.
  - Disabling an active Operator immediately invalidates their session (`403 ACCOUNT_BANNED`).
- **Completion Definition:** API integration tests and Admin Operator UI verified end-to-end.

---

### Epic EP-04 (Early Domain Foundation): Pure Domain Engine

#### TASK-10: Build Pure Railway Domain Modules & Comprehensive Unit Tests
- **Parent:** `EP-04` / `US-11` | **Layer:** Backend / Domain / Testing | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-01`
- **Description:** Implement framework-free pure TypeScript modules in `/server/src/domain/`:
  - `segment-overlap.ts`: half-open interval overlap check (`s1 < e2 && s2 < e1`), deterministic `segmentKey` (`"s-e"`), `tripSegmentKey`, and `expandLegIndexes(s, e)`.
  - `fare-calculator.ts`: integer BDT cumulative leg sum (`sum(legs[s..e-1])`) and `totalFareBdt = seatCount * unitFareBdt`.
  - `asia-dhaka.ts`: deterministic `YYYY-MM-DD` local date derivation in `Asia/Dhaka` (`UTC+6`) and monotonic stop-schedule validator (`BR-CORE-04`).
  - `seat-layout.ts`: deterministic `2+2` row/col/position mapper for `1..seatCapacity` (`≤ 100`).
  - `pnr.ts`: non-guessable uppercase alphanumeric PNR generator (`BRX-XXXXXX`).
- **Acceptance Criteria:**
  - Unit tests cover all 6 truth-table overlap cases from [03-domain-analysis.md](./03-domain-analysis.md#43-worked-overlap-truth-table), boundary-touching reuse (`[1,3)` + `[3,4)`), multi-seat cumulative BDT sums, midnight-crossing `Asia/Dhaka` timestamps, and `2+2` geometry for capacities `1`, `40`, `100`.
- **Completion Definition:** 100% pass rate on Vitest domain unit test suite with zero database dependency (`NFR-MAINT-01`).

---

### Epic EP-03: Admin Master Data & Trip Schedule Management

#### TASK-11: Implement Admin Stations & Trains Backend APIs
- **Parent:** `EP-03` / `US-07`, `US-08` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-04`, `TASK-07`
- **Description:** Implement Admin-only endpoints: `GET/POST /api/admin/stations`, `PATCH/DELETE /api/admin/stations/:stationId` (blocking delete with `409 REFERENTIAL_CONFLICT` if referenced by any route/trip), and `GET/POST /api/admin/trains`, `GET/PATCH /api/admin/trains/:trainId` (enforcing integer `seatCapacity` `1..100`, injecting `2+2` layout, rejecting seat classes, and permitting `status: "INACTIVE"` even when booked trips exist per `ARCH-A1`).
- **Acceptance Criteria:**
  - Duplicate codes return `409 DUPLICATE_RESOURCE`; invalid capacities return `400 VALIDATION_ERROR`.
  - Referenced station deletion returns `409 REFERENTIAL_CONFLICT`; train deactivation succeeds even with booked trips.
- **Completion Definition:** All Station & Train endpoints match [openapi.yaml](./openapi.yaml) and pass API integration tests.

#### TASK-12: Implement Admin Multi-Stop Routes & Leg Fares Backend APIs
- **Parent:** `EP-03` / `US-09` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-10`, `TASK-11`
- **Description:** Implement `GET/POST /api/admin/routes` and `GET/PATCH /api/admin/routes/:routeId`. Validate `stops.length >= 2`, contiguous `stopOrder = 1..N`, zero duplicate stations, all stations `ACTIVE`, `legFaresBdt.length === N - 1`, and strictly positive integer BDT fares (`AMB-01-A`, `UD-04`). Persist denormalized station code/name snapshots and deterministic `legs[]` without mutating existing trips (`UD-01`).
- **Acceptance Criteria:**
  - Routes with `< 2` stops, duplicate stations, inactive stations, mismatched leg counts, or non-integer/zero fares are rejected (`400`/`422`).
  - Editing a Route never alters already-scheduled `trips` documents.
- **Completion Definition:** Route endpoints match OpenAPI 3.1 contract and pass validation/isolation integration tests.

#### TASK-13: Implement Admin Trip Scheduling & Inventory Protection Backend APIs
- **Parent:** `EP-03` / `US-10` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-10`, `TASK-11`, `TASK-12`
- **Description:** Implement `GET /api/admin/trips` (accessible read-only to both `admin` and `operator`), `POST /api/admin/trips`, `PATCH /api/admin/trips/:tripId`, and `DELETE /api/admin/trips/:tripId`. Enforce `ACTIVE` Train & Route on creation, embed immutable `trainSnapshot`, `routeSnapshot`, `stops[]` (with server-derived `Asia/Dhaka` `departureLocalDate`), and `legs[]` (supporting optional `legFareOverridesBdt`), allow multiple trips per train per day with unique `(trainId, departureAt)`, allow setting `status: "INACTIVE"` on booked trips (`UD-06`), block deleting trips with `CONFIRMED` bookings (`409`), and block lowering `seatCapacity` below `max(seatNumber)` in `seatLegAllocations` (`422`) (`FR-ADM-06`).
- **Acceptance Criteria:**
  - Two trips for the same train on the same date at different departure times succeed; identical `(trainId, departureAt)` returns `409`.
  - Non-monotonic stop schedules return `422`; booked trip deletion returns `409`; booked trip `INACTIVE` toggle returns `200`.
- **Completion Definition:** Trip scheduling and protection APIs pass all contract and edge-case integration tests.

#### TASK-14: Build Admin Master Data & Trip Scheduling Frontend UI
- **Parent:** `EP-03` / `US-07`, `US-08`, `US-09`, `US-10` | **Layer:** Frontend | **Priority:** `P1` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-08`, `TASK-11`, `TASK-12`, `TASK-13`
- **Description:** Build `/admin/stations`, `/admin/trains`, `/admin/routes`, and `/admin/trips` pages with paginated tables, search/status filters, dynamic multi-stop route & integer BDT leg-fare builder, `Asia/Dhaka` stop-schedule datetime inputs for trip creation, `ACTIVE`/`INACTIVE` toggles, and clear conflict error messaging for protected deletes/capacity edits.
- **Acceptance Criteria:**
  - Admin can complete the full master-data workflow in the browser: create Stations → Train (`≤ 100`) → Multi-Stop Route with leg fares → Scheduled Trip, then verify the Trip immediately appears in public search.
- **Completion Definition:** All 4 Admin CRUD modules work cleanly on desktop and mobile with proper form validation and API error handling.

---

### Epic EP-04: Public Multi-Stop Trip Search & Interactive `2+2` Seat Grid

#### TASK-15: Implement Public Stations, Multi-Stop Trip Search, Seat Layout & Availability APIs
- **Parent:** `EP-04` / `US-12`, `US-13` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-04`, `TASK-10`, `TASK-13`
- **Description:** Implement public Guest-accessible endpoints (`AMB-04-A`): `GET /api/stations` (`ACTIVE` sorted), `GET /api/trips/search` (multikey query on `SCHEDULED` + `stops.stationId` + `stops.departureLocalDate`, filtering `originStopOrder < destinationStopOrder`, computing live segment availability via covered `seatLegAllocations` index and cumulative integer BDT fare, supporting `sortBy`, `sortOrder`, `hideSoldOut`), `GET /api/trips/:tripId`, `GET /api/trips/:tripId/seat-layout` (`2+2` geometry), and `GET /api/trips/:tripId/availability`.
- **Acceptance Criteria:**
  - Search rejects `originStationId === destinationStationId` (`400`) and excludes `INACTIVE` or reverse-direction trips.
  - Overnight trip matches by boarding stop's `Asia/Dhaka` date; seat booked for `1-2` shows `AVAILABLE` for `2-4` and `BOOKED` for `1-3`.
  - Availability reads use embedded `trip` snapshots only (`DIR-06`).
- **Completion Definition:** All 5 public endpoints match OpenAPI 3.1 contract and pass multi-stop & overnight integration tests.

#### TASK-16: Build Public Multi-Stop Trip Search Page
- **Parent:** `EP-04` / `US-12` | **Layer:** Frontend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-02`, `TASK-15`
- **Description:** Build `/` landing & search experience with active station dropdowns (preventing same origin/destination), `Asia/Dhaka` travel date picker, result cards showing train name/code, boarding/alighting stations and times, cumulative integer BDT fare, live available seat count out of capacity, "Sold Out" indicator, sort controls (`departureAt` / `unitFareBdt`), and "Hide Sold Out" toggle (`FR-SRC-01`–`04`).
- **Acceptance Criteria:**
  - Guests can search trips without logging in, sort/filter results, and click into seat selection for any available trip.
  - Sold-out trips (`availableSeatCount === 0`) clearly indicate Sold Out and disable booking navigation.
- **Completion Definition:** Search UI verified responsive (`375px` and `1280px`) against seeded multi-stop and overnight trips.

#### TASK-17: Build Interactive `2+2` (`1–100`) Seat Grid Component & Guest Checkout Gate
- **Parent:** `EP-04` / `US-13` | **Layer:** Frontend | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-08`, `TASK-15`, `TASK-16`
- **Description:** Build reusable `SeatGrid` component rendering seats `1..seatCapacity` (≤ 100) in `2+2` train-aisle rows (4 seats/row, aisle after column 2 per `UD-05`) with accessible non-color-only visual states (`Available`, `Booked`, `Selected`), live selected-seats summary, unlimited seat selection (`CON-05`), dynamic integer BDT total (`count × unitFareBdt`), final-sale notice (`CON-04`), and Guest login/register redirect gate preserving trip/segment context (`AMB-04-A`). *(Reused by Operator counter booking in `TASK-27`.)*
- **Acceptance Criteria:**
  - Selecting 1 or all remaining seats updates fare accurately with zero artificial cap.
  - Booked seats on overlapping legs are disabled and non-selectable; legend uses icons/labels in addition to colors (`NFR-USAB-01`).
  - Clicking "Proceed to Checkout" as Guest routes to `/login` with return URL.
- **Completion Definition:** Reusable `SeatGrid` verified at `375px` and `1280px` across capacities up to 100 seats.

---

### Epic EP-05: Online Checkout, SSLCommerz Sandbox & Atomic Seat Allocation

#### TASK-18: Build Typed SSLCommerz Sandbox `fetch` Adapter & Test Mock Harness
- **Parent:** `EP-05` / `US-14`, `US-15` | **Layer:** Integration / Backend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-03`
- **Description:** Build `/server/src/lib/sslcommerz.ts` using native `fetch` (no `sslcommerz-lts` package per [04-architecture.md](./04-architecture.md#25-payment-integration-sslcommerz-sandbox--approved-amb-03-b)) implementing `initSandboxSession()` (`POST /gwprocess/v4/api.php` form-encoded with `SERVER_URL/api/payments/sslcommerz/*` callbacks and 7s timeout) and `validateSandboxOrder(valId)` (`GET /validator/api/validationserverAPI.php` with 7s timeout). Expose clean interface for deterministic Vitest mocking.
- **Acceptance Criteria:**
  - Always targets SSLCommerz Sandbox endpoints (`SSLCOMMERZ_IS_LIVE=false`, `CON-09`) and never logs `SSLCOMMERZ_STORE_PASSWD`.
  - Handles timeouts (> 7s) and malformed responses cleanly as typed `PAYMENT_GATEWAY_ERROR`.
- **Completion Definition:** Unit tests verify request encoding, response parsing, timeout handling, and sandbox-only URL enforcement.

#### TASK-19: Implement Online Checkout Initiation (`POST /api/bookings/checkout`) & Result Lookup (`GET /api/bookings/by-tran/:tranId`)
- **Parent:** `EP-05` / `US-14` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-07`, `TASK-10`, `TASK-15`, `TASK-18`
- **Description:** Implement `POST /api/bookings/checkout` (strictly `passenger` role) supporting optional `Idempotency-Key`, validating `SCHEDULED` trip, valid segment, unique seats (`1..seatCapacity`, unlimited count), pre-checking `seatLegAllocations` (`409 SEAT_CONFLICT`), computing integer BDT fare server-side, persisting `PENDING` booking with unique `payment.tranId` and profile-linked `customer` snapshot (`6A`), initializing SSLCommerz Sandbox session outside any DB TX, and marking `GATEWAY_INIT_FAILED` on gateway error (`502`). Implement `GET /api/bookings/by-tran/:tranId` scoped strictly to `passengerUserId`.
- **Acceptance Criteria:**
  - Client-injected fare/status/role fields are ignored; server computes exact `totalFareBdt`.
  - Duplicate `Idempotency-Key` from same Passenger reuses existing `PENDING` attempt safely.
  - Zero `seatLegAllocations` rows are created during checkout initiation (`AMB-02` / `ARCH-A6`).
- **Completion Definition:** Both endpoints match OpenAPI 3.1 contract and pass integration tests (pre-check conflict, idempotency, gateway error, RBAC).

#### TASK-20: Implement Atomic Online Booking Confirmation Service & SSLCommerz Callbacks (`/success`, `/ipn`, `/fail`, `/cancel`)
- **Parent:** `EP-05` / `US-15`, `US-16` | **Layer:** Backend / Database / Integration | **Priority:** `P0` | **Effort:** `XL` (`8 pts`)
- **Dependencies:** `TASK-10`, `TASK-18`, `TASK-19`, `TASK-22`
- **Description:** Build the core shared idempotent `confirmOnlineBooking(tranId, valId)` service and mount `POST /api/payments/sslcommerz/{success,ipn,fail,cancel}` directly on Express:
  1. Outside TX: idempotent early-exit if already `CONFIRMED` or `FAILED`; call SSLCommerz Order Validation API verifying `VALID`/`VALIDATED`, `tran_id`, `currency === "BDT"`, and exact integer `totalFareBdt`.
  2. Inside MongoDB ACID TX (`session.withTransaction`, retry on `WriteConflict`): re-read booking (`status === "PENDING"`), bulk-insert `M × L` rows into `seatLegAllocations` (`ordered: true`), assign unique `pnr`, update booking → `CONFIRMED` + `payment.status = "VALIDATED"`.
  3. On `E11000` (concurrent seat-leg race): TX aborts completely (zero partial seat claims); outside TX execute conditional update `PENDING → FAILED`, `payment.status = "CONFLICT_PAID_NEEDS_REFUND"`, `payment.failureReason = "SEAT_ALREADY_BOOKED"`, `payment.manualRefundRequired = true`, preserving `tranId`, `valId`, `bankTranId`, `validatedAmountBdt`, `paidAt` (`ARCH-A6`).
  4. On commit: dispatch confirmation email asynchronously/isolated outside TX (`TASK-22`).
  5. `/fail` & `/cancel`: conditional update filtered strictly on `status: "PENDING"`; `/success`, `/fail`, `/cancel` issue `303 See Other` redirects to `CLIENT_URL`.
- **Acceptance Criteria:**
  - Simultaneous `success` + `ipn` calls produce exactly 1 PNR and at most 1 email.
  - Validation mismatch or forged `val_id` transitions booking to `FAILED` (`VALIDATION_FAILED`, `manualRefundRequired: false`) with zero seat claims.
  - Losing concurrent validated payment becomes `FAILED` with `manualRefundRequired: true` and preserved `tranId`/`valId`; zero automated gateway refund is invoked.
  - Delayed `/fail` or `/cancel` never mutates an already `CONFIRMED` booking.
- **Completion Definition:** All 4 callback routes and shared confirmation service pass integration and race-condition tests.

#### TASK-21: Build Passenger Checkout Review & Post-Payment `/booking-result` UI
- **Parent:** `EP-05` / `US-14`, `US-16` | **Layer:** Frontend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-17`, `TASK-19`, `TASK-20`
- **Description:** Build checkout confirmation panel/modal (profile `name`/`email`, selected seats, server-verified fare breakdown, prominent "No cancellations and no refunds" warning per `FR-BKG-05`, generating client `Idempotency-Key` per submission, handling `409 SEAT_CONFLICT` with automatic seat-grid refresh, redirecting to `gatewayUrl`) and `/booking-result` page reading `tranId`/`status` query params, fetching `GET /api/bookings/by-tran/:tranId`, and rendering tailored screens for `failed`, `cancelled`, and `conflict` (clearly displaying `tranId` and manual refund reconciliation message per `ARCH-A6`).
- **Acceptance Criteria:**
  - Checkout UI explicitly displays non-refundable final-sale disclosure prior to payment redirect.
  - `/booking-result?tranId=...&status=conflict` clearly explains the seat was booked by another buyer first, displays `tranId`, and confirms manual refund reconciliation is flagged.
- **Completion Definition:** Checkout and all result states verified against live/mocked SSLCommerz Sandbox redirects.

---

### Epic EP-06: Confirmation Emails, Passenger Dashboard & Printable E-Tickets

#### TASK-22: Build Decoupled Confirmation Email Adapter, E-Ticket Template & Isolated Status Logger
- **Parent:** `EP-06` / `US-17` | **Layer:** Backend / Integration | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-03`, `TASK-04`
- **Description:** Build `/server/src/lib/email.ts` supporting `EMAIL_PROVIDER` (`brevo` HTTP API, `smtp` via Nodemailer, `resend`, or `console` for local dev per `ARCH-A5`). Create clean HTML + plaintext e-ticket template containing PNR, customer name, train name/code, origin → destination, `Asia/Dhaka` times, seat numbers, integer BDT total fare, non-refundable notice (`CON-04`), and educational disclaimer (`CON-01`). Execute strictly outside DB transactions inside `try/catch`, updating `bookings.emailNotification` (`SENT` / `FAILED` / `SKIPPED`) (`NFR-REL-01`, `FR-TKT-03`, `FR-TKT-04`).
- **Acceptance Criteria:**
  - Simulated provider outage logs `emailNotification.status = "FAILED"` (with sanitized error message) and never throws or rolls back a confirmed booking.
  - Zero auth lifecycle emails exist anywhere in the codebase (`CON-07`).
- **Completion Definition:** Email adapter verified with `console` provider in tests and live Brevo/SMTP test send.

#### TASK-23: Implement Passenger Booking History & Private E-Ticket APIs
- **Parent:** `EP-06` / `US-18` | **Layer:** Backend | **Priority:** `P0` | **Effort:** `S` (`2 pts`)
- **Dependencies:** `TASK-07`, `TASK-20`
- **Description:** Implement `GET /api/passenger/bookings` (paginated, optional `status` filter, strictly scoped to `passengerUserId === session.user.id`, sorted newest-first using partial index) and `GET /api/passenger/tickets/:pnr` (strictly scoped to owner + `status === "CONFIRMED"`, returning `404` for other users' PNRs or non-confirmed records per `FR-TKT-02`). Confirm zero cancel, refund, or email-resend endpoints exist (`CON-04`, `AMB-08`).
- **Acceptance Criteria:**
  - Passenger A receives `404` when requesting Passenger B's valid PNR.
  - E-ticket response includes PNR, `Asia/Dhaka` timestamps, seats, integer BDT fare, `emailNotification.status`, final-sale notice, and disclaimer.
- **Completion Definition:** Endpoints match OpenAPI 3.1 contract and pass ownership-isolation integration tests.

#### TASK-24: Build Passenger Dashboard (`/bookings`) & Print-Friendly E-Ticket View (`/tickets/[pnr]`)
- **Parent:** `EP-06` / `US-18` | **Layer:** Frontend | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-08`, `TASK-21`, `TASK-23`
- **Description:** Build `/bookings` paginated list with status badges (`CONFIRMED`, `PENDING`, `FAILED`, plus manual-refund indicator on conflict rows) and `/tickets/[pnr]` e-ticket screen with clean `@media print` CSS and "Print E-Ticket" button (`FR-TKT-04`), non-refundable final-sale badge, email delivery status indicator (no resend button per `AMB-08`), and educational disclaimer (`CON-01`).
- **Acceptance Criteria:**
  - Confirmed booking redirects from SSLCommerz `/success` straight to `/tickets/[pnr]` and renders complete ticket details.
  - Browser print preview produces a clean single-page ticket layout without navigation clutter; no cancel/refund/resend buttons exist.
- **Completion Definition:** Passenger dashboard and print layout verified across desktop and mobile browsers.

---

### Epic EP-07: Operator Counter Operations, PNR Verification & Trip Manifest

#### TASK-25: Implement Operator Counter-Assisted Booking API (`POST /api/operator/bookings`)
- **Parent:** `EP-07` / `US-19` | **Layer:** Backend / Database | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-07`, `TASK-10`, `TASK-22`
- **Description:** Implement `POST /api/operator/bookings` (strictly active non-banned `operator` role) accepting `{ tripId, originStationId, destinationStationId, seatNumbers, customer: { name, email? } }`. Validate `SCHEDULED` trip, valid segment, unique seats (`1..seatCapacity`, unlimited), compute integer BDT fare server-side, execute MongoDB ACID TX inserting `M × L` `seatLegAllocations` rows and `bookings` directly as `CONFIRMED` (`channel: "COUNTER"`, `payment.method: "COUNTER_CASH"`, `issuedByOperatorId`), roll back cleanly with `409 SEAT_CONFLICT` on `E11000`, and dispatch email outside TX if `customer.email` provided (else `emailNotification.status = "SKIPPED"`) (`FR-OPR-03`, `AMB-07-A`).
- **Acceptance Criteria:**
  - Counter booking immediately allocates seats, issues PNR, and reflects as `Booked` on public search/seat grid.
  - Omitting `customer.email` sets `emailNotification.status = "SKIPPED"`; providing it triggers isolated email send.
  - Overlapping seat conflict rolls back completely (`409`) with zero orphan documents.
- **Completion Definition:** Counter booking endpoint matches OpenAPI 3.1 contract and passes atomic conflict & email-option tests.

#### TASK-26: Implement Operator Read-Only PNR Verification & Trip Manifest APIs
- **Parent:** `EP-07` / `US-20` | **Layer:** Backend | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-07`, `TASK-20`, `TASK-25`
- **Description:** Implement `GET /api/operator/tickets/:pnr` (read-only verification for `operator` and `admin`; `valid: true` strictly for `CONFIRMED`, `404` if missing; zero check-in mutation per `AMB-09`) and `GET /api/operator/trips/:tripId/manifest` (paginated list of `CONFIRMED` bookings on `tripId` with optional `segmentKey` filter, trip summary, `distinctSeatsOccupied`, and segment spans showing non-overlapping seat reuse per `FR-OPR-01`, `FR-OPR-02`).
- **Acceptance Criteria:**
  - Both `ONLINE` and `COUNTER` confirmed PNRs verify as `valid: true` even if the Trip was later marked `INACTIVE`.
  - Manifest accurately lists distinct passengers reusing the same seat on disjoint legs (`1-2` and `3-4`).
- **Completion Definition:** Verification and manifest APIs match OpenAPI 3.1 contract and pass integration tests.

#### TASK-27: Build Operator Workspace Frontend UI (`/operator`)
- **Parent:** `EP-07` / `US-19`, `US-20` | **Layer:** Frontend | **Priority:** `P1` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-08`, `TASK-17`, `TASK-25`, `TASK-26`
- **Description:** Build `/operator` workspace comprising:
  1. **Counter Booking Tab:** Trip/segment selector, reusable `SeatGrid` (`TASK-17`), walk-in customer Name (req) + Email (optional) form, `409` auto-refresh, and instant printable PNR confirmation.
  2. **Ticket Verification Tab:** PNR search bar displaying clear Valid/Confirmed vs. Invalid/Not Found read-only ticket card (`AMB-09`).
  3. **Trip Manifest Tab:** Scheduled/inactive trip selector, occupancy KPIs, segment filter, and paginated passenger roster table.
- **Acceptance Criteria:**
  - Operator can issue a counter ticket, immediately verify its PNR, and see it listed on the trip manifest without switching tools.
- **Completion Definition:** All 3 Operator tabs verified responsive and role-locked against Passenger access.

---

### Epic EP-08: Admin Operations Dashboard, Manual Refund Reconciliation & Release Hardening

#### TASK-28: Implement Admin Dashboard, Bookings Browser & Manual Refund Reconciliation APIs
- **Parent:** `EP-08` / `US-21`, `US-22` | **Layer:** Backend | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-07`, `TASK-20`, `TASK-25`
- **Description:** Implement Admin-only endpoints: `GET /api/admin/dashboard` (aggregating `totalScheduledTrips`, `totalConfirmedBookings`, `totalSeatsSold`, `totalConfirmedRevenueBdt` strictly from `CONFIRMED` bookings per `FR-ADM-07`, plus `manualRefundRequiredCount` and `activeOperatorsCount`), `GET /api/admin/bookings` (paginated & filterable by `status`, `channel`, `tripId`, `pnr`, `tranId`, `manualRefundRequired`), `GET /api/admin/reconciliation/manual-refunds` (backed by partial index `{ "payment.manualRefundRequired": 1, createdAt: -1 }`), and `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes` (`ARCH-A6`, rejecting non-flagged bookings with `422`, never mutating status or `tranId`/`valId`).
- **Acceptance Criteria:**
  - Dashboard revenue/seat totals exclude `PENDING` and `FAILED` bookings.
  - Manual refund queue surfaces every `manualRefundRequired: true` record with intact `tranId` & `valId`; saving notes updates only `payment.manualRefundNotes`.
- **Completion Definition:** All 4 Admin operational endpoints match OpenAPI 3.1 contract and pass integration tests.

#### TASK-29: Build Admin Overview Dashboard, Bookings Explorer & Manual Refund Reconciliation UI
- **Parent:** `EP-08` / `US-21`, `US-22` | **Layer:** Frontend | **Priority:** `P1` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-08`, `TASK-28`
- **Description:** Build `/admin` KPI overview dashboard (with optional date range filter and direct badge link when `manualRefundRequiredCount > 0`), `/admin/bookings` filterable audit table, and `/admin/reconciliation` manual refund queue displaying `tranId`, `valId`, `bankTranId`, validated BDT amount, paid timestamp, conflicting journey/seats, and inline editor for offline `manualRefundNotes` (`ARCH-A6`).
- **Acceptance Criteria:**
  - Admin sees accurate confirmed-only metrics and can inspect/annotate flagged concurrent-conflict bookings without any cancel/auto-refund actions.
- **Completion Definition:** Admin operational views verified end-to-end against seeded and conflict-test data.

#### TASK-30: Build Automated Integration & Concurrency Stress Test Suite
- **Parent:** `EP-05`, `EP-07`, `EP-08` / `US-15`, `US-16`, `US-19`, `US-23` | **Layer:** Testing / QA | **Priority:** `P0` | **Effort:** `L` (`5 pts`)
- **Dependencies:** `TASK-20`, `TASK-25`, `TASK-26`, `TASK-28`
- **Description:** Build automated Vitest + Supertest integration suite running against a real MongoDB Atlas replica-set test DB covering all high-risk domain invariants:
  - 10-way concurrent online confirmation race on overlapping segments (`[1,3)` vs `[2,4)`) proving **at most 1** `CONFIRMED` and **9** `FAILED` with `manualRefundRequired = true` and preserved `tranId`/`valId` (`NFR-CONC-01`, `AC-E2E-02`).
  - Online-vs-Counter simultaneous race on the same seat-leg.
  - Multi-seat all-or-nothing rollback (`[4, 5]` where Seat 5 conflicts leaves Seat 4 unallocated).
  - Simultaneous duplicate `POST /success` + `POST /ipn` webhook idempotency (1 PNR, 1 email).
  - Non-overlapping segment reuse (`[1,2)` + `[2,3)` + `[3,4)` on Seat 12, `AC-E2E-01`).
  - Email provider error isolation (`CONFIRMED` persists with `emailNotification.status = "FAILED"`, `NFR-REL-01`).
  - Forged callback / amount mismatch rejection (`NFR-SEC-02`).
- **Acceptance Criteria:**
  - Entire integration & concurrency test suite runs reproducibly and passes 100% with zero double-booked `seatLegAllocations`.
- **Completion Definition:** Automated test suite committed, documented, and passing consistently across 3 consecutive runs.

#### TASK-31: Execute RBAC Security Audit, End-to-End Acceptance Verification (`AC-E2E-01`–`06`) & Responsive QA
- **Parent:** `EP-08` / `US-23` | **Layer:** Testing / Security / QA | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-14`, `TASK-24`, `TASK-27`, `TASK-29`, `TASK-30`
- **Description:** Verify all 6 SRS end-to-end scenarios (`AC-E2E-01`–`06`), full RBAC permission matrix across `Guest`, `Passenger`, `Operator`, `Admin` (and banned Operator), payload tamper resistance (role, fare, status), `HttpOnly` cookie privacy (`document.cookie`), absence of any cancel/refund/resend controls (`CON-04`, `AMB-08`), responsive UX at `375px` and `1280px` (`NFR-USAB-01`), and `< 1.5s` p95 response check for search & seat availability (`NFR-PERF-01`).
- **Acceptance Criteria:**
  - All 6 `AC-E2E` scenarios pass with documented evidence; zero `401`/`403` RBAC bypasses; zero secrets in client bundles.
- **Completion Definition:** QA & Security sign-off checklist completed with zero open P0/P1 defects.

#### TASK-32: Configure GitHub Actions CI, Dual-Project Vercel Deployment & Production Runbook
- **Parent:** `EP-08` / `US-23` | **Layer:** DevOps / Documentation | **Priority:** `P0` | **Effort:** `M` (`3 pts`)
- **Dependencies:** `TASK-04`, `TASK-05`, `TASK-30`, `TASK-31`
- **Description:** Set up GitHub Actions CI (`lint`, `typecheck`, domain unit tests, build check for `/client` and `/server`), configure two separate Vercel projects (`/client` → `CLIENT_URL`, `/server` → `SERVER_URL`) with verified environment variables, execute `scripts/init-indexes` and `scripts/seed` against production MongoDB Atlas, smoke-test live SSLCommerz Sandbox checkout + `303` redirect + same-origin Better Auth cookies on `*.vercel.app`, and write deployment/operations runbook (`CON-08`, `NFR-DEPL-01`).
- **Acceptance Criteria:**
  - Fresh Git push builds and deploys both Vercel projects cleanly.
  - `GET https://<client>.vercel.app/api/health` returns `200`, Better Auth cookies persist in Safari/Chrome on `*.vercel.app`, and a live SSLCommerz Sandbox payment confirms end-to-end.
- **Completion Definition:** Both Vercel deployments live, verified via production smoke test, and deployment runbook documented.

---

## 4. Task Dependency Graph

```mermaid
flowchart LR
    subgraph M1["M1: Foundation, Auth & Domain Engine"]
        T01["TASK-01: Monorepo & Env"]
        T02["TASK-02: Next.js Shell & Proxy"]
        T04["TASK-04: Mongo Pool, Schemas & Indexes"]
        T03["TASK-03: Express Shell, Zod & Health"]
        T10["TASK-10: Pure Domain Engine & Tests"]
        T06["TASK-06: Better Auth & Role Lock"]
        T07["TASK-07: RBAC Middleware & /api/me"]
        T05["TASK-05: Sample Data Seed Script"]
    end

    subgraph M2["M2: Master Data, Search & 2+2 Seat Grid"]
        T08["TASK-08: Auth & Profile UI"]
        T11["TASK-11: Stations & Trains API"]
        T12["TASK-12: Multi-Stop Routes API"]
        T13["TASK-13: Trip Schedules API"]
        T15["TASK-15: Public Search & Availability API"]
        T16["TASK-16: Trip Search UI"]
        T17["TASK-17: Interactive 2+2 Seat Grid UI"]
    end

    subgraph M3["M3: E2E Online Booking, SSLCommerz & E-Tickets"]
        T18["TASK-18: SSLCommerz Adapter"]
        T22["TASK-22: Decoupled Email Adapter"]
        T19["TASK-19: Checkout Init & by-tran API"]
        T20["TASK-20: Atomic Confirm TX & Callbacks"]
        T21["TASK-21: Checkout & Booking Result UI"]
        T23["TASK-23: Passenger History & Ticket API"]
        T24["TASK-24: Passenger Dashboard & Print UI"]
    end

    subgraph M4["M4: Operator Operations & Admin Portals"]
        T09["TASK-09: Admin Operators API & UI"]
        T14["TASK-14: Admin Master Data & Trips UI"]
        T25["TASK-25: Counter Booking API"]
        T26["TASK-26: PNR Verify & Manifest API"]
        T27["TASK-27: Operator Workspace UI"]
        T28["TASK-28: Admin Dashboard & Refunds API"]
        T29["TASK-29: Admin Dashboard & Refunds UI"]
    end

    subgraph M5["M5: Verification, Security & Vercel Release"]
        T30["TASK-30: Concurrency & Integration Tests"]
        T31["TASK-31: RBAC Security & E2E QA"]
        T32["TASK-32: CI & 2-Project Vercel Release"]
    end

    T01 --> T02
    T01 --> T04
    T01 --> T10
    T04 --> T03
    T03 --> T06
    T04 --> T06
    T06 --> T07
    T04 --> T05
    T06 --> T05
    T10 --> T05

    T02 --> T08
    T07 --> T08
    T04 --> T11
    T07 --> T11
    T10 --> T12
    T11 --> T12
    T10 --> T13
    T12 --> T13
    T10 --> T15
    T13 --> T15
    T02 --> T16
    T15 --> T16
    T08 --> T17
    T15 --> T17
    T16 --> T17

    T03 --> T18
    T03 --> T22
    T04 --> T22
    T07 --> T19
    T15 --> T19
    T18 --> T19
    T18 --> T20
    T19 --> T20
    T22 --> T20
    T17 --> T21
    T19 --> T21
    T20 --> T21
    T07 --> T23
    T20 --> T23
    T08 --> T24
    T21 --> T24
    T23 --> T24

    T07 --> T09
    T08 --> T09
    T08 --> T14
    T13 --> T14
    T07 --> T25
    T10 --> T25
    T22 --> T25
    T20 --> T26
    T25 --> T26
    T17 --> T27
    T25 --> T27
    T26 --> T27
    T20 --> T28
    T25 --> T28
    T08 --> T29
    T28 --> T29

    T20 --> T30
    T25 --> T30
    T26 --> T30
    T28 --> T30
    T14 --> T31
    T24 --> T31
    T27 --> T31
    T29 --> T31
    T30 --> T31
    T05 --> T32
    T31 --> T32
```
