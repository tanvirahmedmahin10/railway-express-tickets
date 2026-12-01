# 02 — Software Requirements Specification (SRS)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Approved Baseline (Stage 2 — All Ambiguities `AMB-01`–`AMB-09` Resolved)  
**Traceability Baseline:** [01-project-discovery.md](./01-project-discovery.md) (Approved Decisions: `1A, 2B, 3A, 4B, 5A, 6A`)

---

## 1. Conventions & Requirement ID Scheme

- **Functional Requirements:** `FR-<MODULE>-<NN>` (`AUTH`, `ADM`, `SRC`, `BKG`, `PAY`, `TKT`, `OPR`)
- **Non-Functional Requirements:** `NFR-<CATEGORY>-<NN>` (`CONC`, `SEC`, `PERF`, `REL`, `USAB`, `DEPL`, `MAINT`)
- **Constraints:** `CON-<NN>`
- **End-to-End Acceptance Scenarios:** `AC-E2E-<NN>`
- **Resolved Ambiguities:** `AMB-<NN>` (Section 8)

### MoSCoW Priority Legend
- **Must:** Mandatory for MVP release; system is incomplete without it.
- **Should:** High-value for usability/operations; included in MVP if schedule permits without adding complexity.
- **Could:** Nice-to-have enhancement; optional and deferrable without affecting core workflows.
- **Deferred (Out of Scope for MVP):** Explicitly postponed to future phases.

---

## 2. User Roles & Permissions Matrix

The system defines **three authenticated roles** (`Passenger`, `Operator`, `Admin`), plus unauthenticated visitors (`Guest`).

| Capability | Guest | Passenger | Operator | Admin | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Register a Passenger account | Yes | — | — | — | Self-registration creates `Passenger` only (`A4`); fields: Name, Email, Password (`AMB-06-A`). |
| Log in / Log out | Yes (Login) | Yes | Yes | Yes | Role determines default dashboard/navigation. |
| Search trips & view segment availability | Yes | Yes | Yes | Yes | Guests may browse before logging in (`AMB-04-A`). |
| View interactive `1–100` seat map | Yes | Yes | Yes | Yes | Selecting & proceeding to checkout requires Passenger login (`AMB-04-A`). |
| Book online tickets (SSLCommerz Sandbox) | No | Yes | No* | No* | *Operators use counter booking (`FR-OPR-03`). |
| View own booking history & e-tickets | No | Yes | No | No | Scoped strictly to logged-in user's bookings. |
| Verify any ticket by PNR (read-only) | No | No | Yes | Yes | Read-only lookup (`AMB-09` deferred boarding check-in). |
| View trip passenger list / occupancy | No | No | Yes | Yes | Shows confirmed seats & segments per trip. |
| Create counter-assisted bookings (`COUNTER_CASH`) | No | No | Yes | No* | Instant confirmed offline/cash booking (`AMB-07-A`). |
| Manage stations, trains, routes, trips, leg fares | No | No | No | Yes | Approved split `1A`; cumulative leg fares (`AMB-01-A`). |
| Create & manage Operator accounts | No | No | No | Yes | Approved split `1A` & `A4`. |
| View system-wide bookings & summary dashboard | No | No | No | Yes | Approved split `1A`. |

---

## 3. Functional Requirements

### 3.1 Authentication & Account Management (`FR-AUTH`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-AUTH-01** | Must | **Passenger Self-Registration:** Unauthenticated users can register a new `Passenger` account with **name, unique email, and password** (`AMB-06-A`). | - Submitting valid details creates an account with role `Passenger` and hashes the password.<br>- Duplicate email returns a clear validation error.<br>- Client payloads cannot self-assign `Operator` or `Admin` roles. |
| **FR-AUTH-02** | Must | **User Login & Logout:** Users of all three roles can log in with email and password and log out to invalidate their session. | - Valid credentials issue an authenticated session and route the user to their role-appropriate workspace.<br>- Invalid credentials return a generic error without leaking whether the email exists.<br>- Logging out clears session credentials and blocks subsequent access to protected routes. |
| **FR-AUTH-03** | Must | **Server-Side RBAC Enforcement:** Every protected page and API endpoint must verify authentication and role permissions on the server. | - Unauthenticated requests to protected APIs return `401 Unauthorized`.<br>- Authenticated requests lacking the required role (e.g., Passenger calling Admin/Operator APIs) return `403 Forbidden`. |
| **FR-AUTH-04** | Must | **Operator Account Management (Admin):** Admins can create new `Operator` accounts and enable/disable existing Operator accounts. | - Admin can create an Operator with name, unique email, and initial password.<br>- Disabled Operator accounts cannot log in or call Operator APIs.<br>- An initial Admin account is provisioned via seed/setup script (`A4`). |
| **FR-AUTH-05** | Should | **Profile View & Update:** Authenticated users can view their profile details and update their display name. | - Updated name persists in the database and reflects on future bookings without altering historical confirmed tickets. |

---

### 3.2 Admin Master Data & Trip Scheduling (`FR-ADM`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-ADM-01** | Must | **Station Management:** Admins can create, list, edit, and deactivate/delete railway stations (name, unique short code, e.g., `DHK`, `CGP`). | - Duplicate station codes are rejected.<br>- A station currently referenced by active routes/trips cannot be hard-deleted. |
| **FR-ADM-02** | Must | **Train Management:** Admins can create, list, and edit trains with train name, unique train code/number, and seat capacity (`1` to `100`, single flat class). | - Seat capacity `< 1` or `> 100` is rejected with a validation error (`CON-03`).<br>- No seat class fields are created or required. |
| **FR-ADM-03** | Must | **Multi-Stop Route Management:** Admins can define ordered multi-stop routes consisting of at least 2 distinct stations (`stopOrder: 1, 2, ..., N`). | - Routes with fewer than 2 stops or duplicate stations on the same route are rejected.<br>- Stop ordering is strictly sequential and preserved when queried. |
| **FR-ADM-04** | Must | **Trip Schedule Management:** Admins can schedule train trips by assigning a train, a multi-stop route, travel date, per-stop arrival/departure times, and trip status (`SCHEDULED` / `INACTIVE`). | - Stop departure/arrival timestamps must be monotonically increasing along the route.<br>- Each trip initializes an independent inventory of up to the train's configured seat capacity (≤ 100) (`A1`). |
| **FR-ADM-05** | Must | **Cumulative Per-Leg Fare Configuration (`AMB-01-A`):** Admins configure a positive BDT fare for each consecutive leg between adjacent stops on a route (e.g., `Stop 1→2`, `Stop 2→3`, `Stop 3→4`). | - Fare for any valid segment `(originOrder, destinationOrder)` where `originOrder < destinationOrder` is calculated on the server as the sum of consecutive leg fares from `originOrder` to `destinationOrder`.<br>- Zero or negative leg fares are rejected. |
| **FR-ADM-06** | Must | **Inventory Protection on Edits:** The system must prevent Admins from deleting a trip or lowering a train's seat capacity below already-booked seat numbers on active trips. | - Attempting to delete a trip with confirmed bookings returns an error.<br>- Attempting to reduce capacity below the highest booked seat number on an active trip is blocked. |
| **FR-ADM-07** | Should | **Admin Overview Dashboard:** Admins can view a summary of total scheduled trips, confirmed bookings, total seats sold, and total confirmed fare volume (BDT). | - Metrics accurately reflect only `CONFIRMED` bookings (excluding `PENDING` or `FAILED` attempts). |

---

### 3.3 Trip Search & Segment Availability (`FR-SRC`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-SRC-01** | Must | **Multi-Stop Trip Search:** Guests and authenticated users (`AMB-04-A`) can search scheduled trips by `originStation`, `destinationStation`, and `travelDate`. | - Rejects searches where `originStation == destinationStation`.<br>- Returns only `SCHEDULED` trips on `travelDate` whose route contains both stations with `originStopOrder < destinationStopOrder`. |
| **FR-SRC-02** | Must | **Segment-Level Availability Calculation:** For each matching trip, the system computes available seats specifically for `[originStopOrder, destinationStopOrder)` based on `CONFIRMED` bookings. | - Seat `S` is **occupied** for `(reqStart, reqEnd)` if any `CONFIRMED` booking for seat `S` on the same trip satisfies `existingStart < reqEnd AND reqStart < existingEnd`.<br>- A seat booked for Stop 1 → Stop 2 is reported as **available** for Stop 2 → Stop 4.<br>- A seat booked for Stop 1 → Stop 3 is reported as **unavailable** for Stop 2 → Stop 4.<br>- *(Note: Pre-payment temporary seat holds are deferred per `AMB-02`.)* |
| **FR-SRC-03** | Must | **Trip Result Summary:** Each search result displays train name/number, boarding station & departure time, alighting station & arrival time, server-calculated cumulative segment fare (BDT), and live available seat count out of trip capacity. | - Trips with `0` available seats for the requested segment are clearly labeled as Sold Out and cannot be booked. |
| **FR-SRC-04** | Could | **Search Sorting & Filtering:** Users can sort search results by departure time or fare and hide sold-out trips. | - Sorting/filtering updates displayed results without altering underlying availability accuracy. |

---

### 3.4 Interactive Seat Selection & Booking (`FR-BKG`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-BKG-01** | Must | **Interactive Seat Grid (`1–100`):** On a selected trip and segment, Guests and authenticated users (`AMB-04-A`) can view all seats from `1` to `trip.seatCapacity` (≤ 100) with clear visual states: `Available`, `Booked`, and `Selected`. | - Every seat number in `1..seatCapacity` is rendered.<br>- Seats confirmed on any overlapping segment appear disabled and cannot be selected.<br>- Clicking "Proceed to Checkout" as a Guest prompts/redirects to Login/Register. |
| **FR-BKG-02** | Must | **Unlimited Per-Person Selection:** A Passenger can select any number of currently available seats (from `1` up to all remaining available seats) in a single booking or across multiple bookings (`CON-05`). | - No artificial per-user cap blocks selection.<br>- Total fare updates dynamically as `selectedSeats.length × segmentFare`. |
| **FR-BKG-03** | Must | **Profile-Linked Booking:** Online bookings attach directly to the logged-in Passenger's account (`name`, `email`) without prompting for individual names per seat (`6A`). | - Booking summary displays the logged-in Passenger's name/email and selected seat numbers.<br>- No per-seat passenger identity form is required. |
| **FR-BKG-04** | Must | **Pre-Checkout Availability Check & Atomic Confirmation Guard:** Before redirecting to SSLCommerz Sandbox, the server verifies requested seats are not already `CONFIRMED` on an overlapping segment and creates a `PENDING` booking. At payment confirmation, seat claims are re-verified and written atomically inside a DB transaction. | - If any selected seat is already `CONFIRMED` on an overlapping segment at checkout start, the request fails with `409 Conflict` and prompts seat-map refresh.<br>- At payment confirmation, if another transaction confirmed an overlapping seat first, the system **blocks double-booking**, marks the booking `FAILED` (with a conflict reason logged), and does not issue a valid PNR.<br>- *(Pre-payment temporary seat holds are deferred per `AMB-02`.)* |
| **FR-BKG-05** | Must | **Final-Sale Enforcement (No Cancel / No Refund):** The system must not expose cancellation or refund actions and must clearly notify the Passenger prior to payment that bookings are final (`CON-04`). | - Checkout summary explicitly states "No cancellations and no refunds."<br>- Confirmed bookings have no cancel/refund UI button or API endpoint. |

*(Note: Departure cutoff time enforcement `FR-BKG-06` is explicitly deferred to Future Scope per `AMB-05`.)*

---

### 3.5 Sandbox Payment Integration — SSLCommerz Sandbox (`FR-PAY`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-PAY-01** | Must | **SSLCommerz Sandbox Checkout Initiation (`AMB-03-B`):** After creating a `PENDING` online booking, the server initiates an **SSLCommerz Sandbox** payment session in BDT for the server-calculated total fare (`seatCount × segmentFare`) using a unique transaction ID (`tran_id`). | - Payable amount is always computed on the server (never trusted from client input).<br>- User is redirected to the SSLCommerz Sandbox GatewayPageURL. |
| **FR-PAY-02** | Must | **Server-Side Payment Validation & Confirmation:** Upon SSLCommerz IPN / success callback, the server validates the transaction directly with the **SSLCommerz Order Validation API** (`val_id`, `tran_id`, amount, currency `BDT`) before atomically claiming the seats and marking the booking `CONFIRMED`. | - Navigating directly to the success route without verified SSLCommerz Validation API confirmation does **not** confirm the booking.<br>- Confirmed booking records `tran_id`, `val_id`, paid amount (`BDT`), `PAYMENT_METHOD = SSLCOMMERZ_SANDBOX`, and confirmation timestamp. |
| **FR-PAY-03** | Must | **Payment Failure / Cancel-at-Gateway Handling:** When SSLCommerz returns a fail or cancel callback, the booking transitions from `PENDING` to `FAILED`. | - Failed or aborted gateway attempts remain `FAILED` and never occupy seats or receive a valid PNR. |
| **FR-PAY-04** | Must | **Callback / IPN Idempotency:** Because SSLCommerz may trigger both the redirect success handler and IPN asynchronously, duplicate confirmation notifications for the same `tran_id` must be handled idempotently. | - Re-processing an already `CONFIRMED` booking returns the existing confirmed state with the original PNR and does **not** send duplicate confirmation emails. |

---

### 3.6 E-Ticket & Confirmation Email (`FR-TKT`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-TKT-01** | Must | **Unique PNR / Ticket Code Generation:** Every `CONFIRMED` booking receives a unique, non-guessable, human-readable ticket code (PNR). | - PNR is unique across all bookings (enforced at DB level) and displayed prominently on confirmation screen and e-ticket. |
| **FR-TKT-02** | Must | **Passenger Booking History & E-Ticket View:** Passengers can view a list of their bookings and open a full e-ticket showing PNR, passenger name/email, train name/number, origin & destination stations, departure/arrival date & time, seat numbers, total paid fare (BDT), payment method, status, and educational project disclaimer. | - A Passenger can only view their own bookings; requesting another user's booking ID/PNR returns `403`/`404`. |
| **FR-TKT-03** | Must | **Booking Confirmation Email:** Upon booking confirmation, the system automatically sends a confirmation e-ticket email to the passenger's email address (and to a walk-in counter customer's email if provided per `AMB-07-A`). | - Email includes PNR, train details, origin → destination, travel date/time, seat numbers, total fare (BDT), non-refundable notice, and educational disclaimer.<br>- No auth lifecycle emails (signup verification / password reset) are sent (`5A`). |
| **FR-TKT-04** | Should | **Print-Friendly E-Ticket & Email Status Logging:** The e-ticket view supports clean browser printing, and the system logs whether the confirmation email succeeded or failed (`SENT` / `FAILED` / `SKIPPED`). | - An email provider outage does not roll back a `CONFIRMED` booking.<br>- Email status is recorded on the booking; no UI resend button is included in MVP (`AMB-08`). |

---

### 3.7 Operator Operations (`FR-OPR`)

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **FR-OPR-01** | Must | **Read-Only Ticket Lookup & Verification (`AMB-09`):** Operators can search by PNR/ticket code to verify ticket validity and inspect customer name, trip details, boarding/alighting segment, seat numbers, booking channel (`ONLINE` / `COUNTER`), and status. | - Valid `CONFIRMED` PNR displays full ticket details with a clear "Valid / Confirmed" indicator.<br>- Unknown, `PENDING`, or `FAILED` codes are clearly indicated as invalid/unconfirmed.<br>- Verification is strictly read-only in MVP (no boarding/check-in state toggle). |
| **FR-OPR-02** | Must | **Trip Passenger List / Seat Manifest:** Operators can select a scheduled trip and view all `CONFIRMED` bookings, booked seat numbers, segment spans (origin → destination), customer names, and occupancy summary. | - Manifest lists every confirmed booking on that trip accurately.<br>- Segment spans make it clear when the same seat is legitimately occupied by different passengers on non-overlapping legs. |
| **FR-OPR-03** | Must | **Counter-Assisted Booking (`AMB-07-A`):** Operators can search a trip, pick available seats on the interactive `1–100` seat grid for a segment, enter walk-in **customer name** and **optional email**, and confirm an immediate offline/cash booking (`PAYMENT_METHOD = COUNTER_CASH`). | - Uses the exact same atomic segment-overlap conflict checks as online bookings (returns `409 Conflict` if any selected seat is already confirmed on an overlapping segment).<br>- Immediately transitions to `CONFIRMED`, generates a unique PNR, and records the issuing `operatorId`.<br>- Sends confirmation e-ticket email if an email address was provided; sets email status to `SKIPPED` if omitted. |

*(Note: Ticket boarding/check-in flag `FR-OPR-04` is explicitly deferred to Future Scope per `AMB-09`.)*

---

## 4. Non-Functional Requirements

| ID | Category | Priority | Requirement | Measurable Acceptance Criteria |
| :--- | :--- | :---: | :--- | :--- |
| **NFR-CONC-01** | Concurrency & Integrity | Must | **Zero Double-Booking on Confirmed Seats:** Concurrent confirmation transactions targeting the same trip, seat, and overlapping route segment must never both succeed. | - Simulated concurrent booking confirmations (e.g., 10 simultaneous requests for the same seat and overlapping segment) result in **at most 1** `CONFIRMED` seat assignment; all others fail cleanly with conflict handling. |
| **NFR-SEC-01** | Security | Must | **Authentication & Password Hygiene:** Passwords must be salted and hashed with a strong algorithm (e.g., bcrypt/Argon2); sessions/tokens must use `HttpOnly`, `Secure` (in prod), and `SameSite` cookies. | - Plaintext passwords never appear in DB or logs.<br>- Session cookies are inaccessible via `document.cookie`. |
| **NFR-SEC-02** | Security | Must | **Validation & Tamper Resistance:** All request inputs must be schema-validated server-side; DB queries must be parameterized; SSLCommerz callbacks must be verified via the SSLCommerz Validation API; fare calculations must occur exclusively server-side. | - Manipulating fare, status, or role fields in client payloads has zero effect on persisted records or charged amounts.<br>- Unverified or forged payment callbacks are rejected. |
| **NFR-SEC-03** | Security | Must | **Secrets Management:** Database URLs, auth secrets, SSLCommerz Sandbox store ID/password, and email API keys must be supplied exclusively through environment variables. | - No secrets exist in Git history or client-side bundles; `.env.example` documents required keys without real values. |
| **NFR-REL-01** | Reliability | Must | **Transactional Persistence & Email Isolation:** Booking confirmation and seat claiming must execute atomically; transient email provider failures must not corrupt or roll back a confirmed booking. | - Simulating an email API error during confirmation still persists the `CONFIRMED` booking and logs `emailStatus = FAILED`. |
| **NFR-PERF-01** | Performance | Should | **Snappy Interactive UX:** Core read operations (trip search, `1–100` seat grid load) should remain fast under typical educational loads. | - Trip search and seat availability APIs respond in `< 1.5s` p95 on Vercel with seeded multi-trip datasets. |
| **NFR-USAB-01** | Usability | Must | **Responsive Web UI & Clear Seat Grid:** Application must be usable on desktop and mobile browsers, with legible `1–100` seat status legend (not color-only) and visible non-official educational disclaimer in header/footer. | - Core passenger flows (search → seat selection → checkout → view e-ticket) work cleanly at `375px` mobile and `1280px` desktop widths. |
| **NFR-DEPL-01** | Deployment | Must | **Simple Vercel Deployment:** Architecture must run cleanly on Vercel's serverless platform without local filesystem storage or long-running background daemons. | - Fresh push deploys cleanly to Vercel using documented env vars and a managed cloud database. |
| **NFR-MAINT-01** | Maintainability | Should | **Clean Modularity & Seed Data:** Domain rules (segment overlap math, cumulative leg fare calculation, booking confirmation) must be isolated in testable modules, accompanied by a repeatable seed script with Bangladesh Railway–inspired sample data. | - Unit tests cover segment overlap edge cases and cumulative leg fare calculation; running the seed script populates stations, trains, routes, trips, and default Admin/Operator accounts cleanly. |

---

## 5. System Constraints

| ID | Source | Constraint Description |
| :--- | :---: | :--- |
| **CON-01** | `C1` | Independent educational project; must prominently display a non-official disclaimer and avoid trademarked official Bangladesh Railway logos/authority claims. |
| **CON-02** | `C2` | Overall simplicity: avoid unnecessary microservices, message brokers, or over-engineered patterns. |
| **CON-03** | `C3` | Maximum **100 seats** per train trip; **single flat seat class** (no classes or coach tiers). |
| **CON-04** | `C4` | **No cancellations** and **no refunds**; confirmed tickets are permanently final. |
| **CON-05** | `C5` | **No per-person ticket limit**; bounded only by available seat inventory. |
| **CON-06** | `C6` | Exactly **three authenticated roles**: `Passenger`, `Operator`, and `Admin` (plus public `Guest` browsing per `AMB-04-A`). |
| **CON-07** | `C7` / `5A` | Email integration is scoped strictly to **booking confirmation e-ticket emails** (no auth emails, no resend UI button in MVP). |
| **CON-08** | `C8` | Must deploy cleanly and simply on **Vercel** (managed cloud DB + serverless-compatible app). |
| **CON-09** | `4B` / `AMB-03-B` | Payments run exclusively through **SSLCommerz Sandbox** in test mode; no real money is collected. |
| **CON-10** | `6A` | Online bookings link to the Passenger profile (`name`, `email`); no per-seat individual passenger identity records. |

---

## 6. MVP Priorities Summary (MoSCoW)

| Priority | Functional Requirements | Non-Functional Requirements |
| :--- | :--- | :--- |
| **Must Have (MVP Core)** | `FR-AUTH-01`..`04`, `FR-ADM-01`..`06`, `FR-SRC-01`..`03`, `FR-BKG-01`..`05`, `FR-PAY-01`..`04`, `FR-TKT-01`..`03`, `FR-OPR-01`..`03` | `NFR-CONC-01`, `NFR-SEC-01`..`03`, `NFR-REL-01`, `NFR-USAB-01`, `NFR-DEPL-01` |
| **Should Have (MVP Polish)** | `FR-AUTH-05`, `FR-ADM-07`, `FR-TKT-04` | `NFR-PERF-01`, `NFR-MAINT-01` |
| **Could Have (Optional)** | `FR-SRC-04` | — |
| **Deferred / Out of Scope** | Pre-payment temporary seat holds & timeout locks (`AMB-02`), departure-time booking cutoff (`AMB-05`), email resend button (`AMB-08`), ticket boarding/check-in toggle (`AMB-09`), plus all Discovery out-of-scope items (cancellations/refunds, seat classes, per-person caps, per-seat passenger details, auth emails, SMS, waitlists, live GPS tracking, official BR APIs). | — |

---

## 7. Key End-to-End Acceptance Criteria (`AC-E2E`)

- **AC-E2E-01 (Multi-Stop Segment Reuse & Cumulative Fare):**
  - *Given* a scheduled trip on `Dhaka (1) → Bhairab (2) → Cumilla (3) → Chattogram (4)` with leg fares `200`, `150`, `250` BDT,
  - *When* Passenger A books **Seat 12** for `Dhaka → Bhairab` (`200` BDT) and completes SSLCommerz Sandbox payment,
  - *Then* Seat 12 appears **Booked** for `Dhaka → Cumilla` (`350` BDT) and `Dhaka → Chattogram` (`600` BDT), **and** appears **Available** for `Bhairab → Cumilla` (`150` BDT) and `Bhairab → Chattogram` (`400` BDT).
- **AC-E2E-02 (Concurrent Confirmation Race Prevention):**
  - *Given* Seat 5 is available on `Dhaka → Chattogram`,
  - *When* two confirmation transactions simultaneously try to claim Seat 5 on overlapping segments (`Dhaka → Cumilla` and `Bhairab → Chattogram`),
  - *Then* strictly one transaction succeeds as `CONFIRMED` with a valid PNR, and the other fails cleanly without creating a double-booked seat.
- **AC-E2E-03 (SSLCommerz Sandbox Confirmation & Email):**
  - *Given* a Passenger selects Seats `1, 2, 3` (no per-person limit) and completes payment on SSLCommerz Sandbox,
  - *When* the server validates the payment via the SSLCommerz Validation API,
  - *Then* the booking becomes `CONFIRMED`, a unique PNR is assigned, the e-ticket appears in Passenger booking history, and exactly one confirmation email is sent with Seats `1, 2, 3`, total fare, and PNR.
- **AC-E2E-04 (Gateway Failure / Cancel Handling):**
  - *Given* a Passenger initiates SSLCommerz Sandbox checkout for Seat 20,
  - *When* payment fails or is cancelled on the sandbox gateway,
  - *Then* the booking becomes `FAILED`, no PNR is issued, and Seat 20 remains available.
- **AC-E2E-05 (Operator Counter Booking, Verification & Manifest):**
  - *Given* an Operator creates a `COUNTER_CASH` booking for Seat 30 with walk-in customer name and optional email,
  - *When* the Operator verifies the resulting PNR and opens the trip manifest,
  - *Then* the PNR validates as `CONFIRMED`, the seat appears occupied for that segment on the manifest and on the public seat grid, and confirmation email is sent if email was entered.
- **AC-E2E-06 (Guest Browsing, Role Isolation & Final Sale):**
  - *Given* a `Guest` searches trips and inspects the `1–100` seat grid,
  - *When* they click checkout they are required to log in as a `Passenger`; once logged in as `Passenger`, Admin/Operator endpoints return `403 Forbidden`, and no cancel or refund action exists anywhere in the app.

---

## 8. Resolved Decisions & Known MVP Tradeoffs (`AMB-01`–`AMB-09`)

| ID | Topic | Resolution | Notes / Tradeoffs |
| :--- | :--- | :--- | :--- |
| **AMB-01** | Multi-stop fares | **Option A — Cumulative per-leg sum** | Admin configures fare per consecutive leg; segment fare is computed server-side as the sum of traversed legs. |
| **AMB-02** | Temporary seat holds during checkout | **Deferred (Next Iteration)** | **Documented Tradeoff:** Without temporary pre-payment seat holds, two users could theoretically complete SSLCommerz Sandbox payment for an overlapping seat simultaneously. Atomic DB checks at confirmation guarantee **zero double-booking** (`NFR-CONC-01`); the second confirmation is marked `FAILED` with `manualRefundRequired = true` and gateway transaction IDs logged for manual refund handling. Both temporary seat holds (e.g., 10-min hold) and automated refunds are deferred to the next iteration. |
| **AMB-03** | Sandbox payment gateway | **Option B — SSLCommerz Sandbox** | Uses SSLCommerz Sandbox with BDT currency and server-side Order Validation API verification. |
| **AMB-04** | Guest browsing access | **Option A — Guests may browse** | Unauthenticated visitors can search trips and view segment availability / seat map; authentication is required to book. |
| **AMB-05** | Departure booking cutoff | **Deferred (Out of Scope for MVP)** | No time-based departure cutoff check in MVP; trip bookability is controlled via Admin trip status (`SCHEDULED` / `INACTIVE`). |
| **AMB-06** | Passenger registration fields | **Option A — Name, Email, Password** | Minimal registration schema; phone number is not collected. |
| **AMB-07** | Operator counter bookings | **Option A — Instant `COUNTER_CASH`** | Immediately `CONFIRMED` offline/cash booking with walk-in customer Name + optional Email (email sent if provided). |
| **AMB-08** | Confirmation email resend button | **Deferred (Out of Scope for MVP)** | Email send result (`SENT`/`FAILED`/`SKIPPED`) is logged only; passenger always has full in-app e-ticket access. |
| **AMB-09** | Operator boarding / check-in flag | **Deferred (Out of Scope for MVP)** | Operator ticket verification is strictly read-only by PNR in MVP. |
