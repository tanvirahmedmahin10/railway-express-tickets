# 07 — UI/UX Specification (Next.js App Router Frontend)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed UI/UX Specification (Stage 7 — Frontend UX, Routes, Wireframes & States)  
**Inputs:** [01-project-discovery.md](./01-project-discovery.md), [02-requirements.md](./02-requirements.md) (Approved SRS), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`–`ARCH-A6`), [05-database-design.md](./05-database-design.md), [06-api-design.md](./06-api-design.md), [openapi.yaml](./openapi.yaml)  
**Scope Boundary:** Pure UI/UX design, information architecture, wireframes, component contracts, and state specifications—no React/Next.js frontend code is implemented in this document.

---

## 1. UX Design Principles & Hard Guardrails

| Principle / Rule | UX Enforcement Across the Application |
| :--- | :--- |
| **Educational Project Identity (`CON-01`)** | Display a subtle, persistent non-official educational disclaimer banner/footer on every screen and printed e-ticket. Avoid official Bangladesh Railway logos or government-authority branding. |
| **Same-Origin API & Cookie Pattern (`ARCH-A2`)** | All browser network calls target same-origin `/api/*` (proxied by `next.config.ts` to `${SERVER_API_URL}/api/*`). If any Next.js Server Component fetches `SERVER_API_URL` directly, it must explicitly forward incoming `Cookie` headers. |
| **Backend-Authoritative Confirmation** | **Never** display a confirmed ticket, PNR, or "Booking Confirmed" banner from client state or URL query parameters alone. A ticket is shown as confirmed **only** after `GET /api/passenger/tickets/:pnr` or `GET /api/bookings/by-tran/:tranId` returns `status: "CONFIRMED"` with a non-null `pnr` (or `POST /api/operator/bookings` returns `201 CONFIRMED`). |
| **Single Flat Class, `2+2` Seat Layout (`CON-03`, `ARCH-A1`)** | Never render seat class selectors (e.g., Shovon/AC) or multi-coach tabs. Render contiguous seat numbers `1..seatCapacity` (≤ 100) in `2+2` train-aisle rows (4 seats/row, aisle after column 2). |
| **Final-Sale Policy (`CON-04`, `FR-BKG-05`)** | Show an explicit **"All confirmed tickets are final — No cancellations and no refunds"** notice before checkout. Never render cancel, reschedule, or refund buttons anywhere in the UI. |
| **No Email Resend / No Boarding Toggle (`AMB-08`, `AMB-09`)** | Display `emailNotification.status` (`SENT` / `FAILED` / `SKIPPED`) read-only with **no** "Resend Email" button. Operator PNR verification is strictly read-only with **no** "Mark Boarded / Check-In" toggle. |
| **`Asia/Dhaka` Time & Integer BDT (`ARCH-A1`)** | Format all stop times and travel dates in `Asia/Dhaka` (`UTC+6`, e.g., `05 Dec 2026, 23:30 BST`) and all fares as whole-integer BDT (`৳ 350` / `350 BDT` — zero decimals). |
| **Accessibility & Non-Color-Only States (`NFR-USAB-01`)** | Seat states (`Available`, `Booked`, `Selected`), booking badges, and error banners combine color with distinct icons, borders/patterns, text labels, keyboard focus rings, and `aria-label` attributes. |

---

## 2. Public Pages, Route Map & Role-Based Navigation

### 2.1 Complete Next.js App Router Sitemap

| Route Path | Access Role | Primary Purpose | Backing API Endpoint(s) |
| :--- | :--- | :--- | :--- |
| `/` | Public (`Guest+`) | Landing hero + primary Multi-Stop Trip Search form + quick how-it-works strip | `GET /api/stations` |
| `/search` | Public (`Guest+`) | Search form bar + live multi-stop search results with sort & hide-sold-out filter | `GET /api/stations`, `GET /api/trips/search` |
| `/trips/[tripId]` | Public (`Guest+`) | Trip stop timeline, segment fare breakdown, interactive `2+2` (`1–100`) seat picker & Guest checkout gate | `GET /api/trips/:tripId`, `GET /api/trips/:tripId/seat-layout`, `GET /api/trips/:tripId/availability` |
| `/login` | `Guest` (redirects if authed) | Email + password login (`?next=` or `returnUrl` preserved for continuation; defaults to `/dashboard`) | `POST /api/auth/sign-in/email` |
| `/register` | `Guest` (redirects if authed) | Minimal Passenger signup (`name`, `email`, `password` only — `AMB-06-A`) | `POST /api/auth/sign-up/email` |
| `/profile` | `Passenger`, `Operator`, `Admin` | View profile (`name`, `email`, `role`) & update display `name` | `GET /api/me`, `PATCH /api/me` |
| `/checkout` | `Passenger` only | Pre-payment review (profile-linked passenger summary, seats, server fare, final-sale notice) & SSLCommerz launch | `GET /api/me`, `GET /api/trips/:tripId/availability`, `POST /api/bookings/checkout` |
| `/booking-result` | `Passenger` only | Post-SSLCommerz `303` landing page for `failed`, `cancelled`, `conflict` (`manualRefundRequired`), or pending verification | `GET /api/bookings/by-tran/:tranId` |
| `/bookings` | `Passenger` only | Passenger dashboard & paginated booking history (`CONFIRMED`, `PENDING`, `FAILED`) | `GET /api/passenger/bookings` |
| `/tickets/[pnr]` | `Passenger` only | Confirmed e-ticket detail & print-friendly ticket view (`@media print`) | `GET /api/passenger/tickets/:pnr` |
| `/operator` | `Operator` (and `Admin` for verify/manifest) | Tabbed Operator Workspace: Counter Booking (`Operator` only), PNR Verification, Trip Manifest | `GET /api/admin/trips`, `GET /api/trips/:tripId/availability`, `POST /api/operator/bookings`, `GET /api/operator/tickets/:pnr`, `GET /api/operator/trips/:tripId/manifest` |
| `/operator/trains` | `Operator` (and `Admin`) | Operator-owned train list: browse only the records the signed-in operator created, then view, edit, or delete them; **New train** opens `/operator/trains/new` | `GET /api/admin/trains`, `GET/PATCH/DELETE /api/admin/trains/:trainId` |
| `/operator/trains/new` | `Operator` (and `Admin`) | Create-train form (name, code, route, schedule, 1–100 seats, status); returns to the list with a confirmation | `POST /api/admin/trains` |
| `/admin` | `Admin` only | Admin Overview KPI dashboard (`CONFIRMED`-only metrics + manual refund alert banner) | `GET /api/admin/dashboard` |
| `/admin/stations` | `Admin` only | Station CRUD + safe delete guard feedback | `GET/POST /api/admin/stations`, `PATCH/DELETE /api/admin/stations/:stationId` |
| `/admin/trains` | `Admin` only | Whole-fleet train list (`1–100`, single flat class `2+2`, `INACTIVE` allowed, creator snapshot shown); **New train** opens `/admin/trains/new` | `GET /api/admin/trains`, `GET/PATCH/DELETE /api/admin/trains/:trainId` |
| `/admin/trains/new` | `Admin` only | Create-train form (name, code, route, schedule, 1–100 seats, status); returns to the fleet list with a confirmation | `POST /api/admin/trains` |
| `/admin/routes` | `Admin` only | Multi-stop Route & cumulative integer BDT leg-fare builder | `GET/POST /api/admin/routes`, `GET/PATCH /api/admin/routes/:routeId` |
| `/admin/trips` | `Admin` only | Trip schedule creator (`Asia/Dhaka` times, snapshots), `INACTIVE` toggle & protected delete | `GET/POST /api/admin/trips`, `PATCH/DELETE /api/admin/trips/:tripId` |
| `/admin/operators` | `Admin` only | Operator account creation & instant enable/disable (`banUser`/`unbanUser`) | `GET/POST /api/admin/operators`, `PATCH /api/admin/operators/:operatorId/status` |
| `/admin/users` | `Admin` only | Account role management (`passenger` / `operator` / `admin`) | `GET /api/admin/users`, `PATCH /api/admin/users/:userId/role` |
| `/admin/bookings` | `Admin` only | System-wide filterable bookings explorer (`status`, `channel`, `tripId`, `pnr`, `tranId`, `manualRefundRequired`) | `GET /api/admin/bookings` |
| `/admin/reconciliation` | `Admin` only | Manual refund reconciliation queue (`tranId`, `valId`, `bankTranId`) & offline notes editor (`ARCH-A6`) | `GET /api/admin/reconciliation/manual-refunds`, `PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes` |

### 2.2 Global Navigation & Footer Specification

- **Top Disclaimer Strip (`CON-01`):** Slim neutral info bar: *"Independent Educational Project — Bangladesh Railway–inspired ticket booking demo (SSLCommerz Sandbox only; not affiliated with Bangladesh Railway)."*
- **Role-Adaptive Sticky Header:**
  - **Brand Slot (Left):** App title (*RailExpress Demo*) linking to `/`.
  - **Guest Nav:** `Search Trains` (`/`), `Log In` (`/login`), primary button `Register` (`/register`).
  - **Passenger Nav:** `Search Trains` (`/`), `My Bookings` (`/bookings`), user dropdown (`Profile` → `/profile`, `Log Out`).
  - **Operator Nav:** `Search Trains` (`/`), `Operator Workspace` (`/operator`), user dropdown (`Profile`, `Log Out`).
  - **Admin Nav:** `Admin Dashboard` (`/admin`), `Master Data` dropdown (`Stations`, `Trains`, `Routes`, `Trips`), `Operations` dropdown (`Operators`, `All Bookings`, `Manual Refunds` with live badge if `manualRefundRequiredCount > 0`), `Verify / Manifest` (`/operator`), user dropdown (`Profile`, `Log Out`).
- **Mobile Navigation (`< 768px`):** Collapses nav links into an accessible slide-over drawer (`aria-expanded`), keeping the brand logo and primary auth/menu trigger visible in a single 56px top bar.
- **Global Footer:** Non-official disclaimer, sandbox payment notice (`CON-09`), final-sale policy summary (`CON-04`), and quick links.

---

## 3. Core User Flow Diagrams

### 3.1 End-to-End Online Booking, SSLCommerz Sandbox & Conflict Flow

```mermaid
flowchart TD
    Start["Guest / Passenger on / (Search Form)"] --> Search["GET /api/trips/search -> /search Results"]
    Search --> TripPage["Select Trip -> /trips/[tripId] (2+2 Seat Grid)"]
    TripPage --> AuthCheck{"Authenticated as Passenger?"}
    AuthCheck -- "No (Guest)" --> LoginGate["Redirect /login or /register (preserve returnUrl + selectedSeats)"]
    LoginGate --> CheckoutPage
    AuthCheck -- "Yes (Passenger)" --> CheckoutPage["/checkout (Profile Summary + Final-Sale Notice)"]
    CheckoutPage --> InitAPI["POST /api/bookings/checkout (Idempotency-Key)"]
    InitAPI --> PreCheck{"Response Status?"}
    PreCheck -- "409 SEAT_CONFLICT" --> RefreshGrid["Show conflictingSeats[] Alert + Refresh /trips/[tripId]"]
    PreCheck -- "502 PAYMENT_GATEWAY_ERROR" --> RetryCheckout["Show Gateway Unavailable Alert + Retry Button"]
    PreCheck -- "201 PENDING + gatewayUrl" --> SSLGateway["Browser Redirect -> SSLCommerz Sandbox Hosted Page"]

    SSLGateway -- "User Pays" --> ServerSuccess["POST SERVER_URL/api/payments/sslcommerz/success (+ Async IPN)"]
    SSLGateway -- "Payment Fails" --> ServerFail["POST SERVER_URL/api/payments/sslcommerz/fail"]
    SSLGateway -- "User Cancels" --> ServerCancel["POST SERVER_URL/api/payments/sslcommerz/cancel"]

    ServerSuccess -- "303 Confirmed" --> TicketPage["/tickets/[pnr] -> GET /api/passenger/tickets/:pnr (Confirmed E-Ticket)"]
    ServerSuccess -- "303 Conflict (E11000)" --> ConflictPage["/booking-result?tranId=...&status=conflict -> GET /api/bookings/by-tran/:tranId"]
    ServerSuccess -- "303 Validation Failed" --> FailedPage["/booking-result?tranId=...&status=failed -> GET /api/bookings/by-tran/:tranId"]
    ServerFail -- "303 Failed" --> FailedPage
    ServerCancel -- "303 Cancelled" --> CancelledPage["/booking-result?tranId=...&status=cancelled -> GET /api/bookings/by-tran/:tranId"]
```

### 3.2 Authentication & Role Routing Flow

```mermaid
flowchart LR
    Load["App Load / Route Navigation"] --> GetSess["GET /api/auth/get-session (Same-Origin /api/* Rewrite)"]
    GetSess --> SessState{"Session & User State?"}
    SessState -- "null (Guest)" --> PublicOrGate{"Target Route?"}
    PublicOrGate -- "/, /search, /trips/[id], /login, /register" --> RenderPublic["Render Public UI"]
    PublicOrGate -- "/checkout, /bookings, /tickets, /operator, /admin" --> ToLogin["Redirect -> /login?returnUrl=..."]

    SessState -- "403 ACCOUNT_BANNED" --> BannedBanner["Clear Client State -> /login?error=account_disabled"]
    SessState -- "Active User" --> RoleCheck{"User Role vs Route Guard?"}
    RoleCheck -- "Authorized Role" --> RenderProtected["Render Role Workspace"]
    RoleCheck -- "Unauthorized Role" --> AccessDenied["Render 403 Access Denied Card + Home Workspace CTA"]
```

### 3.3 Operator Counter Booking & Admin Manual Refund Reconciliation Flows

```mermaid
flowchart TD
    subgraph OperatorFlow["Operator Counter Booking (/operator)"]
        OpSelect["Select SCHEDULED Trip & Segment (GET /api/admin/trips + /availability)"] --> OpGrid["Pick Seats on Reusable 2+2 Seat Grid"]
        OpGrid --> OpForm["Enter Walk-In Customer Name (req) + Optional Email"]
        OpForm --> OpSubmit["POST /api/operator/bookings (Atomic COUNTER_CASH TX)"]
        OpSubmit --> OpRes{"Response?"}
        OpRes -- "201 CONFIRMED" --> OpTicket["Display Confirmed PNR Card + Print Receipt + Email Status (SENT/SKIPPED/FAILED)"]
        OpRes -- "409 SEAT_CONFLICT" --> OpRefresh["Show Conflict Banner + Auto-Refresh 2+2 Seat Grid"]
    end

    subgraph AdminRefundFlow["Admin Manual Refund Reconciliation (/admin/reconciliation)"]
        AdmQueue["GET /api/admin/reconciliation/manual-refunds"] --> AdmInspect["Inspect FAILED Conflict Booking (tranId, valId, bankTranId, validatedAmountBdt)"]
        AdmInspect --> AdmNote["Enter Offline Refund Remark -> PATCH .../notes"]
        AdmNote --> AdmSaved["Persist manualRefundNotes Only (Status stays FAILED; No Auto-Refund)"]
    end
```

---

## 4. Page-by-Page Specifications & Wireframe Descriptions

### 4.1 Landing & Train Search Form (`/`) and Search Results (`/search`)

- **Purpose:** Enable Guests and all authenticated roles (`AMB-04-A`) to search `SCHEDULED` multi-stop trips by boarding station, alighting station, and `Asia/Dhaka` travel date.
- **API Contracts:**
  - Station dropdowns: `GET /api/stations` (returns active stations sorted alphabetically).
  - Search execution: `GET /api/trips/search?originStationId=...&destinationStationId=...&travelDate=YYYY-MM-DD&sortBy=departureAt|unitFareBdt&sortOrder=asc|desc&hideSoldOut=true|false`.
- **Client-Side & Server-Side Validation Rules:**
  - `originStationId` and `destinationStationId` are required and must differ (inline error + disabled submit if identical; server also enforces `400 VALIDATION_ERROR`).
  - `travelDate` uses `YYYY-MM-DD` labeled explicitly as **"Travel Date (Bangladesh Time / BST)"** so overnight boarding dates (`UD-03`) are unambiguous.
  - Provide a one-click **Swap Stations (`⇄`)** button between Origin and Destination.
- **Wireframe Description (`/search`):**
```text
+----------------------------------------------------------------------------------+
| [Disclaimer Banner: Educational Project - SSLCommerz Sandbox Only]               |
| [RailExpress Demo]           [Search Trains]                 [Log In] [Register] |
+----------------------------------------------------------------------------------+
| SEARCH BAR CARD (Sticky / Collapsible on Mobile)                                 |
| [From: Dhaka (DHK) v]  [⇄]  [To: Chattogram (CGP) v]  [Date: 2026-12-05] [Search]|
+----------------------------------------------------------------------------------+
| 3 trips found: Dhaka (DHK) -> Chattogram (CGP) on 05 Dec 2026 (BST)              |
| Sort: [Departure Time v] [Asc/Desc]            [x] Hide Sold Out Trips           |
+----------------------------------------------------------------------------------+
| +------------------------------------------------------------------------------+ |
| | Suborna Express (#701)   [Single Class • 2+2]        [ 42 / 80 Seats Free ]  | |
| | 07:00 BST (DHK) ────────── 3 legs ──────────► 12:15 BST (CGP)                | |
| | Fare: ৳ 600 / seat (BDT)                              [ Select Seats -> ]    | |
| +------------------------------------------------------------------------------+ |
| +------------------------------------------------------------------------------+ |
| | Turna Night (#741)       [Overnight • +1 Day]        [ SOLD OUT (0 / 100) ]  | |
| | 23:30 BST (DHK) ────────── 3 legs ──────────► 05:00 BST (+1d, CGP)           | |
| | Fare: ৳ 600 / seat (BDT)                              [ Sold Out (Disabled) ]| |
| +------------------------------------------------------------------------------+ |
+----------------------------------------------------------------------------------+
```
- **UX Details:**
  - Overnight arrivals display a clear `+1 day` badge beside the alighting time (`Asia/Dhaka`).
  - Trips with `soldOut: true` (`availableSeatCount === 0`) display a muted card state, `SOLD OUT` pill, and disabled button (or disappear when `hideSoldOut` is toggled on).

---

### 4.2 Registration (`/register`), Login (`/login`), Authentication States & Profile (`/profile`)

- **Registration (`/register`):**
  - **API:** `POST /api/auth/sign-up/email` with `{ name, email, password }`.
  - **Fields (strictly minimal per `AMB-06-A`):** Full Name (`2–100` chars), Email Address, Password (min `8` chars with show/hide toggle). **No** phone number field, **no** role picker.
  - **Info Note:** *"Creates a Passenger account. No verification email is required—you will be signed in immediately."*
  - **Errors:** Duplicate email (`422`) shows inline error on email field with link to `/login`; field validation errors (`400`) show per-field helper text.
- **Login (`/login`):**
  - **API:** `POST /api/auth/sign-in/email` with `{ email, password }`.
  - **Return Context:** Reads `?next=` (also accepts `?returnUrl=`), validated to internal relative paths only to prevent open redirects. Protected routes send Guests here as `/login?next=<path>`.
  - **After login:** Redirect to the validated target when present; otherwise `/dashboard`, which shows links scoped to the signed-in role.
  - **Errors:** Invalid credentials (`401`) show a generic alert *"Email or password is incorrect."* (never reveals email existence). Banned accounts show *"This account is disabled. Contact an admin for access."*
- **Profile (`/profile`):**
  - **API:** `GET /api/me`, `PATCH /api/me` (`{ name }`).
  - Displays `email` and `role` badge as read-only fields, editable `name` input (`2–100` chars), and note: *"Updating your name applies to future bookings and does not alter previously confirmed tickets."*
- **Wireframe Description (`/login` & `/register`):**
```text
+------------------------------------------------------------------+
|                   [ Centered Auth Card 420px ]                   |
|   Sign In to RailExpress Demo                                    |
|   ------------------------------------------------------------   |
|   [Alert Slot: Generic 401 or 403 ACCOUNT_BANNED banner]         |
|   Email Address                                                  |
|   [ passenger@example.com                                    ]   |
|   Password                                                       |
|   [ ••••••••••••                                      (Show) ]   |
|   [                      Sign In ->                          ]   |
|   New here? Create a Passenger account (/register)               |
+------------------------------------------------------------------+
```

---

### 4.3 Trip Details & Interactive `2+2` (`1–100`) Seat Selection (`/trips/[tripId]`)

- **Purpose:** Show the Trip's ordered stops, segment fare calculation, and live `1..seatCapacity` (`≤ 100`) interactive `2+2` seat map for the selected `(originStationId, destinationStationId)` segment (`FR-BKG-01`, `FR-BKG-02`, `UD-05`).
- **API Contracts:**
  - `GET /api/trips/:tripId` (trip snapshots, ordered stops, leg fares, status)
  - `GET /api/trips/:tripId/availability?originStationId=...&destinationStationId=...` (returns `seats[]` with `{ seatNumber, row, col, position, status: "AVAILABLE" | "BOOKED" }`, `unitFareBdt`, `availableCount`, `bookedCount`, `segmentKey`, `seatLayout`)
  - Optional geometry reference: `GET /api/trips/:tripId/seat-layout`.
- **Interactive `2+2` Seat Map Rules:**
  - Renders `Math.ceil(seatCapacity / 4)` rows; each row has 2 seats on the left (`col 1: Window`, `col 2: Aisle`), a visible vertical aisle gap labeled `AISLE`, and 2 seats on the right (`col 3: Aisle`, `col 4: Window`).
  - **Accessible Non-Color-Only Visual States (`NFR-USAB-01`):**
    - `AVAILABLE`: Neutral light outline box + bold seat number (e.g., `12`) + `aria-pressed="false"`.
    - `BOOKED`: Muted gray hatched/striped fill + `×` icon + seat number + `disabled` (`aria-disabled="true"`).
    - `SELECTED`: High-contrast emerald/blue solid fill + `✓` checkmark icon + seat number + `aria-pressed="true"`.
  - **Unlimited Seat Selection (`CON-05`):** Users can click to toggle any number of `AVAILABLE` seats (from `1` up to `availableCount`); no artificial cap.
  - **Guest Checkout Gate (`AMB-04-A`):** Unauthenticated Guests can freely toggle seats to preview fare totals. Clicking **"Proceed to Checkout"** saves `{ tripId, originStationId, destinationStationId, seatNumbers }` in `sessionStorage` and redirects to `/login?returnUrl=/checkout` (with a clear banner *"Sign in or create a Passenger account to complete checkout"*).
  - **Role Guard:** If an authenticated `Operator` or `Admin` views `/trips/[tripId]`, disable online checkout and show a helper link to `/operator` (for counter booking) so they never hit `403`.
  - **Manual Refresh Button:** Provides a subtle **"Refresh Availability"** button (and refreshes automatically after any `409 SEAT_CONFLICT`) since `PENDING` bookings do not hold seats (`AMB-02` / `ARCH-A6`).
- **Wireframe Description (`/trips/[tripId]` — Desktop 2-Column / Mobile Stacked):**
```text
+----------------------------------------------------------------------------------+
| <- Back to Search   Suborna Express (#701) | 05 Dec 2026 (BST) | Single Class    |
| Route Stops: [● Dhaka 07:00] ─► [● Bhairab 08:30] ─► [● Cumilla 10:00] ─► [● CGP]|
| Active Segment: Dhaka (1) -> Cumilla (3) | Segment Key: 1-3 | ৳ 350 / seat      |
+----------------------------------------------------------------------------------+
| LEFT COLUMN (60%): 2+2 SEAT MAP            | RIGHT COLUMN (40%): STICKY SUMMARY  |
| Legend: [ 12 ] Available  [×] Booked       | Selected Segment                    |
|         [✓14] Selected    [Refresh Seats]  | Dhaka (07:00) -> Cumilla (10:00)    |
|                                            |                                     |
|   L-Win  L-Ais   |AISLE|  R-Ais  R-Win     | Selected Seats (3):                 |
| R1 [ 1 ] [ 2 ]   |     |  [× 3]  [ 4 ]     | [Seat 1] [Seat 2] [Seat 4]          |
| R2 [✓ 5] [✓ 6]   |     |  [ 7 ]  [× 8]     |                                     |
| R3 [ 9 ] [ 10]   |     |  [ 11]  [×12]     | Unit Fare:        ৳ 350 (BDT)       |
| ... up to Row 25 (max 100 seats)           | Total (3 seats):  ৳ 1,050 (BDT)     |
|                                            |                                     |
| [Note: Seats are allocated on payment      | [!] Final Sale: No cancellations    |
|  confirmation — no temporary seat hold.]   |     and no refunds once confirmed.  |
|                                            |                                     |
|                                            | [ Proceed to Checkout -> ]          |
|                                            | (Guest: "Sign In to Checkout ->")   |
+----------------------------------------------------------------------------------+
```

---

### 4.4 Passenger Information Form (Online Profile-Linked vs. Operator Counter Walk-In)

Per approved decisions **`6A` (`CON-10`, `FR-BKG-03`)** and **`AMB-07-A` (`FR-OPR-03`)**, passenger details behave intentionally differently by channel—zero unapproved per-seat passenger identity forms are added:

1. **Online Passenger Checkout (`/checkout` — Profile-Linked Summary, No Per-Seat Form):**
   - Online bookings automatically attach to the logged-in Passenger's account (`GET /api/me`).
   - Displays a clean **Ticket Holder (Account Profile)** read-only card:
     - **Passenger Name:** `user.name`
     - **Confirmation Email:** `user.email` *(e-ticket will be emailed here upon confirmation)*
     - Helper link: *"Need to change your display name? Update in Profile"* (`/profile`).
   - **Explicitly excluded:** No per-seat passenger name/age/NID inputs and no phone number field (`CON-10`, `AMB-06-A`).
2. **Operator Counter Booking (`/operator` Counter Tab — Walk-In Customer Form):**
   - Walk-in buyers do not need a registered account (`AMB-07-A`).
   - Renders a compact **Walk-In Customer Information Form** feeding `POST /api/operator/bookings`:
     - **Customer Full Name** (`customer.name`, required, `2–100` chars)
     - **Customer Email** (`customer.email`, optional valid email — helper text: *"Optional: enter email to send an automatic e-ticket confirmation; leave blank to skip email."*)
   - Payment method indicator fixed to read-only **`COUNTER_CASH` (Instant Counter Confirmation)**.

---

### 4.5 Payment Review, SSLCommerz Sandbox Checkout & Booking Result (`/checkout` & `/booking-result`)

#### A. Pre-Payment Checkout Review (`/payment/[bookingId]`, target design `/checkout`)
- **Access:** `Passenger` role only.
- **API:** `POST /api/bookings/checkout` with client-generated UUID `Idempotency-Key` header (persisted per checkout attempt so double-clicks reuse the same `PENDING` booking per `docs/06-api-design.md` §2.2).
- **Current implementation note:** the booking scaffold redirects to `/payment/[bookingId]` after `POST /api/v1/bookings` and reloads the saved review with `GET /api/v1/bookings/:bookingId`. The page renders the journey, passengers, ticket holder, and server pricing. Pressing Pay `POST`s the saved booking summary (`bookingId`, `trainId`, `travelDate`, `seatNumbers`, `seatCount`, `passengers`, `totalFareBdt`) to the existing demo `POST /api/v1/payments/init` and redirects to the returned SSLCommerz Sandbox `url`. The route reloads the saved booking, derives `total_amount` server-side, and creates a fresh unique `tran_id` per call; it still does not hold seats, persist the transaction, or confirm the booking. Static result pages live at `/payment/success`, `/payment/failure`, and `/payment/cancel` and read optional `?bookingId` / `?tranId` query values; they only report the gateway outcome and never mark a booking confirmed.
- **Mandatory Disclosures Before Redirect:**
  1. **Final-Sale Warning Box (`FR-BKG-05`, `CON-04`):** *"All confirmed bookings are final. No cancellations and no refunds are supported."* (Requires user acknowledgement checkbox or prominent alert directly above the Pay CTA).
  2. **Availability & Concurrency Disclosure (`ARCH-A6`):** *"Seats are confirmed atomically when payment completes (no temporary pre-payment seat hold). In the rare event another buyer confirms an overlapping seat first, your booking will be marked Failed and flagged for manual refund reconciliation."*
  3. **Sandbox Notice (`CON-09`):** *"SSLCommerz Sandbox Mode — Use test credentials only; no real money is charged."*
- **Wireframe Description (`/checkout`):**
```text
+----------------------------------------------------------------------------------+
| Review & Pay (SSLCommerz Sandbox)                                                |
+----------------------------------------------------------------------------------+
| [Journey Summary Card]                                                           |
| Suborna Express (#701) • Dhaka (DHK) -> Cumilla (CML) • 05 Dec 2026 07:00 BST    |
| Selected Seats: 5, 6 (2 seats) • Single Class (2+2)                              |
+----------------------------------------------------------------------------------+
| [Ticket Holder (Linked to Your Account)]                                         |
| Name: Rahim Uddin   |   Email: rahim@example.com  (E-ticket delivery address)    |
+----------------------------------------------------------------------------------+
| [Fare Breakdown — Server Verified]                                               |
| 2 seats × ৳ 350 BDT = ৳ 1,050 BDT (No extra fees)                                |
+----------------------------------------------------------------------------------+
| [!] IMPORTANT: All confirmed tickets are final (no cancellations / no refunds).  |
| [i] SSLCommerz Sandbox Test Mode • Seats lock only upon payment confirmation.    |
|                                                                                  |
| [ <- Change Seats ]               [ Pay ৳ 1,050 via SSLCommerz Sandbox -> ]      |
+----------------------------------------------------------------------------------+
```
- **Button & Conflict Handling:**
  - Submitting disables the Pay CTA immediately (`"Connecting to SSLCommerz Sandbox..."`) to prevent duplicate clicks.
  - On `201`: Immediately redirects `window.location.assign(data.gatewayUrl)` — **never** shows a "Confirmed" state locally.
  - On `409 SEAT_CONFLICT`: Displays inline red alert listing `error.details.conflictingSeats` (e.g., *"Seat 6 was just booked by another passenger"*) with primary CTA **"Return to Seat Map & Refresh"**.
  - On `502 PAYMENT_GATEWAY_ERROR`: Displays retryable alert *"Payment gateway is temporarily unreachable. No money was charged."*

#### B. Post-Payment Booking Result Page (`/booking-result`)
- **Trigger:** SSLCommerz `POST`s directly to `SERVER_URL/api/payments/sslcommerz/{success,fail,cancel}` which issues **`303 See Other`** redirects:
  - Confirmed booking → redirects straight to **`/tickets/[pnr]`** (not `/booking-result`).
  - Non-confirmed outcomes → redirects to `/booking-result?tranId=<tranId>&status=<failed|cancelled|conflict>`.
- **Strict Backend Verification Rule:** Never trust the `?status=` query parameter alone! On mount, `/booking-result` **always** calls `GET /api/bookings/by-tran/:tranId` and renders based strictly on the authoritative backend `booking.status` and `payment.status`:

| Backend `status` | Backend `payment.status` | UI Variant Rendered | Key Information & Actions Shown |
| :--- | :--- | :--- | :--- |
| **`CONFIRMED`** *(if user landed here with a confirmed `tranId`)* | `VALIDATED` | Auto-redirect → `/tickets/[pnr]` | Immediately navigates to authoritative e-ticket view. |
| **`FAILED`** | **`CONFLICT_PAID_NEEDS_REFUND`** (`manualRefundRequired: true`) | **Amber/Red Conflict Reconciliation Card (`ARCH-A6`)** | Title: *"Seat Taken During Payment — Flagged for Manual Refund"*. Explains another buyer confirmed an overlapping seat first so **no ticket/PNR was issued**. Prominently displays copyable **`tranId`**, **`valId`** (if returned), validated BDT amount, and status badge `Manual Refund Required`. CTAs: `Search Another Train` (`/`), `View My Bookings` (`/bookings`). |
| **`FAILED`** | `GATEWAY_FAILED` or `VALIDATION_FAILED` | **Red Payment Failed Card** | Title: *"Payment Failed — No Ticket Issued"*. Notes no seats were reserved and displays `tranId` + sanitized `failureReason`. CTAs: `Try Selecting Seats Again`, `Back to Search`. |
| **`FAILED`** | `GATEWAY_CANCELLED` | **Neutral Payment Cancelled Card** | Title: *"Payment Cancelled"*. Explains checkout was cancelled at SSLCommerz Sandbox and no seats were charged/reserved. CTAs: `Return to Trip Seat Map`, `Back to Search`. |
| **`PENDING`** *(rare async race if IPN still processing)* | `INITIATED` | **Pending Verification Card (Bounded Poll)** | Shows spinner *"Verifying payment status with server..."* and polls `GET /api/bookings/by-tran/:tranId` up to 3 times (every 2s) before offering a manual **"Refresh Status"** button. **Never** renders a confirmed ticket while `PENDING`. |

---

### 4.6 Ticket Details & Printable E-Ticket (`/tickets/[pnr]`)

- **Purpose:** Authoritative confirmed ticket view for the owning `Passenger` (`FR-TKT-02`, `FR-TKT-04`).
- **API Contract:** `GET /api/passenger/tickets/:pnr` (returns `404` if PNR does not exist, belongs to another user, or booking is not `CONFIRMED`).
- **Displayed Fields:**
  - Prominent **PNR / Ticket Code** (large monospace text + Copy PNR button) + `CONFIRMED` green badge (`✓ Confirmed`).
  - **Journey Block:** Train Name & Code, Origin Station → Destination Station, `Asia/Dhaka` Boarding Date & Time, Alighting Date & Time, Segment Key (`1-3`).
  - **Seats & Fare Block:** Booked Seat Numbers (sorted pills, Single Flat Class `2+2`), Seat Count, Unit Fare (BDT), Total Paid Fare (`৳ 1,050 BDT`), Payment Method (`SSLCommerz Sandbox`), `tranId`, Confirmation Timestamp (`Asia/Dhaka`).
  - **Passenger Block:** Frozen `customer.name` and `customer.email` snapshot.
  - **Email Delivery Badge (Read-Only per `AMB-08`):** Shows `Confirmation Email: Sent` (`SENT`) or `Email Delivery Failed — Your ticket is still 100% valid here` (`FAILED`) or `Pending` (`PENDING`). **No resend button.**
  - **Mandatory Notices:** *"Final Sale: No cancellations and no refunds (`CON-04`)"* + *"Independent Educational Project — Not an official Bangladesh Railway ticket (`CON-01`)"*.
- **Print-Friendly Design (`@media print`):**
  - **"Print / Save E-Ticket"** button invokes `window.print()`.
  - Print stylesheet hides site header, navigation, sidebar, and action buttons; renders high-contrast black-on-white bordered boarding pass fitting cleanly on a single A4/Letter page.
- **Wireframe Description (`/tickets/[pnr]`):**
```text
+----------------------------------------------------------------------------------+
| <- Back to My Bookings                                    [ Print E-Ticket ]     |
+==================================================================================+
|  RAILWAY EXPRESS DEMO — E-TICKET (EDUCATIONAL PROJECT)       [ ✓ CONFIRMED ]     |
|  PNR: BRX-7K9P2M  [Copy]                                     Channel: ONLINE     |
+----------------------------------------------------------------------------------+
|  FROM                           TRAIN                        TO                  |
|  Dhaka Kamalapur (DHK)          Suborna Express (#701)       Cumilla (CML)       |
|  05 Dec 2026 • 07:00 BST        Single Class (2+2)           05 Dec 2026 • 10:00 |
+----------------------------------------------------------------------------------+
|  Passenger: Rahim Uddin (rahim@example.com)                                      |
|  Seats (2): [ 5 ] [ 6 ]         Total Paid: ৳ 1,050 BDT (SSLCommerz Sandbox)     |
|  Transaction ID: TXN-20261205-9F2A        Email Status: ✓ Sent                   |
+----------------------------------------------------------------------------------+
|  NOTICE: Final sale — no cancellations or refunds. Educational demo ticket only. |
+==================================================================================+
```

---

### 4.7 Passenger Dashboard & Booking History (`/bookings`)

- **Purpose:** Paginated history of the logged-in Passenger's bookings (`FR-TKT-02`).
- **API Contract:** `GET /api/passenger/bookings?page=1&limit=20&status=CONFIRMED|PENDING|FAILED&sortOrder=desc`.
- **Layout & Controls:**
  - Header with summary counts and status filter tabs: `All`, `Confirmed`, `Failed`, `Pending`.
  - Responsive list (table on desktop `>= 1024px`, stacked cards on mobile `< 1024px`) showing:
    - PNR (or `—` for `PENDING`/`FAILED`), Train & Segment (`DHK → CML`), Boarding Date/Time (`Asia/Dhaka`), Seats, Total Fare (`BDT`), Booking Status Badge, and Payment/Conflict Sub-Badge.
  - **Row Actions (Strictly Compliant):**
    - `CONFIRMED` row → **"View / Print E-Ticket"** (`/tickets/[pnr]`).
    - `FAILED` (`manualRefundRequired: true`) row → **"View Conflict Details"** (`/booking-result?tranId=...&status=conflict`) with amber `Manual Refund Flagged` badge.
    - `FAILED` / `PENDING` rows → **"View Status"** (`/booking-result?tranId=...`) or **"Search Again"** (`/`).
    - **Zero** cancel, refund, or email-resend buttons.
  - Standard Pagination Bar (`Previous`, `Page X of Y`, `Next` driven by `pagination` envelope).

---

### 4.8 Operator Operations Workspace (`/operator`)

- **Purpose:** Unified 3-tab operational interface for `Operator` staff (and read-only Verify/Manifest access for `Admin`).
- **Train records (`/operator/trains`):** Operators get a dedicated "My trains" list of only the trains their account created. The list shows the creator snapshot and offers View (details placeholder), Edit, and Delete; **New train** opens `/operator/trains/new` with the create form. The API returns `404` if an operator targets a train created by someone else. Admins use `/admin/trains` instead and see the whole fleet.
- **Tabs & Wireframe:**
  1. **Tab 1 — Counter Booking (`Operator` only, `FR-OPR-03`):**
     - Select `SCHEDULED` trip (`GET /api/admin/trips?status=SCHEDULED`), pick valid Origin/Destination stops from `trip.stops[]`, load live availability (`GET /api/trips/:tripId/availability`), select seats on the **exact same reusable `2+2` Seat Grid**, fill Walk-In Customer Name (req) + optional Email, and submit `POST /api/operator/bookings`.
     - Displays immediate confirmed PNR receipt card (with Print button + email status `SENT` / `SKIPPED` / `FAILED`) or `409 SEAT_CONFLICT` alert with automatic grid refresh.
  2. **Tab 2 — Verify Ticket (`Operator` & `Admin`, `FR-OPR-01`, `AMB-09`):**
     - Single PNR search box (`GET /api/operator/tickets/:pnr`).
     - `200 valid: true`: Green **"VALID & CONFIRMED TICKET"** banner + full read-only ticket card (Passenger/Walk-In Name, Trip, Segment, Seats, Channel `ONLINE`/`COUNTER`, Total BDT). **No boarding/check-in toggle.**
     - `404`: Red **"INVALID OR UNCONFIRMED PNR"** alert.
  3. **Tab 3 — Trip Passenger Manifest (`Operator` & `Admin`, `FR-OPR-02`):**
     - Trip selector (supports both `SCHEDULED` and `INACTIVE` trips so booked inactive trips remain inspectable per `UD-06`) + optional `segmentKey` filter (`GET /api/operator/trips/:tripId/manifest`).
     - KPI strip: `Seat Capacity`, `Confirmed Bookings`, `Distinct Seats Occupied`.
     - Paginated table listing PNR, Seat Numbers, Segment Span (`Dhaka (1) → Bhairab (2)` / `1-2`), Customer Name, Channel (`ONLINE`/`COUNTER`), and Confirmed Time—making non-overlapping seat reuse immediately transparent.

---

### 4.9 Admin Dashboard & Management Pages (`/admin/*`)

- **Shell Layout:** Persistent left collapsible sidebar (`240px` desktop, drawer on mobile) with links:
  - `Overview` (`/admin`)
  - `Stations` (`/admin/stations`)
  - `Trains` (`/admin/trains`)
  - `Routes` (`/admin/routes`)
  - `Trips & Schedules` (`/admin/trips`)
  - `Operators` (`/admin/operators`)
  - `Users & Roles` (`/admin/users` — admin-only)
  - `All Bookings` (`/admin/bookings`)
  - `Manual Refunds` (`/admin/reconciliation` — highlights count badge when `> 0`)

- **Wireframe Description (`/admin` Overview Dashboard):**
```text
+-------------------+--------------------------------------------------------------+
| ADMIN SIDEBAR     | Admin Overview Dashboard      [From Date] [To Date] [Apply]  |
| ----------------- | ------------------------------------------------------------ |
| > Overview        | [!] Alert (if > 0): 2 paid conflict bookings require manual  |
|   Stations        |     refund reconciliation.            [ Open Queue -> ]      |
|   Trains          |                                                              |
|   Routes          | +--------------+ +--------------+ +--------------+ +-------+ |
|   Trips           | | Scheduled    | | Confirmed    | | Seats Sold   | | Rev   | |
|   Operators       | | Trips: 14    | | Bookings: 86 | | (Conf.): 192 | | ৳76.4k| |
|   All Bookings    | +--------------+ +--------------+ +--------------+ +-------+ |
|   Manual Refunds  | Active Operators: 4      (Note: KPIs count CONFIRMED only)   |
|     [ 2 ]         |                                                              |
| ----------------- | Quick Actions: [+ Schedule Trip] [+ Add Operator] [Bookings] |
+-------------------+--------------------------------------------------------------+
```

- **Management Page Specifications (Aligned Strictly with `docs/06-api-design.md`):**
  1. **Stations (`/admin/stations`):** Paginated table (`status`, `search` filters), Create/Edit modal (`name`, uppercase `code` `^[A-Z0-9]{2,10}$`, optional `city`, `status`), Delete action with clear inline explanation if server returns `409 REFERENTIAL_CONFLICT` (*"Station is referenced by existing routes or trips — set status to INACTIVE instead"*).
  2. **Trains (`/admin/trains`):** Paginated list (`name`, `code`, route/schedule, integer `seatCapacity` `1–100`, `status`, `createdBy` snapshot) with row actions View (details placeholder), Edit (inline shared form), and Delete (confirmation dialog). **New train** opens `/admin/trains/new` with the create form. Helper note confirms marking a Train `INACTIVE` is safe even with booked Trips (`UD-06`). Operators use `/operator/trains` with the same list but see only their own records.
  3. **Routes (`/admin/routes`):** Paginated table, Create/Edit drawer/page with ordered stop list builder (`+ Add Stop`, reorder/remove enforcing `>= 2` unique `ACTIVE` stations) and auto-paired consecutive leg-fare inputs (`Stop k → Stop k+1`, positive integer BDT only) showing live full-route cumulative fare preview. Note: *"Edits apply to newly scheduled trips only; existing trips keep their snapshots."*
  4. **Trips (`/admin/trips`):** Paginated table (`serviceDate`, `trainId`, `status` filters). Create Trip form selects `ACTIVE` Train + `ACTIVE` Route, unique `tripCode`, per-stop `Asia/Dhaka` datetime inputs (Stop 1 departure, intermediate arrival & departure, final stop arrival) with client-side monotonicity validation, plus optional integer BDT leg-fare overrides. Row actions: toggle `SCHEDULED`/`INACTIVE` (always allowed), adjust `seatCapacity`/future leg fares (handles `422` if capacity `< maxBookedSeat`), and Delete (handles `409` if confirmed bookings exist).
  5. **Operators (`/admin/operators`):** Paginated table (`banned`, `search` filters), **Create Operator** modal (`name`, `email`, initial `password`), and **Disable / Re-Enable** toggle (`PATCH /api/admin/operators/:operatorId/status`) with optional ban reason and confirmation dialog warning that disabling immediately revokes active Operator sessions.
  6. **All Bookings (`/admin/bookings`):** Read-only audit explorer with multi-filter bar (`status`, `channel`, `tripId`, `pnr`, `tranId`, `manualRefundRequired`) and detail drawer showing frozen customer, journey, seats, pricing, payment, and email notification status.
  7. **Manual Refund Reconciliation (`/admin/reconciliation` — `ARCH-A6`):**
     - Queries `GET /api/admin/reconciliation/manual-refunds` (searchable by `tranId` or `valId`).
     - Table/cards display `Booking ID`, `Customer`, `Trip & Segment`, `Seats`, `Validated Amount (BDT)`, `Paid At (BST)`, copyable **`tranId`**, copyable **`valId`**, `bankTranId`, `cardType`, `failureReason` (`SEAT_ALREADY_BOOKED`), and current `manualRefundNotes`.
     - Inline **"Edit Reconciliation Notes"** form (`PATCH /api/admin/reconciliation/manual-refunds/:bookingId/notes`, `1–500` chars) with clear notice: *"Records offline manual refund remarks only. Automated gateway refunds are not enabled in this version; booking remains `FAILED`."*

---

## 5. Responsive Layouts & Reusable Component Library

### 5.1 Responsive Breakpoints (`NFR-USAB-01`)

| Breakpoint | Target Devices | Layout Adaptations |
| :--- | :--- | :--- |
| **Mobile (`375px–767px`)** | Phones | Single-column flow; slide-over nav/admin drawer; stacked search inputs; full-width `2+2` seat grid with `44px × 44px` minimum touch targets and bottom sticky checkout summary bar; tables collapse into clean key-value cards. |
| **Tablet (`768px–1023px`)** | Tablets | 2-column search bar; stacked trip summary above `2+2` seat map; 2×2 Admin KPI grid; horizontal scroll wrapper for dense audit tables. |
| **Desktop (`1024px–1280px+`)** | Laptops & Monitors | Max-width `1200px` centered public container; 60/40 split on `/trips/[tripId]` (Seat Map left, sticky Checkout Summary right); persistent `240px` Admin sidebar + 4-column KPI strip. |

### 5.2 Core Reusable UI Components

| Component | Used On | Key Props / Responsibilities |
| :--- | :--- | :--- |
| **`DisclaimerBanner`** | Global Root Layout, `/tickets/[pnr]` | Displays `CON-01` educational non-official disclaimer consistently on screen and in print. |
| **`AppHeader` & `RoleGuard`** | Global Layout, Protected Routes | Consumes Better Auth session (`GET /api/auth/get-session`), adapts nav by role, redirects Guests to `/login?returnUrl=...`, displays `403` card on role mismatch. |
| **`StationSearchForm`** | `/`, `/search` | Loads `GET /api/stations`, provides searchable Origin/Destination selectors, swap button, `Asia/Dhaka` date picker, and validation. |
| **`SeatGrid2x2`** | `/trips/[tripId]`, `/operator` | Renders `1..seatCapacity` (`≤ 100`) in `2+2` rows with aisle separator, accessible non-color-only states (`Available`, `Booked`, `Selected`), keyboard navigation, and unlimited multi-select callback. |
| **`StatusBadge`** | `/bookings`, `/booking-result`, `/tickets/[pnr]`, `/operator`, `/admin/*` | Unified accessible pill component mapping booking (`CONFIRMED`, `PENDING`, `FAILED`), payment (`CONFLICT_PAID_NEEDS_REFUND`, etc.), email (`SENT`, `FAILED`, `SKIPPED`), and entity (`ACTIVE`, `SCHEDULED`, `INACTIVE`) enums to distinct colors + icons. |
| **`FinalSaleNotice`** | `/trips/[tripId]`, `/checkout`, `/tickets/[pnr]` | Reusable compliance callout enforcing `CON-04` / `FR-BKG-05` (*"No cancellations and no refunds"*). |
| **`PaginationBar`** | `/bookings`, `/operator`, `/admin/*` | Consumes standard API `pagination` envelope (`page`, `totalPages`, `totalItems`, `hasPrevPage`, `hasNextPage`). |
| **`DataStateWrapper`** | All data-driven views | Standardized slot handling Loading Skeletons, Empty States, and Structured API Error Banners (`error.code` + `error.message`). |
| **`PrintableTicketCard`** | `/tickets/[pnr]`, `/operator` receipt | Shared e-ticket layout with `@media print` styling, monospace PNR + copy button, and `Asia/Dhaka` + integer BDT formatting. |

---

## 6. Loading, Empty, Success & Error State Matrix

### 6.1 Loading States
- **Page / List Loads:** Skeleton shimmer cards matching final geometry (search result cards, `2+2` seat grid placeholder rows, KPI card skeletons, table row skeletons) to prevent layout shift.
- **Mutation Submits (Login, Checkout, Counter Booking, Admin Save):** Primary button switches to disabled + inline spinner + active verb (*"Creating Checkout Session..."*, *"Confirming Counter Ticket..."*, *"Saving..."*) to block double submission.
- **Post-Payment Verification (`/booking-result`):** Always displays a verification spinner until `GET /api/bookings/by-tran/:tranId` resolves—never flashes a premature success or failure message.

### 6.2 Empty States
- **No Matching Trips (`/search`):** Illustration/icon + *"No scheduled trips found for [Origin] → [Destination] on [Date] (BST)."* + suggestion to try another date or check reverse direction.
- **Zero Bookings (`/bookings`):** *"You haven't booked any trips yet."* + primary CTA **"Search Trains"** (`/`).
- **Empty Trip Manifest (`/operator`):** *"No confirmed bookings on this trip yet."*
- **Empty Manual Refund Queue (`/admin/reconciliation`):** Green check icon + *"All clear — no concurrent payment conflict bookings currently require manual refund reconciliation."*
- **Empty Admin Master Tables:** Clear table empty row with primary **"+ Create [Entity]"** CTA.

### 6.3 Success States
- **Confirmed Online Ticket (`/tickets/[pnr]`):** Verified via `GET /api/passenger/tickets/:pnr` → crisp green `CONFIRMED` header badge, prominent PNR, read-only email status, and Print CTA.
- **Confirmed Counter Ticket (`/operator`):** Immediate `201` modal/panel with PNR, seats, walk-in customer name, email status (`SENT`/`SKIPPED`/`FAILED`), **"Print Receipt"**, and **"New Counter Booking"**.
- **Admin CRUD & Profile Updates:** Non-blocking top-right toast notification (auto-dismiss `4s`, `role="status"`) confirming action (e.g., *"Trip 701-20261205-01 scheduled"*, *"Operator account disabled and sessions revoked"*, *"Reconciliation notes saved"*).

### 6.4 API Error Code to UI Treatment Mapping (Following `docs/06-api-design.md`)

| HTTP Status & `error.code` | UX Presentation & Recovery Action |
| :--- | :--- |
| `400 VALIDATION_ERROR` | Highlight invalid form fields inline using `error.details`; focus first invalid input. |
| `401 UNAUTHENTICATED` | Clear stale client session state and redirect to `/login?returnUrl=<currentPath>` with info banner *"Please sign in to continue."* |
| `403 ACCOUNT_BANNED` | Sign out client state and redirect to `/login?error=account_disabled` with clear admin-disabled message. |
| `403 FORBIDDEN` | Render clean **Access Denied** card explaining role restriction with button back to user's permitted home route. |
| `404 NOT_FOUND` | Context-specific not-found state (e.g., *"Ticket PNR not found or not accessible"*, *"Trip not found"*) with safe Back navigation. |
| `409 SEAT_CONFLICT` | High-visibility alert listing `error.details.conflictingSeats[]`, automatically triggers `GET /api/trips/:tripId/availability` refresh, and deselects conflicted seats so user can pick alternatives. |
| `409 DUPLICATE_RESOURCE` | Inline field error on unique code/email input (e.g., *"Station code DHK already exists"*). |
| `409 REFERENTIAL_CONFLICT` | Actionable modal/banner explaining why deletion is blocked (referenced Station or booked Trip) and recommending **`INACTIVE` status** instead. |
| `422 DOMAIN_RULE_VIOLATION` | Clear inline domain banner showing server `error.message` (e.g., *"Trip is INACTIVE"*, *"Cannot lower capacity below highest booked seat #45"*, *"Stop times must be strictly increasing"*). |
| `502 PAYMENT_GATEWAY_ERROR` | Retryable checkout alert: *"SSLCommerz Sandbox could not be reached. Please try again—no payment was processed."* |
| `500` / Network Offline | Generic sanitized fallback banner (*"Something went wrong. Please retry."*) with **"Retry"** button; never exposes raw stack traces. |
