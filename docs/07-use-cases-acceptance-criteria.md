# 07 — Use Cases and Acceptance Criteria

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed Delivery Specification (Stage 7 — Use Cases & Testable Acceptance Criteria)  
**Inputs:** [01-project-discovery.md](./01-project-discovery.md), [02-requirements.md](./02-requirements.md) (Approved SRS), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`–`ARCH-A6`), [05-database-design.md](./05-database-design.md), [06-api-design.md](./06-api-design.md)  
**Scope Boundary:** Functional and non-functional behavioral specification only—no application code is implemented and no approved business rules or architecture decisions are altered.

---

## 1. Actors & System Boundaries

### 1.1 Primary (Human) Actors

| Actor ID | Actor Name | Auth State / Role | Summary of Responsibilities |
| :--- | :--- | :--- | :--- |
| **ACT-01** | **Guest** | Unauthenticated | Browse active stations, search scheduled multi-stop trips, inspect segment-level availability and the `2+2` (`1–100`) seat grid (`AMB-04-A`), register as a `Passenger`, or log in. |
| **ACT-02** | **Passenger** | Authenticated (`passenger`) | Perform all Guest actions plus select unlimited available seats (`CON-05`), initiate SSLCommerz Sandbox online checkout, view booking outcomes, inspect personal booking history and print-friendly e-tickets, and update display name. |
| **ACT-03** | **Operator** | Authenticated (`operator`, Admin-managed) | Perform instant counter-assisted cash bookings (`COUNTER_CASH`) with walk-in customer name and optional email (`AMB-07-A`), verify tickets read-only by PNR (`AMB-09`), and inspect trip passenger manifests. |
| **ACT-04** | **Admin** | Authenticated (`admin`) | Manage stations, trains (`1–100`, single flat class, `2+2`), multi-stop routes with cumulative integer BDT leg fares, scheduled trips, Operator accounts (create/ban/unban), overview dashboard metrics, all bookings, and manual refund reconciliation records (`ARCH-A6`). |

### 1.2 Secondary (External System) Actors

| Actor ID | External System | Interaction Role |
| :--- | :--- | :--- |
| **SYS-01** | **SSLCommerz Sandbox** | Hosted sandbox checkout gateway (`AMB-03-B`, `CON-09`), `POST` redirect callbacks (`success`, `fail`, `cancel`), async `POST` IPN webhook, and authoritative **Order Validation API** (`val_id`, `tran_id`, amount, `BDT`). |
| **SYS-02** | **Transactional Email Provider** | Decoupled delivery adapter (Brevo HTTP API / Gmail SMTP / Resend / Console per `ARCH-A5`) strictly for booking confirmation e-ticket emails (`CON-07`, `5A`). |

---

## 2. Use Case Catalog Overview

| Use Case ID | Use Case Title | Primary / Secondary Actors | Mapped Requirements & Decisions | Primary API Endpoints |
| :--- | :--- | :--- | :--- | :--- |
| **UC-01** | Register Passenger Account | `Guest` | `FR-AUTH-01`, `NFR-SEC-01`, `CON-06`, `CON-10`, `AMB-06-A` | `POST /api/auth/sign-up/email` |
| **UC-02** | Log In, Maintain Same-Origin Session & Log Out | `Guest`, `Passenger`, `Operator`, `Admin` | `FR-AUTH-02`, `FR-AUTH-03`, `NFR-SEC-01`, `ARCH-A2` | `POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, `GET /api/auth/get-session` |
| **UC-03** | View & Update User Profile | `Passenger`, `Operator`, `Admin` | `FR-AUTH-05` | `GET /api/me`, `PATCH /api/me` |
| **UC-04** | Manage Railway Stations | `Admin` | `FR-ADM-01`, `FR-AUTH-03` | `GET/POST /api/admin/stations`, `PATCH/DELETE /api/admin/stations/:stationId` |
| **UC-05** | Manage Trains & Single-Class `2+2` Seat Capacity | `Admin` | `FR-ADM-02`, `FR-ADM-06`, `CON-03`, `ARCH-A1` | `GET/POST /api/admin/trains`, `GET/PATCH /api/admin/trains/:trainId` |
| **UC-06** | Manage Multi-Stop Routes & Cumulative BDT Leg Fares | `Admin` | `FR-ADM-03`, `FR-ADM-05`, `ARCH-A1` | `GET/POST /api/admin/routes`, `GET/PATCH /api/admin/routes/:routeId` |
| **UC-07** | Schedule, Update & Protect Trips with Embedded Snapshots | `Admin` | `FR-ADM-04`, `FR-ADM-06`, `ARCH-A1`, `AMB-05` | `GET/POST /api/admin/trips`, `PATCH/DELETE /api/admin/trips/:tripId` |
| **UC-08** | Search Multi-Stop Trips with Segment-Level Availability | `Guest` (and all roles) | `FR-SRC-01`, `FR-SRC-02`, `FR-SRC-03`, `FR-SRC-04`, `NFR-PERF-01`, `ARCH-A1` | `GET /api/stations`, `GET /api/trips/search`, `GET /api/trips/:tripId` |
| **UC-09** | Inspect Interactive `2+2` (`1–100`) Seat Grid & Select Seats | `Guest`, `Passenger` | `FR-BKG-01`, `FR-BKG-02`, `FR-BKG-05`, `CON-03`, `CON-04`, `CON-05`, `NFR-USAB-01` | `GET /api/trips/:tripId/seat-layout`, `GET /api/trips/:tripId/availability` |
| **UC-10** | Initiate Online Checkout & SSLCommerz Sandbox Session | `Passenger`, `SSLCommerz Sandbox` | `FR-BKG-03`, `FR-BKG-04`, `FR-BKG-05`, `FR-PAY-01`, `NFR-SEC-02`, `CON-09`, `ARCH-A6` | `POST /api/bookings/checkout` |
| **UC-11** | Validate Payment & Atomically Confirm Online Booking | `SSLCommerz Sandbox`, `Email Provider`, `Passenger` | `FR-PAY-02`, `FR-BKG-04`, `FR-TKT-01`, `FR-TKT-03`, `FR-TKT-04`, `NFR-CONC-01`, `NFR-REL-01`, `CON-07` | `POST /api/payments/sslcommerz/success`, `POST /api/payments/sslcommerz/ipn` |
| **UC-12** | Handle Payment Failure, Cancellation, Duplicate Webhooks & Concurrent Seat Conflict | `SSLCommerz Sandbox`, `Passenger` | `FR-PAY-03`, `FR-PAY-04`, `FR-BKG-04`, `NFR-CONC-01`, `NFR-SEC-02`, `ARCH-A6` | `POST /api/payments/sslcommerz/{success,ipn,fail,cancel}`, `GET /api/bookings/by-tran/:tranId` |
| **UC-13** | View Booking History & Print E-Ticket | `Passenger` | `FR-TKT-02`, `FR-TKT-04`, `FR-BKG-05`, `CON-01`, `CON-04`, `NFR-USAB-01`, `AMB-08` | `GET /api/passenger/bookings`, `GET /api/passenger/tickets/:pnr` |
| **UC-14** | Create Operator Counter-Assisted Booking (`COUNTER_CASH`) | `Operator`, `Email Provider` | `FR-OPR-03`, `FR-BKG-04`, `FR-TKT-01`, `FR-TKT-03`, `NFR-CONC-01`, `NFR-REL-01`, `AMB-07-A` | `POST /api/operator/bookings` |
| **UC-15** | Verify Ticket by PNR (Read-Only) & View Trip Passenger Manifest | `Operator`, `Admin` | `FR-OPR-01`, `FR-OPR-02`, `FR-AUTH-03`, `AMB-09` | `GET /api/operator/tickets/:pnr`, `GET /api/operator/trips/:tripId/manifest` |
| **UC-16** | Manage Operator Accounts (Create & Enable/Disable) | `Admin` | `FR-AUTH-04`, `FR-AUTH-03`, `NFR-SEC-01` | `GET/POST /api/admin/operators`, `PATCH /api/admin/operators/:operatorId/status` |
| **UC-17** | Reconcile Paid Seat-Conflict Bookings Requiring Manual Refund | `Admin` | `ARCH-A6`, `FR-ADM-07`, `FR-AUTH-03`, `NFR-CONC-01` | `GET /api/admin/reconciliation/manual-refunds`, `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes` |
| **UC-18** | View Admin Overview Dashboard, All Bookings & System Health | `Admin` (Health: Public) | `FR-ADM-07`, `NFR-DEPL-01`, `NFR-MAINT-01` | `GET /api/admin/dashboard`, `GET /api/admin/bookings`, `GET /api/health` |

---

## 3. Detailed Use Cases & Testable Acceptance Criteria

### UC-01: Register Passenger Account
- **Actors:** Guest
- **Preconditions:** User is unauthenticated; email address is not yet registered.
- **Postconditions:** New Better Auth `user` record exists with `role: "passenger"`, `scrypt`-hashed password, and active same-origin `HttpOnly` session cookie. No auth verification email is sent (`CON-07`).
- **Normal Flow:**
  1. Guest opens `/register` and enters `name` (2–100 chars), unique `email`, and `password` (≥ 8 chars).
  2. Client submits `POST /api/auth/sign-up/email` through Next.js `/api/*` rewrite proxy (`ARCH-A2`).
  3. Server validates input, forces `role = "passenger"` server-side, hashes password via Better Auth, persists user + session in MongoDB, and returns `200` with `HttpOnly; Secure; SameSite=Lax` cookie.
  4. Client redirects Passenger to the search page or pending checkout return URL.
- **Alternative Flows:**
  - *A1 (Return to Checkout):* If Guest came from the seat grid checkout gate (`UC-09`), Client redirects back to the selected trip/segment.
- **Failure / Exception Scenarios:**
  - *F1 (Duplicate Email):* Email already exists → server returns `422` validation error; no duplicate user created.
  - *F2 (Role Escalation Tampering):* Client payload injects `"role": "admin"` or `"role": "operator"` → server ignores/rejects client role and strictly assigns `"passenger"`.
  - *F3 (Invalid Input):* Password `< 8` chars or malformed email → `400 VALIDATION_ERROR`.
- **Acceptance Criteria:**
  - **AC-UC01-01:** *Given* a Guest submits valid `name`, unique `email`, and 8+ character `password` (with no phone field required), *When* `POST /api/auth/sign-up/email` executes, *Then* a `passenger` account is created with a non-plaintext password hash, an `HttpOnly` session cookie is issued, and zero signup emails are dispatched.
  - **AC-UC01-02:** *Given* a tampered signup payload includes `"role": "admin"`, *When* the request reaches the server, *Then* the created user's stored `role` is strictly `"passenger"`.
  - **AC-UC01-03:** *Given* an already-registered email is submitted, *When* registration runs, *Then* the server rejects the request with a clear validation error and leaves the existing user untouched.

---

### UC-02: Log In, Maintain Same-Origin Session & Log Out
- **Actors:** Guest, Passenger, Operator, Admin
- **Preconditions:** Account exists in Better Auth `user` collection.
- **Postconditions:** Valid credentials create a DB-backed Better Auth session cookie; logout destroys the session and clears the cookie.
- **Normal Flow:**
  1. User submits `email` and `password` on `/login` (`POST /api/auth/sign-in/email` via same-origin `/api/*` rewrite).
  2. Server verifies password hash and confirms `banned !== true`.
  3. Server issues `HttpOnly; Secure; SameSite=Lax` session cookie and returns user role (`passenger`, `operator`, or `admin`).
  4. Client routes user to their role workspace (`/`, `/operator`, or `/admin`).
  5. When user clicks Logout, Client calls `POST /api/auth/sign-out`; server revokes session and clears cookie.
- **Alternative Flows:**
  - *A1 (Session Hydration on Reload):* On page refresh, Client calls `GET /api/auth/get-session` via `/api/*` rewrite and restores role-appropriate UI.
- **Failure / Exception Scenarios:**
  - *F1 (Invalid Credentials):* Wrong email or password → returns generic `401` error without revealing whether the email exists.
  - *F2 (Banned Operator):* Disabled Operator (`banned: true`) attempts login or calls any protected API → rejected with `403 ACCOUNT_BANNED`.
  - *F3 (Unauthorized Role Access):* Passenger calls `/api/admin/*` or `/api/operator/*` → server RBAC middleware returns `403 FORBIDDEN`; unauthenticated caller receives `401 UNAUTHENTICATED`.
- **Acceptance Criteria:**
  - **AC-UC02-01:** *Given* a registered Passenger, Operator, or Admin submits valid credentials, *When* login completes over same-origin `/api/auth/sign-in/email`, *Then* `document.cookie` cannot read the session token (`HttpOnly`) and subsequent `/api/me` calls succeed with the user's role.
  - **AC-UC02-02:** *Given* a user submits an unknown email or wrong password, *When* login runs, *Then* the server returns `401` with identical generic error messaging.
  - **AC-UC02-03:** *Given* an authenticated Passenger calls `GET /api/admin/dashboard` or `POST /api/operator/bookings`, *When* RBAC middleware runs, *Then* the server responds `403 FORBIDDEN`.
  - **AC-UC02-04:** *Given* a user logs out via `POST /api/auth/sign-out`, *When* they retry `GET /api/me` with the cleared cookie, *Then* the server returns `401 UNAUTHENTICATED`.

---

### UC-03: View & Update User Profile
- **Actors:** Passenger, Operator, Admin
- **Preconditions:** User has a valid active non-banned session.
- **Postconditions:** User's `name` updates in Better Auth `user`; historical confirmed bookings keep their frozen `customer.name` snapshot.
- **Normal Flow:**
  1. Authenticated user opens `/profile`; Client fetches `GET /api/me`.
  2. User edits display `name` (2–100 chars) and submits `PATCH /api/me`.
  3. Server updates `user.name` and returns updated profile.
- **Failure / Exception Scenarios:**
  - *F1 (Immutable Field Tampering):* Payload attempts to alter `email` or `role` → stripped/rejected by Zod (`400 VALIDATION_ERROR`).
  - *F2 (Invalid Name Length):* Blank or 1-char name → `400 VALIDATION_ERROR`.
- **Acceptance Criteria:**
  - **AC-UC03-01:** *Given* an authenticated Passenger with an existing `CONFIRMED` booking updates their display name via `PATCH /api/me`, *When* the update succeeds, *Then* `GET /api/me` and future bookings reflect the new name while historical confirmed tickets preserve the original `customer.name` snapshot.

---

### UC-04: Manage Railway Stations
- **Actors:** Admin
- **Preconditions:** Admin is authenticated (`role: "admin"`).
- **Postconditions:** Station is created, updated, deactivated, or safely deleted if unreferenced.
- **Normal Flow:**
  1. Admin lists stations (`GET /api/admin/stations` with pagination/status/search).
  2. Admin creates a station (`POST /api/admin/stations`) with `name`, unique uppercase `code` (`^[A-Z0-9]{2,10}$`), and optional `city`.
  3. Admin updates station details or toggles `status` (`ACTIVE` / `INACTIVE`) via `PATCH /api/admin/stations/:stationId`.
  4. Admin deletes an unreferenced station via `DELETE /api/admin/stations/:stationId`.
- **Failure / Exception Scenarios:**
  - *F1 (Duplicate Station Code):* Submitting an existing `code` (case-insensitive normalized to uppercase) → `409 DUPLICATE_RESOURCE`.
  - *F2 (Referenced Station Delete):* Deleting a station present in any `routes.stops.stationId` or `trips.stops.stationId` → blocked with `409 REFERENTIAL_CONFLICT` (Admin may set `status: "INACTIVE"` instead).
- **Acceptance Criteria:**
  - **AC-UC04-01:** *Given* an Admin submits `{ name: "Dhaka Kamalapur", code: "dhk" }`, *When* `POST /api/admin/stations` runs, *Then* the station is persisted with normalized `code: "DHK"` and `status: "ACTIVE"`.
  - **AC-UC04-02:** *Given* Station `DHK` is referenced by at least one Route or Trip, *When* an Admin calls `DELETE /api/admin/stations/:stationId`, *Then* the server rejects the delete with `409 REFERENTIAL_CONFLICT` and preserves the station record.

---

### UC-05: Manage Trains & Single-Class `2+2` Seat Capacity
- **Actors:** Admin
- **Preconditions:** Admin is authenticated.
- **Postconditions:** Train is persisted with integer `seatCapacity` in `1..100`, single flat class, and `2+2` layout metadata (`columnsPerRow: 4`, `aisleAfterColumn: 2`).
- **Normal Flow:**
  1. Admin creates a train (`POST /api/admin/trains`) with `name`, unique `code`, and `seatCapacity` (`1..100`).
  2. Server automatically injects `seatLayout: { pattern: "2+2", columnsPerRow: 4, aisleAfterColumn: 2 }`.
  3. Admin edits train name, capacity, or `status` (`ACTIVE` / `INACTIVE`) via `PATCH /api/admin/trains/:trainId`.
- **Alternative Flows:**
  - *A1 (Deactivate Train with Booked Trips — `ARCH-A1` / `UD-06`):* Admin sets `status: "INACTIVE"` on a train that already has scheduled/booked trips. Server permits the update; existing trips continue operating on embedded `trainSnapshot`, while new trips cannot use the `INACTIVE` train.
- **Failure / Exception Scenarios:**
  - *F1 (Capacity Out of Bounds):* `seatCapacity < 1`, `> 100`, or non-integer → `400 VALIDATION_ERROR` (`CON-03`).
  - *F2 (Duplicate Train Code):* Duplicate `code` → `409 DUPLICATE_RESOURCE`.
- **Acceptance Criteria:**
  - **AC-UC05-01:** *Given* an Admin creates a train with `seatCapacity: 101` or `0`, *When* `POST /api/admin/trains` executes, *Then* the server returns `400 VALIDATION_ERROR`.
  - **AC-UC05-02:** *Given* a Train is referenced by an active Trip with `CONFIRMED` bookings, *When* an Admin sets the Train's `status` to `"INACTIVE"`, *Then* the update returns `200`, existing confirmed tickets remain valid, and attempting to schedule a *new* trip with that `INACTIVE` train returns `422 DOMAIN_RULE_VIOLATION`.

---

### UC-06: Manage Multi-Stop Routes & Cumulative BDT Leg Fares
- **Actors:** Admin
- **Preconditions:** Admin is authenticated; at least 2 `ACTIVE` stations exist.
- **Postconditions:** Directional Route is saved with contiguous ordered `stops[]` (`1..N`) and `N - 1` consecutive integer BDT `legs[]`.
- **Normal Flow:**
  1. Admin creates a route (`POST /api/admin/routes`) with `name`, unique `code`, ordered `stops` (`stopOrder = 1..N`), and `legFaresBdt` array of length `N - 1`.
  2. Server verifies all stations exist and are `ACTIVE`, zero duplicate stations exist on the route, `stopOrder` is contiguous `1..N`, and every leg fare is an integer `>= 1` BDT (`AMB-01-A`, `UD-04`).
  3. Admin edits route metadata, stops, or leg fares via `PATCH /api/admin/routes/:routeId`.
- **Alternative Flows:**
  - *A1 (Route Edit Isolation — `ARCH-A1` / `UD-01`):* Editing a route's stops or leg fares updates the template for *future* trips only; existing trips remain immutable on their embedded `stops[]` and `legs[]` snapshots.
- **Failure / Exception Scenarios:**
  - *F1 (Too Few or Duplicate Stops):* `< 2` stops, non-contiguous `stopOrder`, or repeated `stationId` → `400 VALIDATION_ERROR` / `422 DOMAIN_RULE_VIOLATION`.
  - *F2 (Invalid Leg Fares):* Length mismatch (`legFaresBdt.length !== stops.length - 1`), zero/negative fare, or decimal fare (e.g., `150.50`) → `400 VALIDATION_ERROR`.
- **Acceptance Criteria:**
  - **AC-UC06-01:** *Given* 4 active stations (`DHK`, `BHB`, `CML`, `CGP`) and `legFaresBdt: [200, 150, 250]`, *When* `POST /api/admin/routes` succeeds, *Then* 3 consecutive legs (`1→2`, `2→3`, `3→4`) are stored with integer BDT fares.
  - **AC-UC06-02:** *Given* an Admin later updates `legFaresBdt` on that Route, *When* an already-scheduled Trip is queried, *Then* the existing Trip still reports its original snapshotted stops and leg fares.

---

### UC-07: Schedule, Update & Protect Trips with Embedded Snapshots
- **Actors:** Admin
- **Preconditions:** Admin is authenticated; target Train and Route exist and are `ACTIVE`.
- **Postconditions:** Trip is persisted with embedded `trainSnapshot`, `routeSnapshot`, `stops[]` (full UTC instants + server-derived `Asia/Dhaka` `departureLocalDate`), and `legs[]`.
- **Normal Flow:**
  1. Admin submits `POST /api/admin/trips` with unique `tripCode`, `trainId`, `routeId`, per-stop ISO 8601 `Asia/Dhaka` timestamps (`stopSchedules`), and optional `legFareOverridesBdt`.
  2. Server validates Train & Route are `ACTIVE`, enforces monotonic timestamps (`arrival <= departure` at intermediate stops, `stop[k].departure < stop[k+1].arrival`), derives `departureLocalDate` (`"YYYY-MM-DD"` in `Asia/Dhaka`) per boarding stop, and snapshots train/route/stops/legs.
  3. Admin may schedule multiple trips for the same Train on the same date provided `(trainId, departureAt)` is unique (`UD-02`).
  4. Admin may toggle Trip `status` (`SCHEDULED` / `INACTIVE`), adjust `seatCapacity`, update future `legFaresBdt`, or delete an unbooked trip.
- **Alternative Flows:**
  - *A1 (Overnight Journey — `UD-03`):* Trip leaves Dhaka at `23:30+06:00` on `2026-12-05` (`departureLocalDate: "2026-12-05"`) and departs Bhairab at `00:45+06:00` on `2026-12-06` (`departureLocalDate: "2026-12-06"`).
  - *A2 (Deactivate Booked Trip — `UD-06`):* Admin sets a Trip with confirmed bookings to `status: "INACTIVE"`. Server allows it (`200`), hides it from new search/bookings, and preserves existing tickets/manifest access.
- **Failure / Exception Scenarios:**
  - *F1 (Non-Monotonic Schedule):* Any stop arrives before previous stop departs → `422 DOMAIN_RULE_VIOLATION`.
  - *F2 (Delete Booked Trip — `FR-ADM-06`):* `DELETE /api/admin/trips/:tripId` when ≥ 1 `CONFIRMED` booking exists → `409 REFERENTIAL_CONFLICT`.
  - *F3 (Capacity Drop Below Booked Seat — `FR-ADM-06`):* `PATCH /api/admin/trips/:tripId` lowering `seatCapacity` to `40` when Seat `45` is confirmed in `seatLegAllocations` → `422 DOMAIN_RULE_VIOLATION`.
  - *F4 (Duplicate Train Departure):* Same `(trainId, departureAt)` or duplicate `tripCode` → `409 DUPLICATE_RESOURCE`.
- **Acceptance Criteria:**
  - **AC-UC07-01:** *Given* an active Train is scheduled for a `07:00+06:00` Up trip and a `15:00+06:00` Down trip on `2026-12-05`, *When* both `POST /api/admin/trips` requests execute, *Then* both Trips succeed with independent seat inventories.
  - **AC-UC07-02:** *Given* a Trip has a `CONFIRMED` booking on Seat 45, *When* Admin attempts to delete the Trip or reduce `seatCapacity` to `44`, *Then* delete fails with `409 REFERENTIAL_CONFLICT` and capacity reduction fails with `422 DOMAIN_RULE_VIOLATION`.
  - **AC-UC07-03:** *Given* a Trip has `CONFIRMED` bookings, *When* Admin sets `status: "INACTIVE"`, *Then* the Trip disappears from `GET /api/trips/search` and blocks new bookings (`422`), while existing PNRs still verify as `CONFIRMED`.

---

### UC-08: Search Multi-Stop Trips with Segment-Level Availability
- **Actors:** Guest (and Passenger, Operator, Admin)
- **Preconditions:** Active stations and scheduled trips exist.
- **Postconditions:** Read-only list of matching `SCHEDULED` trips with live segment-level available seat counts and cumulative integer BDT unit fare.
- **Normal Flow:**
  1. User opens search page, picks `originStationId`, `destinationStationId`, and `travelDate` (`YYYY-MM-DD` in `Asia/Dhaka`), and optionally chooses `sortBy` (`departureAt` / `unitFareBdt`) or `hideSoldOut`.
  2. Client calls `GET /api/trips/search`.
  3. Server queries `SCHEDULED` trips where boarding stop matches `originStationId` and `departureLocalDate === travelDate`, and `destinationStationId` appears at `destinationStopOrder > originStopOrder`.
  4. For each matching trip, server queries `seatLegAllocations` (`tripId`, `originStopOrder <= legIndex < destinationStopOrder`), computes `availableSeatCount = seatCapacity - distinctBookedSeats`, and sums integer `trip.legs[].fareBdt` for the segment.
  5. UI renders train details, boarding/alighting times (`Asia/Dhaka`), cumulative unit fare (BDT), live available seat count, and Sold Out badge if `0`.
- **Alternative Flows:**
  - *A1 (Overnight Boarding Date Match):* Searching `Bhairab → Chattogram` on `2026-12-06` finds an overnight train that started in Dhaka on `2026-12-05` at `23:30` and departs Bhairab on `2026-12-06` at `00:45`.
  - *A2 (Zero Available Seats):* Trip displays "Sold Out" and disables seat selection (or is hidden when `hideSoldOut=true`).
- **Failure / Exception Scenarios:**
  - *F1 (Same Origin & Destination):* `originStationId === destinationStationId` → `400 VALIDATION_ERROR`.
  - *F2 (Reverse Direction):* Route has `originStopOrder > destinationStopOrder` → excluded from search results.
- **Acceptance Criteria:**
  - **AC-UC08-01:** *Given* a 4-stop Trip (`DHK(1)→BHB(2)→CML(3)→CGP(4)`) with leg fares `[200, 150, 250]` and Seat 12 `CONFIRMED` for `DHK→BHB` (`[1,2)`), *When* a Guest searches `BHB→CGP`, *Then* `unitFareBdt` is `400` and Seat 12 is counted as **available**; *When* searching `DHK→CML`, `unitFareBdt` is `350` and Seat 12 is counted as **booked**.
  - **AC-UC08-02:** *Given* an overnight Trip departs Dhaka `2026-12-05 23:30+06:00` and Bhairab `2026-12-06 00:45+06:00`, *When* searching `Bhairab → Chattogram` for `2026-12-06`, *Then* the Trip is returned accurately.
  - **AC-UC08-03:** *Given* a Trip is marked `INACTIVE`, *When* any user runs `GET /api/trips/search`, *Then* the `INACTIVE` Trip is never returned.

---

### UC-09: Inspect Interactive `2+2` (`1–100`) Seat Grid & Select Seats
- **Actors:** Guest, Passenger
- **Preconditions:** User selected a matching Trip and valid `(originStationId, destinationStationId)` segment.
- **Postconditions:** User views real-time `Available` / `Booked` / `Selected` states in a `2+2` aisle grid and proceeds toward checkout (Guests are gated to login/register).
- **Normal Flow:**
  1. Client fetches `GET /api/trips/:tripId/availability?originStationId=...&destinationStationId=...` (and `/seat-layout` geometry).
  2. UI renders contiguous seats `1..seatCapacity` (≤ 100) in `2+2` rows (2 left | aisle | 2 right) with accessible, non-color-only status legend (`Available`, `Booked`, `Selected`).
  3. User toggles any number of `Available` seats (`1` up to all remaining available seats — zero per-person cap per `CON-05`).
  4. UI dynamically displays `selectedSeats`, `unitFareBdt`, `totalFareBdt = selectedSeats.length × unitFareBdt`, and explicit "No cancellations and no refunds" disclosure (`CON-04`).
  5. Authenticated `Passenger` clicks "Proceed to Checkout".
- **Alternative Flows:**
  - *A1 (Guest Checkout Gate — `AMB-04-A`):* When an unauthenticated Guest clicks "Proceed to Checkout", Client prompts/redirects to `/login` or `/register` preserving return context.
- **Failure / Exception Scenarios:**
  - *F1 (Invalid Segment Query):* `originStopOrder >= destinationStopOrder` or station not on Trip → `422 DOMAIN_RULE_VIOLATION`.
  - *F2 (Booked Seat Clicked):* Seat already confirmed on an overlapping leg is disabled and cannot be selected.
- **Acceptance Criteria:**
  - **AC-UC09-01:** *Given* a Trip with `seatCapacity: 60`, *When* the seat grid renders on `375px` mobile and `1280px` desktop viewports, *Then* all 60 seats render in 15 rows of `2+2` with clear text/icon/color differentiation for `Available`, `Booked`, and `Selected`, plus the educational disclaimer.
  - **AC-UC09-02:** *Given* 15 seats are available for `Bhairab → Chattogram`, *When* a Passenger selects all 15 seats, *Then* no per-person limit blocks selection and total fare updates to `15 × unitFareBdt`.
  - **AC-UC09-03:** *Given* a Guest selects seats and clicks "Proceed to Checkout", *When* unauthenticated, *Then* checkout is not initiated and the Guest is routed to login/registration.

---

### UC-10: Initiate Online Checkout & SSLCommerz Sandbox Session
- **Actors:** Passenger (Primary), SSLCommerz Sandbox (Secondary)
- **Preconditions:** Authenticated `Passenger` selected ≥ 1 seat on a `SCHEDULED` Trip and valid segment.
- **Postconditions:** `PENDING` booking is persisted with unique `tranId`, frozen BDT fare, profile-linked `customer` (`name`, `email`), and `manualRefundRequired: false`; Passenger is redirected to SSLCommerz Sandbox `GatewayPageURL`. No seats are locked (`AMB-02` / `ARCH-A6`).
- **Normal Flow:**
  1. Passenger reviews summary showing profile `name`/`email` (`6A`), selected seats, integer BDT total, and non-refundable warning (`FR-BKG-05`), and confirms checkout.
  2. Client sends `POST /api/bookings/checkout` with optional `Idempotency-Key` header and `{ tripId, originStationId, destinationStationId, seatNumbers }`.
  3. Server loads Trip (`SCHEDULED`), validates segment & unique `seatNumbers` (`1..seatCapacity`), pre-checks `seatLegAllocations` for any confirmed overlap, computes `unitFareBdt` & `totalFareBdt` strictly on the server (`NFR-SEC-02`), and inserts `PENDING` booking with unique `payment.tranId`.
  4. Server calls SSLCommerz Sandbox Session Init API (`SERVER_URL/api/payments/sslcommerz/{success,fail,cancel,ipn}`) outside any DB transaction.
  5. Server returns `201` with `gatewayUrl`; Client redirects browser to SSLCommerz Sandbox.
- **Alternative Flows:**
  - *A1 (Double-Click Idempotency):* Repeating the exact same `(passengerUserId, Idempotency-Key)` while the matching `PENDING` booking exists returns the existing checkout attempt cleanly instead of creating duplicate `PENDING` records.
- **Failure / Exception Scenarios:**
  - *F1 (Seat Already Confirmed on Pre-Check):* Any selected seat is already confirmed on an overlapping leg → returns `409 SEAT_CONFLICT` with `conflictingSeats[]`; UI prompts seat-map refresh.
  - *F2 (Trip Became `INACTIVE` or Invalid Seats):* Trip is `INACTIVE`, duplicate seat numbers `[12, 12]`, or seat `> seatCapacity` → `422 DOMAIN_RULE_VIOLATION` / `400 VALIDATION_ERROR`.
  - *F3 (Client Fare Tampering):* Client injects bogus `totalFareBdt: 1` → ignored/stripped by Zod; server charges exact computed `seatCount × unitFareBdt`.
  - *F4 (SSLCommerz Gateway Unreachable / Timeout > 7s):* Server marks `PENDING` doc `FAILED` (`GATEWAY_INIT_FAILED`, `manualRefundRequired: false`) and returns `502 PAYMENT_GATEWAY_ERROR`.
- **Acceptance Criteria:**
  - **AC-UC10-01:** *Given* a Passenger submits checkout for Seats `[1, 2, 3]` on `Dhaka → Cumilla` (`350 BDT` unit fare), *When* `POST /api/bookings/checkout` runs, *Then* a `PENDING` booking is created with `pricing.totalFareBdt = 1050`, `seatLegAllocations` has zero new rows (no pre-payment hold), and SSLCommerz Sandbox receives `amount = 1050` in `BDT`.
  - **AC-UC10-02:** *Given* Seat 2 was already confirmed on `Bhairab → Chattogram`, *When* Passenger attempts checkout for Seats `[1, 2]` on `Dhaka → Cumilla`, *Then* the server aborts with `409 SEAT_CONFLICT` listing `[2]` and creates no `PENDING` booking.
  - **AC-UC10-03:** *Given* an Operator or Admin calls `POST /api/bookings/checkout`, *When* RBAC executes, *Then* the server returns `403 FORBIDDEN`.

---

### UC-11: Validate Payment & Atomically Confirm Online Booking
- **Actors:** SSLCommerz Sandbox (Primary Trigger), Transactional Email Provider (Secondary), Passenger
- **Preconditions:** Passenger completed payment on SSLCommerz Sandbox for a `PENDING` booking (`tranId`); SSLCommerz sends `POST /api/payments/sslcommerz/success` and/or `POST /api/payments/sslcommerz/ipn` directly to `SERVER_URL`.
- **Postconditions:** Booking transitions atomically to `CONFIRMED` with unique `pnr`, `M × L` rows exist in `seatLegAllocations`, confirmation email is attempted outside the DB transaction (`SENT` or `FAILED`), and browser redirects (`303`) to `CLIENT_URL/tickets/:pnr`.
- **Normal Flow:**
  1. Server receives `tran_id` and `val_id` on `/success` or `/ipn` (`application/x-www-form-urlencoded`).
  2. *(Outside TX)* Server loads `booking` by `payment.tranId` and calls **SSLCommerz Order Validation API** verifying `status ∈ {VALID, VALIDATED}`, `tran_id === booking.payment.tranId`, `currency === "BDT"`, and `Math.round(Number(amount)) === booking.pricing.totalFareBdt`.
  3. *(Inside MongoDB ACID TX)* Server re-reads booking (confirming `status === "PENDING"`), inserts all `seatNumbers × legIndexes` documents into `seatLegAllocations` (guarded by unique index `{ tripId, seatNumber, legIndex }`), generates unique `pnr`, and updates booking to `status: "CONFIRMED"`, `payment.status: "VALIDATED"`, storing `valId`, `bankTranId`, `cardType`, `validatedAmountBdt`, `paidAt`, `confirmedAt`.
  4. Transaction commits.
  5. *(Outside TX)* Server calls `EmailAdapter.sendBookingConfirmation()` inside isolated `try/catch` and updates `emailNotification.status` to `SENT` (or `FAILED`).
  6. `/success` responds with **`303 See Other`** → `CLIENT_URL/tickets/:pnr`; `/ipn` responds with `200`.
- **Failure / Exception Scenarios:**
  - *F1 (Email Provider Outage — `NFR-REL-01`):* Email API throws timeout/500 after DB commit → caught cleanly; booking remains `CONFIRMED` with valid PNR and `emailNotification.status = "FAILED"`.
  - *F2 (Forged Direct Callback / Validation Mismatch — `NFR-SEC-02`):* Caller posts bogus `val_id` or SSLCommerz Validation API reports invalid status or amount mismatch → booking transitions `PENDING → FAILED` (`VALIDATION_FAILED`, `manualRefundRequired: false`), zero seat-legs written, `/success` redirects (`303`) to `CLIENT_URL/booking-result?tranId=...&status=failed`.
- **Acceptance Criteria:**
  - **AC-UC11-01:** *Given* a `PENDING` booking for Seats `[1, 2, 3]` on `Dhaka → Cumilla` (`legIndexes: [1, 2]`), *When* SSLCommerz Validation API confirms `VALID` for exact BDT amount and all 6 seat-legs are free, *Then* MongoDB atomically commits 6 `seatLegAllocations` rows and `bookings.status = "CONFIRMED"` with a unique PNR, and `/success` returns `303` to `CLIENT_URL/tickets/:pnr`.
  - **AC-UC11-02:** *Given* the Email Provider fails with a 500 error during confirmation, *When* confirmation runs, *Then* the `CONFIRMED` booking and `seatLegAllocations` remain committed and `emailNotification.status` is logged as `"FAILED"`.
  - **AC-UC11-03:** *Given* a forged `POST /api/payments/sslcommerz/success` has an invalid `val_id` or mismatched amount, *When* server validates against SSLCommerz Validation API, *Then* the booking is never confirmed, zero `seatLegAllocations` are inserted, and status becomes `FAILED`.

---

### UC-12: Handle Payment Failure, Cancellation, Duplicate Webhooks & Concurrent Seat Conflict
- **Actors:** SSLCommerz Sandbox (Primary Trigger), Passenger
- **Preconditions:** An online `PENDING` booking exists; one of four non-happy-path events occurs: gateway failure, gateway cancel, duplicate confirmation webhook/redirect, or concurrent overlapping seat-leg race (`E11000`).
- **Postconditions:** Zero double-booked seats (`NFR-CONC-01`), zero duplicate emails (`FR-PAY-04`), terminal states protected (`DIR-02`), and any losing paid concurrent booking flagged with `manualRefundRequired: true` preserving `tranId` and `valId` (`ARCH-A6`).
- **Scenarios (Normal / Alternative / Failure Flows):**
  - **Scenario S1 (Gateway Failure / Cancel — `FR-PAY-03`):**
    1. SSLCommerz posts to `/api/payments/sslcommerz/fail` or `/cancel` with `tran_id`.
    2. Server executes conditional update `{ "payment.tranId": tran_id, status: "PENDING" }` → `status: "FAILED"`, `payment.status: "GATEWAY_FAILED" | "GATEWAY_CANCELLED"`, `manualRefundRequired: false`.
    3. Server responds `303 See Other` → `CLIENT_URL/booking-result?tranId=...&status=failed|cancelled`.
    4. Client fetches `GET /api/bookings/by-tran/:tranId` and shows failure/cancel message with retry search button.
  - **Scenario S2 (Late/Spoofed Fail or Cancel After Confirm):**
    - Because the update filters strictly on `status: "PENDING"`, a delayed `/fail` or `/cancel` callback for an already `CONFIRMED` booking modifies 0 documents and never alters the ticket.
  - **Scenario S3 (Duplicate Simultaneous `success` + `ipn` Webhooks — `FR-PAY-04`):**
    1. Both `/success` and `/ipn` invoke shared `confirmOnlineBooking(tranId, valId)` milliseconds apart.
    2. First transaction commits `CONFIRMED` + PNR + 1 confirmation email.
    3. Second execution sees `status !== "PENDING"` (either on fast pre-check or inside TX re-read), exits idempotently without inserting duplicate `seatLegAllocations`, without regenerating PNR, and without sending a second email.
  - **Scenario S4 (Concurrent Payment Seat-Leg Race — `ARCH-A6`, `NFR-CONC-01`):**
    1. Passenger A (`Dhaka → Cumilla`, Seat 5) and Passenger B (`Bhairab → Chattogram`, Seat 5) both complete SSLCommerz Sandbox payment near-simultaneously (no pre-payment hold in MVP).
    2. Passenger A's MongoDB ACID transaction commits `(tripId, 5, 1)` and `(tripId, 5, 2)` first → `CONFIRMED`.
    3. Passenger B's transaction attempts to insert `(tripId, 5, 2)` and `(tripId, 5, 3)` → MongoDB throws **`E11000 duplicate key error`** and atomically rolls back `(tripId, 5, 3)` too (**zero partial seat claims**).
    4. Outside TX, server updates Passenger B's booking conditionally (`PENDING` → `FAILED`):
       - `payment.status = "CONFLICT_PAID_NEEDS_REFUND"`
       - `payment.failureReason = "SEAT_ALREADY_BOOKED"`
       - `payment.manualRefundRequired = true`
       - Preserves `payment.tranId`, `payment.valId`, `payment.bankTranId`, `payment.cardType`, `payment.validatedAmountBdt`, `payment.paidAt`.
    5. No PNR is assigned; zero automated gateway refund is triggered (`ARCH-A6`); `/success` redirects `303` → `CLIENT_URL/booking-result?tranId=...&status=conflict`.
    6. Client displays clear conflict explanation showing `tranId` and advising that the booking is flagged for manual refund reconciliation.
- **Acceptance Criteria:**
  - **AC-UC12-01 (Fail/Cancel):** *Given* a `PENDING` booking receives `POST /api/payments/sslcommerz/fail` or `/cancel`, *When* handled, *Then* booking becomes `FAILED` (`manualRefundRequired: false`), zero seats are occupied, and browser redirects `303` to `/booking-result`.
  - **AC-UC12-02 (Idempotent Webhooks):** *Given* `POST /success` and `POST /ipn` arrive concurrently or repeatedly for the same valid `tran_id`, *When* both execute, *Then* exactly 1 `CONFIRMED` booking, 1 PNR, 1 set of `seatLegAllocations`, and at most 1 confirmation email are produced.
  - **AC-UC12-03 (Concurrent Seat Race & Manual Refund Flag):** *Given* 10 concurrent validated confirmations target Seat 5 on overlapping segments (`[1,3)` and `[2,4)`), *When* all 10 execute simultaneously, *Then* **strictly 1** becomes `CONFIRMED` with a PNR and all **9** others become `FAILED` with `payment.status = "CONFLICT_PAID_NEEDS_REFUND"`, `payment.manualRefundRequired = true`, zero rows in `seatLegAllocations`, and non-null preserved `payment.tranId` and `payment.valId`.
  - **AC-UC12-04 (All-or-Nothing Multi-Seat Conflict):** *Given* Booking B requests Seats `[4, 5]` and Seat 5 conflicts on `Leg 2` while Seat 4 is free, *When* confirmation runs, *Then* MongoDB rolls back Seat 4 as well—zero orphaned `seatLegAllocations` rows exist for Booking B.
  - **AC-UC12-05 (Terminal Immutability):** *Given* a booking is already `CONFIRMED`, *When* a delayed `/fail` or `/cancel` callback arrives for its `tran_id`, *Then* the booking remains `CONFIRMED` with its PNR intact.

---

### UC-13: View Booking History & Print E-Ticket
- **Actors:** Passenger
- **Preconditions:** Passenger is authenticated.
- **Postconditions:** Passenger inspects personal bookings and prints confirmed e-tickets; no cancel, refund, or email-resend controls appear.
- **Normal Flow:**
  1. Passenger opens `/bookings`; Client calls `GET /api/passenger/bookings` (paginated, newest-first, optional `status` filter).
  2. Passenger clicks a `CONFIRMED` booking to open `/tickets/:pnr`; Client calls `GET /api/passenger/tickets/:pnr`.
  3. E-ticket renders PNR, customer name/email, train name/code, origin & destination stations, `Asia/Dhaka` departure/arrival date/time, seat numbers, integer BDT total fare, payment method, `emailNotification.status`, non-refundable final-sale notice (`CON-04`), and educational disclaimer (`CON-01`).
  4. Passenger clicks "Print E-Ticket" using clean `@media print` styling (`FR-TKT-04`).
- **Failure / Exception Scenarios:**
  - *F1 (Cross-User Access Attempt — `FR-TKT-02`):* Passenger A requests Passenger B's PNR → server returns `404 NOT_FOUND` (prevents PNR enumeration).
  - *F2 (Non-Confirmed Booking):* Requesting `/api/passenger/tickets/:pnr` for a `PENDING`/`FAILED` booking → `404 NOT_FOUND`.
- **Acceptance Criteria:**
  - **AC-UC13-01:** *Given* Passenger A has 2 `CONFIRMED` and 1 `FAILED` booking, *When* Passenger A calls `GET /api/passenger/bookings`, *Then* only Passenger A's bookings are returned newest-first, and no cancel, refund, or email-resend button exists in the UI (`CON-04`, `AMB-08`).
  - **AC-UC13-02:** *Given* Passenger A requests `GET /api/passenger/tickets/:pnr` using Passenger B's valid PNR, *When* the request runs, *Then* the server returns `404 NOT_FOUND`.

---

### UC-14: Create Operator Counter-Assisted Booking (`COUNTER_CASH`)
- **Actors:** Operator (Primary), Transactional Email Provider (Secondary)
- **Preconditions:** Authenticated non-banned `Operator` selects a `SCHEDULED` Trip, valid segment, and ≥ 1 available seat.
- **Postconditions:** Booking commits atomically as `CONFIRMED` (`channel: "COUNTER"`, `payment.method: "COUNTER_CASH"`, `issuedByOperatorId`), `M × L` rows written to `seatLegAllocations`, unique PNR returned immediately, and confirmation email sent if optional walk-in email was supplied (else `SKIPPED`).
- **Normal Flow:**
  1. Operator searches/selects a `SCHEDULED` trip and segment in `/operator/counter-booking` and picks available seats on the interactive `2+2` (`1–100`) seat grid.
  2. Operator enters walk-in `customer.name` (required, 2–100 chars) and optional `customer.email` (`AMB-07-A`).
  3. Client submits `POST /api/operator/bookings`.
  4. *(Inside MongoDB ACID TX)* Server validates Trip (`SCHEDULED`), segment, unique seats (`1..seatCapacity`, no cap), computes integer BDT fare, inserts `M × L` `seatLegAllocations` rows, and inserts `bookings` directly as `CONFIRMED` with unique PNR.
  5. *(Outside TX)* If `customer.email` provided, dispatches confirmation email in isolated `try/catch` (`SENT` / `FAILED`); otherwise sets `emailNotification.status = "SKIPPED"`.
  6. UI displays confirmed PNR and printable receipt immediately.
- **Failure / Exception Scenarios:**
  - *F1 (Seat Conflict Race — `E11000`):* Another Operator or online confirmation claimed an overlapping seat-leg first → MongoDB rolls back transaction completely (0 booking docs, 0 seat-leg docs) and returns `409 SEAT_CONFLICT`; UI refreshes seat grid.
  - *F2 (Banned Operator or Non-Operator Role):* Disabled Operator (`banned: true`) gets `403 ACCOUNT_BANNED`; Admin or Passenger gets `403 FORBIDDEN`.
- **Acceptance Criteria:**
  - **AC-UC14-01 (With Optional Email):** *Given* an active Operator submits a counter booking for Seat 30 with walk-in `name` and valid `email`, *When* `POST /api/operator/bookings` commits, *Then* booking is immediately `CONFIRMED` (`COUNTER_CASH`), `issuedByOperatorId` is stored, Seat 30 becomes `Booked` on public search/seat grid for overlapping segments, and 1 confirmation email is attempted.
  - **AC-UC14-02 (Without Email):** *Given* an Operator omits `customer.email`, *When* counter booking commits, *Then* booking is `CONFIRMED` with a valid PNR and `emailNotification.status = "SKIPPED"`.
  - **AC-UC14-03 (Atomic Conflict Rollback):** *Given* Seat 30 is already confirmed on an overlapping leg (or raced concurrently by an online confirmation), *When* Operator submits Seats `[29, 30]`, *Then* server returns `409 SEAT_CONFLICT` and persists zero booking documents and zero `seatLegAllocations` for Seat 29 or 30.

---

### UC-15: Verify Ticket by PNR (Read-Only) & View Trip Passenger Manifest
- **Actors:** Operator, Admin
- **Preconditions:** User is authenticated as `operator` (non-banned) or `admin`.
- **Postconditions:** Read-only ticket verification status or paginated trip manifest returned; zero state mutations occur (`AMB-09`).
- **Normal Flow:**
  1. **PNR Verification:** Operator/Admin enters a PNR on `/operator/verify` → Client calls `GET /api/operator/tickets/:pnr`. Server returns `{ valid: true, ticket }` for `CONFIRMED` bookings (both `ONLINE` and `COUNTER`), displaying customer name, trip, segment, seats, channel, and payment status. No boarding/check-in toggle exists (`AMB-09`).
  2. **Trip Manifest:** Operator/Admin selects a trip (`GET /api/admin/trips` read-only list) and opens `/operator/manifest/:tripId` → Client calls `GET /api/operator/trips/:tripId/manifest` (optional `segmentKey` filter & pagination). Server returns trip summary, occupancy summary (`seatCapacity`, `confirmedBookingsCount`, `distinctSeatsOccupied`), and all `CONFIRMED` bookings showing segment spans (making non-overlapping seat reuse obvious).
- **Failure / Exception Scenarios:**
  - *F1 (Unknown / Invalid PNR):* PNR does not exist → `404 NOT_FOUND`; UI clearly displays "Invalid / Unconfirmed Ticket".
  - *F2 (`INACTIVE` Booked Trip Manifest):* Trip was later set to `INACTIVE` (`UD-06`) → manifest and PNR verification still succeed so staff can serve existing passengers.
- **Acceptance Criteria:**
  - **AC-UC15-01:** *Given* a valid `CONFIRMED` PNR from either `ONLINE` or `COUNTER` channel, *When* an Operator calls `GET /api/operator/tickets/:pnr`, *Then* response is `200` with `valid: true` and full read-only ticket details (no check-in/mutate endpoint exists).
  - **AC-UC15-02:** *Given* Seat 12 is confirmed for Passenger A on `1-2` and Passenger B on `3-4` on Trip T, *When* Operator fetches `GET /api/operator/trips/:tripId/manifest`, *Then* both bookings appear with their distinct `segmentKey` spans (`1-2` and `3-4`) and `distinctSeatsOccupied` accurately counts Seat 12 once.

---

### UC-16: Manage Operator Accounts (Create & Enable/Disable)
- **Actors:** Admin
- **Preconditions:** Admin is authenticated (`role: "admin"`).
- **Postconditions:** Operator account is created via Better Auth `admin` plugin (`role: "operator"`), or disabled (`banned: true`, active sessions immediately revoked) / re-enabled (`banned: false`).
- **Normal Flow:**
  1. Admin opens `/admin/operators`; Client fetches paginated `GET /api/admin/operators`.
  2. Admin creates an Operator (`POST /api/admin/operators` with `name`, unique `email`, `password`). Server delegates to Better Auth `auth.api.createUser({ role: "operator" })`.
  3. Admin disables or re-enables an Operator (`PATCH /api/admin/operators/:operatorId/status` with `{ active: false|true, reason? }`). Server delegates to Better Auth `banUser` / `unbanUser`.
- **Failure / Exception Scenarios:**
  - *F1 (Duplicate Email):* Email already exists → `409 DUPLICATE_RESOURCE`.
  - *F2 (Non-Operator Target):* Attempting to ban/unban a `passenger` or `admin` through `/api/admin/operators/:id/status` → `422 DOMAIN_RULE_VIOLATION`.
- **Acceptance Criteria:**
  - **AC-UC16-01:** *Given* an Admin creates an Operator via `POST /api/admin/operators`, *When* that Operator logs in, *Then* they can access `/api/operator/*` but receive `403 FORBIDDEN` on `/api/admin/*`.
  - **AC-UC16-02:** *Given* an active logged-in Operator is disabled via `PATCH /api/admin/operators/:id/status` (`active: false`), *When* that Operator immediately makes another API call or tries logging in again, *Then* the server rejects the request with `403 ACCOUNT_BANNED`.

---

### UC-17: Reconcile Paid Seat-Conflict Bookings Requiring Manual Refund
- **Actors:** Admin
- **Preconditions:** Admin is authenticated; ≥ 0 bookings exist with `payment.manualRefundRequired: true` (`ARCH-A6`).
- **Postconditions:** Admin inspects full gateway references (`tranId`, `valId`, `bankTranId`, `validatedAmountBdt`, `paidAt`) and optionally records offline refund reconciliation remarks without altering booking status or triggering automated gateway refund APIs.
- **Normal Flow:**
  1. Admin opens `/admin/reconciliation`; Client calls `GET /api/admin/reconciliation/manual-refunds` (backed by sparse partial index `{ "payment.manualRefundRequired": 1, createdAt: -1 }`, filterable by `tranId` or `valId`).
  2. Admin inspects conflict details (`customer`, `journey`, `seatNumbers`, `pricing.totalFareBdt`, `payment.tranId`, `payment.valId`, `payment.failureReason`).
  3. After executing any offline/manual refund outside the application, Admin records notes via `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes` (`{ manualRefundNotes }`).
- **Failure / Exception Scenarios:**
  - *F1 (Non-Flagged Booking):* Calling `PATCH .../notes` on a booking where `payment.manualRefundRequired !== true` → `422 DOMAIN_RULE_VIOLATION`.
  - *F2 (Invalid Notes):* Empty or `> 500` char note → `400 VALIDATION_ERROR`.
- **Acceptance Criteria:**
  - **AC-UC17-01:** *Given* a losing concurrent paid booking was marked `FAILED` with `manualRefundRequired = true`, *When* an Admin calls `GET /api/admin/reconciliation/manual-refunds`, *Then* the record appears with intact `payment.tranId`, `payment.valId`, `payment.validatedAmountBdt`, and `payment.paidAt`.
  - **AC-UC17-02:** *Given* an Admin submits `manualRefundNotes` via `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes`, *When* saved, *Then* only `payment.manualRefundNotes` updates; `status` remains `"FAILED"`, `tranId`/`valId` remain immutable (`DIR-04`), and zero external refund API calls occur.

---

### UC-18: View Admin Overview Dashboard, All Bookings & System Health
- **Actors:** Admin (Dashboard & Bookings); Public / Ops Monitor (Health Check)
- **Preconditions:** Admin authenticated for `/api/admin/*`; MongoDB Atlas configured for `/api/health`.
- **Postconditions:** Accurate confirmed-only operational metrics, filterable system booking audit list, and live DB connectivity status.
- **Normal Flow:**
  1. Admin opens `/admin`; Client fetches `GET /api/admin/dashboard` (optional `fromDate`/`toDate`). Server aggregates `totalScheduledTrips`, `totalConfirmedBookings`, `totalSeatsSold`, `totalConfirmedRevenueBdt` (strictly `CONFIRMED` bookings per `FR-ADM-07`), `manualRefundRequiredCount`, and `activeOperatorsCount`.
  2. Admin browses system-wide bookings via `GET /api/admin/bookings` with filters (`status`, `channel`, `tripId`, `pnr`, `tranId`, `manualRefundRequired`).
  3. Deployment monitor calls `GET /api/health`; Server runs MongoDB `ping` (3s timeout) and returns `200` `{ status: "ok", database: "connected" }`.
- **Failure / Exception Scenarios:**
  - *F1 (Database Unreachable):* MongoDB `ping` fails or times out → `GET /api/health` returns `503 Service Unavailable` without leaking `MONGODB_URI`.
- **Acceptance Criteria:**
  - **AC-UC18-01:** *Given* the database contains `CONFIRMED`, `PENDING`, and `FAILED` (including `manualRefundRequired: true`) bookings, *When* Admin calls `GET /api/admin/dashboard`, *Then* `totalConfirmedBookings`, `totalSeatsSold`, and `totalConfirmedRevenueBdt` include **only** `CONFIRMED` bookings while `manualRefundRequiredCount` accurately counts flagged conflict bookings.
  - **AC-UC18-02:** *Given* MongoDB Atlas is connected, *When* `GET /api/health` is requested, *Then* it responds `200` with `database: "connected"`; *When* DB connectivity fails, it responds `503` without exposing secrets.
