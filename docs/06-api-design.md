# 06 — REST API Design (Express + TypeScript Backend)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed API Specification (Stage 6 — Ready for Approval)  
**Machine-Readable Contract:** [openapi.yaml](./openapi.yaml) (OpenAPI 3.1.0)  
**Inputs:** [02-requirements.md](./02-requirements.md), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md), [05-database-design.md](./05-database-design.md)  
**Scope Boundary:** API contract & behavioral specification only—no Express endpoint implementation code is generated in this stage.

---

## 1. Global API Conventions

### 1.1 Base URLs & `/api/*` Frontend Rewrite Compatibility
- **Browser / Next.js Client Calls:** All frontend browser requests target **same-origin `/api/*`** on the Next.js Client host (`CLIENT_URL`).
  - `client/next.config.ts` rewrites `/api/:path*` → `${SERVER_API_URL}/api/:path*` in **both local development** (`http://localhost:3000/api/*` → `http://localhost:4000/api/*`) and **Vercel production** (`https://<client>.vercel.app/api/*` → `https://<server>.vercel.app/api/*`).
  - Because browser requests stay same-origin, Better Auth issues standard **`HttpOnly; Secure; SameSite=Lax; Path=/`** session cookies without cross-site cookie blocking on `*.vercel.app` or CORS preflight overhead.
  - **Next.js Server Components Rule:** If a Next.js Server Component calls `SERVER_API_URL` directly (server-to-server), it must explicitly forward the incoming request's `Cookie` header.
- **External SSLCommerz Sandbox Callbacks:** SSLCommerz `success_url`, `fail_url`, `cancel_url`, and `ipn_url` point **directly to `SERVER_URL/api/payments/sslcommerz/*`** (never through the client rewrite), because SSLCommerz sends cross-site `POST` form requests (`application/x-www-form-urlencoded`) without browser session cookies. Redirect callbacks respond with **`303 See Other`** back to `CLIENT_URL` so the browser loads the final ticket/result page via a same-origin `GET` (where the `SameSite=Lax` auth cookie IS sent).

### 1.2 Standard Response & Error Envelopes
- **Single-Resource Success:** `{ "data": { ... } }`
- **Paginated List Success:**
  ```json
  {
    "data": [ ... ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 42,
      "totalPages": 3,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
  ```
- **Error Envelope (All 4xx / 5xx responses):**
  ```json
  {
    "error": {
      "code": "SEAT_CONFLICT",
      "message": "One or more selected seats are already booked for an overlapping segment.",
      "details": {
        "conflictingSeats": [12]
      }
    }
  }
  ```

### 1.3 Standard Error Codes
| HTTP Status | Canonical `error.code` | When Returned |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Zod schema validation failure (invalid IDs, non-integer BDT, `origin == dest`, capacity `> 100`, etc.). |
| `401` | `UNAUTHENTICATED` | Missing, expired, or invalid Better Auth session cookie. |
| `403` | `FORBIDDEN` / `ACCOUNT_BANNED` | Authenticated user lacks required role (`passenger`, `operator`, `admin`) or Operator account is `banned: true`. |
| `404` | `NOT_FOUND` | Resource ID / PNR / `tranId` does not exist (or Passenger attempts to inspect another Passenger's ticket). |
| `409` | `SEAT_CONFLICT` / `DUPLICATE_RESOURCE` / `REFERENTIAL_CONFLICT` | Overlapping confirmed seat-leg (`E11000`), duplicate unique code (`station.code`, `train.code`, `tripCode`), or attempting to delete a referenced Station/booked Trip. |
| `422` | `DOMAIN_RULE_VIOLATION` | Structurally valid JSON violating business rules (e.g., trip is `INACTIVE`, train is `INACTIVE` on new trip creation, `originStopOrder >= destinationStopOrder`, lowering capacity below highest confirmed seat). |
| `502` | `PAYMENT_GATEWAY_ERROR` | SSLCommerz Sandbox Session Init or Order Validation API unreachable / timeout (> 7s). |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected server error (sanitized; never leaks stack traces or secrets). |

### 1.4 Standard Pagination & Filtering Convention
All paginated list endpoints (`GET /api/admin/*`, `GET /api/passenger/bookings`, `GET /api/operator/trips/:tripId/manifest`) accept:
- `page`: Integer `>= 1` (default `1`)
- `limit`: Integer `1..100` (default `20`)
- `sortOrder`: `"asc"` \| `"desc"` (default `"desc"` for logs/bookings, `"asc"` for master catalogs)
- Module-specific exact/search filters validated strictly via Zod (unknown query params stripped; regex searches escaped to prevent ReDoS).

---

## 2. Cross-Cutting Technical Specifications

### 2.1 Better Auth Endpoint Handling in Express
- **Mounting Order (Critical Express Rule):** Mount Better Auth's Node handler (`toNodeHandler(auth)`) at **`app.all("/api/auth/*splat", ...)` BEFORE `express.json()`** so Better Auth parses raw request streams without body-parser hangs. Mount `express.json()` and `express.urlencoded({ extended: true })` (needed for SSLCommerz `POST` form bodies) after `/api/auth/*`.
- **Public Signup Role Lock (`FR-AUTH-01`, `A4`):** Better Auth `emailAndPassword` signup enforces `role = "passenger"` via server-side default/hook; any client-supplied `role` field is stripped/rejected.
- **Session & RBAC Middleware:** Custom Express middleware calls `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`, verifies `session.user` exists (`401`), checks `session.user.banned !== true` (`403 ACCOUNT_BANNED`), and verifies `allowedRoles.includes(session.user.role)` (`403 FORBIDDEN`).
- **Admin Plugin Operations (`FR-AUTH-04`):** Admin endpoints (`/api/admin/operators*`) wrap Better Auth's server-side `auth.api.createUser`, `auth.api.banUser`, and `auth.api.unbanUser` so Operator creation and instant session revocation stay inside Better Auth's authoritative auth collections.

### 2.2 Booking Idempotency (Two Layers)
1. **Online Checkout Initiation (`POST /api/bookings/checkout`):**
   - Accepts an optional `Idempotency-Key` HTTP header (UUID / `16–64` char string) per checkout attempt.
   - If the same Passenger submits the same `(passengerUserId, idempotencyKey)` while a matching `PENDING` booking was already created within the same checkout attempt (e.g., accidental double-click), the server returns the existing booking summary / initiates cleanly instead of creating duplicate `PENDING` rows.
2. **Payment Confirmation (`success` redirect + async `ipn` — `FR-PAY-04`):**
   - SSLCommerz often sends both the browser `POST /success` and asynchronous `POST /ipn` milliseconds apart for the exact same `tran_id`.
   - Both handlers invoke one shared `confirmOnlineBooking(tranId, valId)` service:
     - Fast pre-check outside TX: if booking is already `CONFIRMED` or `FAILED`, immediately return existing outcome (zero duplicate emails, zero duplicate PNRs).
     - Inside the MongoDB ACID transaction: re-read booking by `_id`; if `status !== "PENDING"`, abort TX and return the committed state.

### 2.3 Atomic Seat Allocation (`NFR-CONC-01`, `INV-SEAT-01`)
- Both **Online Confirmation** (`confirmOnlineBooking`) and **Operator Counter Booking** (`POST /api/operator/bookings`) run inside a MongoDB Atlas replica-set ACID transaction (`session.withTransaction`):
  1. Compute deterministic `legIndexes = [originStopOrder .. destinationStopOrder - 1]`.
  2. Insert `seatNumbers.length × legIndexes.length` documents into `seatLegAllocations` (`{ tripId, seatNumber, legIndex, bookingId, pnr, segmentKey, originStopOrder, destinationStopOrder }`).
  3. Compound unique index `{ tripId: 1, seatNumber: 1, legIndex: 1 }` atomically blocks any overlapping allocation with MongoDB **`E11000`**.
  4. Update/insert `bookings` as `CONFIRMED` with unique `pnr`.
  5. **On `E11000`:** Transaction rolls back completely—zero partial seat claims (`BR-ALLOC-01`).
     - Counter booking → returns **`409 SEAT_CONFLICT`** with no booking persisted.
     - Online payment confirmation → transitions booking outside TX to `status: "FAILED"` with **`payment.manualRefundRequired = true`** (`ARCH-A6`).

### 2.4 Payment Verification, Webhook Handling & Manual Refund Reconciliation (`ARCH-A6`)
- **Zero Trust on Callback Body (`FR-PAY-02`):** Neither `/success` nor `/ipn` trusts `status=VALID` in the incoming form payload. Both **must** call the **SSLCommerz Order Validation API** (`GET /validator/api/validationserverAPI.php?val_id=...&store_id=...&store_passwd=...&format=json`) with a 7-second timeout and verify:
  1. `status === "VALID" || status === "VALIDATED"`
  2. `tran_id === booking.payment.tranId`
  3. `currency === "BDT"`
  4. `Math.round(Number(amount)) === booking.pricing.totalFareBdt` (strict integer BDT equality)
- **Fail / Cancel Safety:** `/fail` and `/cancel` only transition bookings matching `{ "payment.tranId": tranId, status: "PENDING" }`, preventing late or spoofed fail requests from touching a `CONFIRMED` ticket.
- **Manual Refund Reconciliation (`ARCH-A6`):**
  - No pre-payment seat holds (`AMB-02` deferred) and **no automated gateway refund API** in MVP.
  - When a validated SSLCommerz payment loses a concurrent seat-leg race (`E11000`), the booking is updated to:
    - `status: "FAILED"`
    - `payment.status: "CONFLICT_PAID_NEEDS_REFUND"`
    - `payment.failureReason: "SEAT_ALREADY_BOOKED"`
    - `payment.manualRefundRequired: true`
    - Preserves `payment.tranId`, `payment.valId`, `payment.bankTranId`, `payment.cardType`, `payment.validatedAmountBdt`, and `payment.paidAt`.
  - Admins inspect all flagged records via `GET /api/admin/reconciliation/manual-refunds` (backed by the partial index on `payment.manualRefundRequired: true`) and may record offline reconciliation remarks via `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes`.

---

## 3. Endpoint Specifications by Module

### Module 1: Authentication (Better Auth) & Current User Profile

> Mounted at `/api/auth/*` (Better Auth) and `/api/me` (Profile).

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/auth/sign-up/email` | Guest | JSON `{ name, email, password }` | `200` `{ user, token? }` + `Set-Cookie` (`HttpOnly`) | `name` (2–100 chars), valid `email`, `password` (min 8 chars). Role forced server-side to `"passenger"` (`AMB-06-A`, `A4`). | `200`, `400 VALIDATION_ERROR`, `422` (duplicate email) |
| `POST /api/auth/sign-in/email` | Guest | JSON `{ email, password }` | `200` `{ user, token? }` + `Set-Cookie` (`HttpOnly`) | Valid `email` & non-empty `password`; banned Operators rejected. | `200`, `401` (invalid credentials), `403 ACCOUNT_BANNED` |
| `POST /api/auth/sign-out` | Authenticated | Empty JSON `{}` | `200` `{ success: true }` + clears cookie | Valid active session cookie. | `200`, `401` |
| `GET /api/auth/get-session` | Guest / Any | Cookie only | `200` `{ session, user }` or `null` | Verifies DB session & non-banned state. | `200` |
| `GET /api/me` | Passenger, Operator, Admin | Cookie only | `200` `{ data: { id, name, email, role, createdAt } }` | Active non-banned session. | `200`, `401`, `403 ACCOUNT_BANNED` |
| `PATCH /api/me` | Passenger, Operator, Admin | JSON `{ name }` | `200` `{ data: { id, name, email, role } }` | `name`: trimmed string `2–100` chars. Email/role immutable (`FR-AUTH-05`). | `200`, `400`, `401`, `403` |

---

### Module 2: Stations

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/stations` | **Public (Guest+)** | Query: `search?` | `200` `{ data: Station[] }` (only `status: "ACTIVE"`, sorted by `name` asc) | Optional `search` string (max 50 chars). | `200`, `400` |
| `GET /api/admin/stations` | **Admin** | Query: `page`, `limit`, `status?` (`ACTIVE`\|`INACTIVE`), `search?` | `200` Paginated `Station[]` | Standard pagination + status enum. | `200`, `400`, `401`, `403` |
| `POST /api/admin/stations` | **Admin** | JSON `{ name, code, city? }` | `201` `{ data: Station }` | `name` (2–80), `code` (`^[A-Z0-9]{2,10}$`, auto-uppercased), `city` (max 60). | `201`, `400`, `401`, `403`, `409 DUPLICATE_RESOURCE` |
| `PATCH /api/admin/stations/:stationId` | **Admin** | Params: `stationId` (ObjectId); JSON `{ name?, code?, city?, status? }` | `200` `{ data: Station }` | Valid ObjectId; at least one field; valid enum/regex. | `200`, `400`, `401`, `403`, `404`, `409 DUPLICATE_RESOURCE` |
| `DELETE /api/admin/stations/:stationId` | **Admin** | Params: `stationId` (ObjectId) | `200` `{ data: { deleted: true, id } }` | Blocked if referenced by any `routes.stops.stationId` or `trips.stops.stationId` (`FR-ADM-01`). | `200`, `400`, `401`, `403`, `404`, `409 REFERENTIAL_CONFLICT` |

---

### Module 3: Trains

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/trains` | **Operator, Admin** | Query: `page`, `limit`, `status?` (`ACTIVE`\|`INACTIVE`), `search?` | `200` Paginated `Train[]`. Operators receive only trains with `createdBy.userId === session.user.id`; Admins receive every train. | Standard pagination + status enum. | `200`, `400`, `401`, `403` |
| `GET /api/admin/trains/:trainId` | **Operator (own), Admin (any)** | Params: `trainId` (ObjectId) | `200` `{ data: Train }` | Valid ObjectId. Operators get `404` for a train they did not create (existence is not leaked). | `200`, `400`, `401`, `403`, `404` |
| `POST /api/admin/trains` | **Operator, Admin** | JSON `{ name, code, seatCapacity, status? }` | `201` `{ data: Train }` (server injects `seatLayout: { pattern: "2+2", columnsPerRow: 4, aisleAfterColumn: 2 }`, the `createdBy` snapshot, and timestamps) | `name` (2–80), `code` (`^[A-Z0-9-]{2,20}$`), `seatCapacity` integer **`1..100`** (`CON-03`), optional `status` enum. No seat class or layout fields accepted. | `201`, `400`, `401`, `403`, `409 DUPLICATE_RESOURCE` |
| `PATCH /api/admin/trains/:trainId` | **Operator (own), Admin (any)** | Params: `trainId`; JSON `{ name?, code?, seatCapacity?, status? }` | `200` `{ data: Train }` | `seatCapacity` int `1..100`. Setting `status: "INACTIVE"` is **always allowed** even if booked Trips reference this Train (affects new trips only; existing trips use `trainSnapshot`). Operators get `404` for a train they did not create. | `200`, `400`, `401`, `403`, `404`, `409 DUPLICATE_RESOURCE` |
| `DELETE /api/admin/trains/:trainId` | **Operator (own), Admin (any)** | Params: `trainId` (ObjectId) | `200` `{ data: { id } }` | Valid ObjectId. Operators get `404` for a train they did not create. Existing trips keep their embedded `trainSnapshot`. | `200`, `400`, `401`, `403`, `404` |

> **Ownership rule:** every train stores a `createdBy` snapshot (`userId`, `name`, `email`, `role`) captured from the authenticated session at creation. Operators may add, read, edit, and delete **only** records whose `createdBy.userId` matches their own; Admins are unscoped. The service applies the ownership filter to list, get, patch, and delete, so an operator never sees another operator's train. Unique `code` conflicts return `409 DUPLICATE_RESOURCE` (`E11000`).

---

### Module 4: Routes

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/routes` | **Admin** | Query: `page`, `limit`, `status?`, `search?` | `200` Paginated `Route[]` | Standard pagination + status enum. | `200`, `400`, `401`, `403` |
| `GET /api/admin/routes/:routeId` | **Admin** | Params: `routeId` (ObjectId) | `200` `{ data: Route }` | Valid ObjectId. | `200`, `400`, `401`, `403`, `404` |
| `POST /api/admin/routes` | **Admin** | JSON `{ name, code, stops: [{ stationId, stopOrder }], legFaresBdt: number[] }` | `201` `{ data: Route }` (populated `stops[]` & deterministic `legs[]`) | `stops.length >= 2`; contiguous `stopOrder = 1..N`; zero duplicate `stationId`; all stations exist & `ACTIVE`; `legFaresBdt.length === stops.length - 1`; every leg fare is integer `>= 1` BDT (`AMB-01-A`, `UD-04`). | `201`, `400`, `401`, `403`, `404` (station missing), `409 DUPLICATE_RESOURCE`, `422 DOMAIN_RULE_VIOLATION` |
| `PATCH /api/admin/routes/:routeId` | **Admin** | Params: `routeId`; JSON `{ name?, code?, status?, stops?, legFaresBdt? }` | `200` `{ data: Route }` | Same stop/leg validations when updating stops/fares. Existing scheduled `trips` are unaffected because they hold embedded snapshots (`UD-01`). | `200`, `400`, `401`, `403`, `404`, `409 DUPLICATE_RESOURCE`, `422` |

---

### Module 5: Trips and Schedules

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/trips/search` | **Public (Guest+)** (`AMB-04-A`) | Query: `originStationId` (req), `destinationStationId` (req), `travelDate` (`YYYY-MM-DD`, req, `Asia/Dhaka`), `sortBy?` (`departureAt`\|`unitFareBdt`), `sortOrder?`, `hideSoldOut?` (`boolean`) | `200` `{ data: TripSearchResult[] }` (train info, boarding/alighting stops & timestamps, `segmentKey`, integer `unitFareBdt`, `seatCapacity`, `availableSeatCount`, `soldOut`) | Valid ObjectIds; `originStationId !== destinationStationId`; valid `YYYY-MM-DD`; matches `SCHEDULED` trips where boarding stop `departureLocalDate === travelDate` and `originStopOrder < destinationStopOrder` (`FR-SRC-01`, `UD-03`). | `200`, `400 VALIDATION_ERROR` |
| `GET /api/trips/:tripId` | **Public (Guest+)** | Params: `tripId` (ObjectId) | `200` `{ data: TripPublicDetail }` (`trainSnapshot`, `routeSnapshot`, `stops[]`, `legs[]`, `serviceDate`, `status`) | Valid ObjectId. | `200`, `400`, `404` |
| `GET /api/admin/trips` | **Admin / Operator** *(read-only for Operator manifest/counter selector)* | Query: `page`, `limit`, `serviceDate?` (`YYYY-MM-DD`), `trainId?`, `status?` (`SCHEDULED`\|`INACTIVE`) | `200` Paginated `Trip[]` | Standard pagination + date/enum validation. | `200`, `400`, `401`, `403` |
| `POST /api/admin/trips` | **Admin** | JSON `{ tripCode, trainId, routeId, stopSchedules: [{ stopOrder, arrivalTime?, departureTime? }], legFareOverridesBdt?: number[] }` | `201` `{ data: Trip }` (embeds `trainSnapshot`, `routeSnapshot`, `stops[]` with server-derived `Asia/Dhaka` `departureLocalDate`, and integer BDT `legs[]`) | Train & Route must exist and be `ACTIVE`; `stopSchedules` matches route stops `1..N`; stop 1 has `departureTime` (ISO 8601 with offset, e.g. `+06:00`), stop N has `arrivalTime`, intermediate stops have monotonic `arrivalTime <= departureTime` and `leg.departure < next.arrival`; multiple trips per train per day allowed (`UD-02`), unique `(trainId, departureAt)`. | `201`, `400`, `401`, `403`, `404`, `409 DUPLICATE_RESOURCE`, `422 DOMAIN_RULE_VIOLATION` |
| `PATCH /api/admin/trips/:tripId` | **Admin** | Params: `tripId`; JSON `{ status?, seatCapacity?, legFaresBdt? }` | `200` `{ data: Trip }` | Setting `status: "INACTIVE"` is **always allowed** even on booked Trips (`UD-06`). Lowering `seatCapacity` below `max(seatNumber)` in `seatLegAllocations` is blocked (`FR-ADM-06`). `legFaresBdt` edits apply only to future bookings (existing confirmed bookings keep frozen pricing). | `200`, `400`, `401`, `403`, `404`, `422 DOMAIN_RULE_VIOLATION` |
| `DELETE /api/admin/trips/:tripId` | **Admin** | Params: `tripId` (ObjectId) | `200` `{ data: { deleted: true, id } }` | Blocked with `409` if any `CONFIRMED` booking exists for `tripId` (`FR-ADM-06`). | `200`, `400`, `401`, `403`, `404`, `409 REFERENTIAL_CONFLICT` |

---

### Module 6: Coaches and Seats

> **MVP Scope Alignment (`CON-03`, `UD-05`):** Trains operate as a **single flat class** with **no separate coach entities** and `1..seatCapacity` (`≤ 100`) contiguous seats arranged in a **`2+2` train-aisle layout** (4 seats per row: Left Window, Left Aisle | Aisle | Right Aisle, Right Window). This dedicated endpoint exposes the deterministic seat map geometry cleanly so the frontend stays decoupled if multi-coach classes are introduced post-MVP.

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/trips/:tripId/seat-layout` | **Public (Guest+)** | Params: `tripId` (ObjectId) | `200` `{ data: { tripId, seatCapacity, seatClass: "STANDARD_SINGLE", coaches: [{ coachCode: "MAIN", seatFrom: 1, seatTo: seatCapacity }], layout: { pattern: "2+2", columnsPerRow: 4, aisleAfterColumn: 2, totalRows }, seats: [{ seatNumber, row, col, position }] } }` | Valid ObjectId; deterministic row/column calculation (`row = Math.ceil(n / 4)`, `col = ((n - 1) % 4) + 1`). | `200`, `400`, `404` |

---

### Module 7: Seat Availability

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/trips/:tripId/availability` | **Public (Guest+)** (`AMB-04-A`) | Params: `tripId`; Query: `originStationId` (req), `destinationStationId` (req) | `200` `{ data: { tripId, tripStatus, segmentKey, tripSegmentKey, originStop, destinationStop, legIndexes, unitFareBdt, currency: "BDT", seatCapacity, seatLayout, availableCount, bookedCount, bookedSeatNumbers: number[], seats: [{ seatNumber, row, col, position, status: "AVAILABLE" \| "BOOKED" }] } }` | Valid ObjectIds; both stations must exist on `trip.stops[]` with `originStopOrder < destinationStopOrder`; queries `seatLegAllocations` (`legIndex >= originStopOrder && legIndex < destinationStopOrder`) using covered index. | `200`, `400`, `404`, `422 DOMAIN_RULE_VIOLATION` |

---

### Module 8: Bookings (Online Passenger Checkout & Operator Counter Operations)

> **Final-Sale Policy (`CON-04`):** No cancellation or refund endpoints exist anywhere in the API.
>
> **Implemented booking scaffold:** `POST /api/v1/bookings` saves the signed-in passenger's booking details with `status: "UNPAID"` and returns the saved booking id. It snapshots the referenced train and is called by the train detail booking form, which then redirects to `/payment/[bookingId]`. The payment review page reloads the same record with `GET /api/v1/bookings/:bookingId`. The scaffold does not allocate seats, hold inventory, compute fares, or persist payment state yet. The payment review page's pay button calls the demo `POST /api/v1/payments/init` with `{ bookingId, trainId, travelDate, seatNumbers, seatCount, passengers, totalFareBdt }`, though only `bookingId` is read. The route requires a signed-in Better Auth session and allows passengers to start payment only for a booking they own, while operators and admins may start payment for any booking. It loads that saved booking by id, computes `total_amount` from the stored fare (falling back to `seatCount × 500` BDT until fares exist), generates a unique `tran_id`, stores it on the booking, and calls SSLCommerz Sandbox; no seat is held or confirmed. `GET /api/v1/payments` returns the raw payment records and is restricted to the `admin` role. `GET /api/v1/bookings` lists the caller's saved bookings and `GET /api/v1/bookings/:bookingId` reads one. `GET /api/v1/bookings/train/:trainId` is the operator/admin ticket view: it reads the `bookings` collection directly (no aggregation yet) and returns that train's bookings newest-first. `GET /api/v1/bookings/all` is the operator/admin ledger: it accepts `page` (default `1`) and `pageSize` (default `20`, max `100`), returns `{ data, pagination }` newest-first, and backs `/admin/bookings` and `/operator/bookings` (page controls not rendered yet). Client-supplied `status` is ignored; the server always creates `UNPAID` records.

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/bookings/checkout` | **Passenger** | Headers: `Idempotency-Key?`; JSON `{ tripId, originStationId, destinationStationId, seatNumbers: number[] }` | `201` `{ data: { bookingId, tranId, status: "PENDING", segmentKey, seatNumbers, unitFareBdt, totalFareBdt, currency: "BDT", gatewayUrl, finalSaleNotice } }` | Trip must be `SCHEDULED`; valid segment (`originStopOrder < destinationStopOrder`); `seatNumbers` non-empty array of unique integers in `1..trip.trainSnapshot.seatCapacity` (**no per-person cap** `CON-05`); pre-checks `seatLegAllocations` (`409` if any seat already confirmed on overlapping leg); server computes integer BDT fare & initiates SSLCommerz Sandbox session. | `201`, `400`, `401`, `403`, `404`, `409 SEAT_CONFLICT`, `422 DOMAIN_RULE_VIOLATION`, `502 PAYMENT_GATEWAY_ERROR` |
| `GET /api/bookings/by-tran/:tranId` | **Passenger** | Params: `tranId` (string) | `200` `{ data: BookingResultSummary }` (`status`, `pnr?`, `payment.status`, `payment.manualRefundRequired`, `payment.failureReason`, `payment.tranId`, `payment.valId?`, `journey`, `seatNumbers`, `pricing`) | Scoped strictly to `booking.passengerUserId === session.user.id`. Used by the Next.js `/booking-result` page after SSLCommerz `303` redirect. | `200`, `400`, `401`, `403`, `404` |
| `POST /api/operator/bookings` | **Operator** | JSON `{ tripId, originStationId, destinationStationId, seatNumbers: number[], customer: { name, email? } }` | `201` `{ data: BookingTicket }` (`status: "CONFIRMED"`, `channel: "COUNTER"`, `payment.method: "COUNTER_CASH"`, unique `pnr`, `emailNotification.status`) | Trip must be `SCHEDULED`; valid segment & unique `seatNumbers` (`1..seatCapacity`, no cap); `customer.name` (2–100 chars), optional valid `customer.email` (`AMB-07-A`). Executes **atomic MongoDB ACID transaction** across `seatLegAllocations` + `bookings`. Dispatches email outside TX if `email` supplied. | `201`, `400`, `401`, `403`, `404`, `409 SEAT_CONFLICT`, `422 DOMAIN_RULE_VIOLATION` |
| `GET /api/operator/tickets/:pnr` | **Operator, Admin** | Params: `pnr` (string) | `200` `{ data: { valid: boolean, ticket: BookingTicket \| null } }` | Read-only verification (`FR-OPR-01`, `AMB-09`). Returns `valid: true` strictly for `CONFIRMED` bookings; `404` if PNR does not exist. | `200`, `400`, `401`, `403`, `404` |
| `GET /api/operator/trips/:tripId/manifest` | **Operator, Admin** | Params: `tripId`; Query: `page`, `limit`, `segmentKey?` | `200` `{ data: { tripSummary, occupancySummary: { seatCapacity, confirmedBookingsCount, distinctSeatsOccupied }, bookings: BookingManifestItem[] }, pagination }` | Returns all `CONFIRMED` bookings for `tripId` with seat numbers, deterministic `segmentKey`, origin/destination, customer name, channel, and PNR (`FR-OPR-02`). | `200`, `400`, `401`, `403`, `404` |

---

### Module 9: Payments (SSLCommerz Sandbox Callbacks & IPN)

> **Direct Server URL Endpoints:** Configured as `SERVER_URL/api/payments/sslcommerz/*` during SSLCommerz Session Init. Content-Type: `application/x-www-form-urlencoded` (or JSON). Verified server-side via the **SSLCommerz Order Validation API** (never via browser session cookies).
>
> **Implemented payment scaffold:** `GET /api/v1/payments` lists the raw payment records and requires the `admin` role. `POST /api/v1/payments/init` starts an SSLCommerz Sandbox session for a saved booking and requires a signed-in session: passengers may only pay their own booking, operators and admins may pay any booking.

| Method & Path | Auth / Trust Model | Request | Response | Validation & Atomic Behavior | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/payments/sslcommerz/success` | **SSLCommerz Server-Validated** (`val_id` + `tran_id`) | Form body `{ tran_id, val_id, status?, amount?, currency?, bank_tran_id?, card_type? }` | **`303 See Other`** → `CLIENT_URL/tickets/:pnr` *(if confirmed)* OR `CLIENT_URL/booking-result?tranId=...&status=conflict` *(if `E11000` race)* OR `CLIENT_URL/booking-result?tranId=...&status=failed` | Calls SSLCommerz Order Validation API; runs idempotent atomic MongoDB TX (`seatLegAllocations` + `CONFIRMED` + PNR); on `E11000` rolls back & sets `FAILED` + `manualRefundRequired = true` preserving `tranId` & `valId`; triggers decoupled confirmation email on commit. | `303` (always redirects browser cleanly to Client UI), `400` (if `tran_id` missing) |
| `POST /api/payments/sslcommerz/ipn` | **SSLCommerz Server-Validated** (Async Webhook) | Form body `{ tran_id, val_id, status?, amount?, currency?, bank_tran_id?, card_type? }` | `200` `{ data: { tranId, bookingStatus, manualRefundRequired } }` | Executes the **exact same shared idempotent `confirmOnlineBooking()` service** as `/success`. Duplicate calls after `CONFIRMED`/`FAILED` are safe no-ops (`FR-PAY-04`). | `200`, `400`, `404`, `502` |
| `POST /api/payments/sslcommerz/fail` | **SSLCommerz Callback** (Guarded on `PENDING`) | Form body `{ tran_id, error? }` | **`303 See Other`** → `CLIENT_URL/booking-result?tranId=...&status=failed` | Conditional update `{ "payment.tranId": tran_id, status: "PENDING" }` → `status: "FAILED"`, `payment.status: "GATEWAY_FAILED"`, `manualRefundRequired: false`. Never overwrites `CONFIRMED`. | `303`, `400` |
| `POST /api/payments/sslcommerz/cancel` | **SSLCommerz Callback** (Guarded on `PENDING`) | Form body `{ tran_id }` | **`303 See Other`** → `CLIENT_URL/booking-result?tranId=...&status=cancelled` | Conditional update `{ "payment.tranId": tran_id, status: "PENDING" }` → `status: "FAILED"`, `payment.status: "GATEWAY_CANCELLED"`, `manualRefundRequired: false`. Never overwrites `CONFIRMED`. | `303`, `400` |

---

### Module 10: Passenger Dashboard

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/passenger/bookings` | **Passenger** | Query: `page`, `limit`, `status?` (`CONFIRMED`\|`PENDING`\|`FAILED`), `sortOrder?` | `200` Paginated `BookingSummary[]` | Strictly filtered by `passengerUserId === session.user.id`; sorted newest-first (`FR-TKT-02`). | `200`, `400`, `401`, `403` |
| `GET /api/passenger/tickets/:pnr` | **Passenger** | Params: `pnr` (string) | `200` `{ data: PassengerETicket }` (full printable e-ticket with PNR, train, origin/dest, `Asia/Dhaka` times, seat numbers, `totalFareBdt`, `emailNotification.status`, non-refundable notice & educational disclaimer) | Strictly verifies `booking.passengerUserId === session.user.id` and `status === "CONFIRMED"`; accessing another user's PNR returns `404` (prevents PNR enumeration). No cancel/refund/resend actions (`CON-04`, `AMB-08`). | `200`, `400`, `401`, `403`, `404` |

---

### Module 11: Administration, Manual Refund Reconciliation & Health

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/dashboard` | **Admin** | Query: `fromDate?` (`YYYY-MM-DD`), `toDate?` (`YYYY-MM-DD`) | `200` `{ data: { totalScheduledTrips, totalConfirmedBookings, totalSeatsSold, totalConfirmedRevenueBdt, manualRefundRequiredCount, activeOperatorsCount } }` | Metrics count strictly `CONFIRMED` bookings (`FR-ADM-07`), plus live count of `payment.manualRefundRequired === true` records. | `200`, `400`, `401`, `403` |
| `GET /api/admin/operators` | **Admin** | Query: `page`, `limit`, `banned?` (`boolean`), `search?` | `200` Paginated `OperatorAccount[]` (`id`, `name`, `email`, `role`, `banned`, `banReason`, `createdAt`) | Lists Better Auth users with `role: "operator"`. | `200`, `400`, `401`, `403` |
| `POST /api/admin/operators` | **Admin** | JSON `{ name, email, password }` | `201` `{ data: OperatorAccount }` | Creates user via Better Auth `admin` plugin with `role: "operator"` (`FR-AUTH-04`). | `201`, `400`, `401`, `403`, `409 DUPLICATE_RESOURCE` |
| `PATCH /api/admin/operators/:operatorId/status` | **Admin** | Params: `operatorId`; JSON `{ active: boolean, reason?: string }` | `200` `{ data: OperatorAccount }` | Calls Better Auth `banUser` (`active: false`, revoking active sessions immediately) or `unbanUser` (`active: true`). Target must have `role: "operator"`. | `200`, `400`, `401`, `403`, `404`, `422` |
| `GET /api/admin/users` | **Admin** | Query: `page`, `limit`, `search?` | `200` Paginated `AdminUser[]` (`id`, `name`, `email`, `role`, `image`, `banned`, `emailVerified`, `createdAt`) | Lists Better Auth users for role management. Requires an admin session; other roles get `403` (`FR-AUTH-03`). | `200`, `400`, `401`, `403` |
| `PATCH /api/admin/users/:userId/role` | **Admin** | Params: `userId`; JSON `{ role: "passenger" \| "operator" \| "admin" }` | `200` `{ data: AdminUser }` | Updates the Better Auth `user.role` field. Invalid roles return `400`; unknown ids return `404`; non-admin sessions return `403`. The first admin is provisioned with `npm run grant-role -- <email> admin` (`FR-AUTH-04`). | `200`, `400`, `401`, `403`, `404` |
| `GET /api/admin/bookings` | **Admin** | Query: `page`, `limit`, `status?`, `channel?`, `tripId?`, `pnr?`, `tranId?`, `manualRefundRequired?` (`boolean`) | `200` Paginated `BookingAdminRecord[]` | Standard pagination + exact/status filters across all system bookings. | `200`, `400`, `401`, `403` |
| `GET /api/admin/reconciliation/manual-refunds` | **Admin** | Query: `page`, `limit`, `tranId?`, `valId?` | `200` Paginated `ManualRefundRecord[]` (`bookingId`, `status`, `tripId`, `journey`, `seatNumbers`, `customer`, `pricing.totalFareBdt`, `payment.tranId`, `payment.valId`, `payment.bankTranId`, `payment.cardType`, `payment.validatedAmountBdt`, `payment.paidAt`, `payment.failureReason`, `payment.manualRefundNotes`, `createdAt`) | Uses sparse partial index `{ "payment.manualRefundRequired": 1, createdAt: -1 }`. Read-only queue for manual offline refund handling (`ARCH-A6`). | `200`, `400`, `401`, `403` |
| `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes` | **Admin** | Params: `bookingId`; JSON `{ manualRefundNotes: string }` | `200` `{ data: ManualRefundRecord }` | Target booking must have `payment.manualRefundRequired === true`; `manualRefundNotes` trimmed `1–500` chars. Records offline refund reference/note only (never triggers automated gateway refund or alters booking `status`). | `200`, `400`, `401`, `403`, `404`, `422` |
| `GET /api/health` | **Public** | None | `200` `{ data: { status: "ok", database: "connected", timestamp } }` | Executes MongoDB `ping` with 3s timeout; returns `503` if DB unreachable. | `200`, `503` |

---

### Module 12: Chat Assistant (Implemented Scaffold)

The dashboard assistant answers from a curated FAQ list (`api/src/modules/chat/faq.ts`) and, for explicit data requests, from role-scoped live data. Intent detection is deterministic (`chat-data.ts`): the model never chooses what to query.

| Method & Path | Auth / Role | Request | Response | Validation | Status & Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/v1/chats` | **Any authenticated role** | JSON `{ message: string }` (1–1000 chars) | `200` `{ data: { reply, sources: [{ id, category, question }] } }`; `reply` is Markdown and `sources` lists the FAQ entries retrieved for this message (empty when none matched) | Grounded in matched FAQ entries plus always-on policy ground truth. Explicit booking/payment requests add live data: `passenger` sees only their own newest booking (status, train, seats, fare, `tranId`); `operator`/`admin` see only the latest payment transaction system-wide (`providerTransactionId`, status, amount, booking reference). Policy questions receive no account data. | `200`, `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `500 CHAT_FAILED` |

