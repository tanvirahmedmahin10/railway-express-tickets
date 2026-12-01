# 03 — Railway Domain Analysis

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Draft Domain Analysis (Stage 3 — Conceptual Domain Model; No Database Design)  
**Inputs:** [01-project-discovery.md](./01-project-discovery.md) (Approved), [02-requirements.md](./02-requirements.md) (Approved)  
**Scope Boundary:** This document analyzes domain concepts, invariants, algorithms, business rules (`BR-*`), domain assumptions (`DA-*`), and unresolved domain decisions (`UD-*`). Physical database schemas and API contracts are intentionally excluded until the next stage.

---

## 1. Stations, Trains, Routes, and Schedules (Core Domain Concepts)

To avoid conflating reusable master definitions with dated travel occurrences, the railway domain separates **static master concepts** from **dated operational schedules**:

| Domain Concept | Role in Domain | Key Conceptual Properties |
| :--- | :--- | :--- |
| **Station** | A named physical boarding/alighting point in the railway network (e.g., Dhaka, Bhairab, Cumilla, Chattogram). | Name, unique short code (e.g., `DHK`, `CGP`), active status. |
| **Train** | A named railway service identity with a fixed maximum seating capacity for a single class. | Train name (e.g., *Suborna Express*), unique train code/number, seat capacity (`1`–`100`). |
| **Route** | An ordered, directional sequence of 2 or more distinct stations defining where a train stops and the fare for each consecutive leg. | Route name/direction, ordered stops (`stopOrder = 1..N`), consecutive leg fares (`Leg 1→2`, `Leg 2→3`, …, `Leg (N-1)→N`). |
| **Trip (Scheduled Journey)** | A concrete dated run of a **Train** along a **Route** on a specific travel date, with stop-by-stop arrival/departure times and an independent seat inventory (`1..seatCapacity`). | Assigned Train, Route, travel date, ordered stop schedule (arrival/departure times), operational status (`SCHEDULED` / `INACTIVE`). |

### Key Conceptual Distinctions
- **Directional Routes:** `Dhaka → Bhairab → Cumilla → Chattogram` and `Chattogram → Cumilla → Bhairab → Dhaka` are **two distinct directional routes** (Up vs. Down), because stop order determines valid travel direction (`originStopOrder < destinationStopOrder`).
- **Trip Independence (`A1`):** Seat inventory belongs to a **Trip**, not to a Train globally. *Suborna Express* on `2026-12-01` and *Suborna Express* on `2026-12-02` have completely independent `1..100` seat pools.

### Business Rules (`BR-CORE`)
- **BR-CORE-01:** Every station must have a unique short code; stations referenced by active routes or scheduled trips cannot be hard-deleted (`FR-ADM-01`).
- **BR-CORE-02:** Every train has a configured `seatCapacity` strictly within `1 ≤ seatCapacity ≤ 100` (`CON-03`, `FR-ADM-02`).
- **BR-CORE-03:** A route must contain at least 2 stations (`N ≥ 2`), with contiguous strictly increasing `stopOrder` values (`1, 2, ..., N`) and no duplicate stations within the same route (`FR-ADM-03`).
- **BR-CORE-04:** On a scheduled Trip, arrival and departure times across consecutive stops must be monotonically non-decreasing (`FR-ADM-04`).
- **BR-CORE-05:** Only Trips with status `SCHEDULED` are discoverable in search and eligible for new bookings.
- **BR-CORE-06:** Trips with one or more `CONFIRMED` bookings cannot be deleted, and a train's `seatCapacity` cannot be reduced below the highest seat number already confirmed on any active Trip (`FR-ADM-06`).

---

## 2. Intermediate Stations & Journey Segments

A multi-stop route with $N$ ordered stations creates $N - 1$ **atomic consecutive legs** and $\frac{N(N-1)}{2}$ possible **passenger journey segments**.

### Example Route ($N = 4$ Stops)
```text
Stop 1: Dhaka (DHK) ──[Leg 1]──► Stop 2: Bhairab (BHB) ──[Leg 2]──► Stop 3: Cumilla (CML) ──[Leg 3]──► Stop 4: Chattogram (CGP)
```

- **Atomic Legs (3 legs):**
  - `Leg 1`: `Dhaka (1) → Bhairab (2)`
  - `Leg 2`: `Bhairab (2) → Cumilla (3)`
  - `Leg 3`: `Cumilla (3) → Chattogram (4)`
- **Valid Passenger Journey Segments (6 segments):**
  - Single-leg: `(1→2)`, `(2→3)`, `(3→4)`
  - Multi-leg: `(1→3)`, `(2→4)`, `(1→4)`

### Mathematical Representation
Every passenger journey on a Trip is represented as a **half-open interval** of stop indices:

$$[s, e) \quad \text{where } 1 \le s < e \le N$$

- $s = \text{originStopOrder}$ (boarding station)
- $e = \text{destinationStopOrder}$ (alighting station)
- The exact set of atomic legs traversed by journey $[s, e)$ is:

$$\text{Legs}(s, e) = \{ k \in \mathbb{Z} \mid s \le k < e \}$$

Using a half-open interval $[s, e)$ naturally captures physical boarding and alighting: a passenger who alights at station $e$ vacates the seat **at** station $e$, making it immediately free for another passenger boarding **at** station $e$.

### Business Rules (`BR-SEG`)
- **BR-SEG-01:** A search or booking request is valid only if both origin and destination stations exist on the Trip's route and `originStopOrder < destinationStopOrder` (`FR-SRC-01`).
- **BR-SEG-02:** Reverse-direction travel (`originStopOrder > destinationStopOrder`) and same-station travel (`originStopOrder == destinationStopOrder`) are invalid on that Trip.
- **BR-SEG-03:** A passenger booking covers all intermediate stops strictly between `originStopOrder` and `destinationStopOrder`; split-seat transfers mid-journey (switching seats at an intermediate station within one ticket) are not supported.

---

## 3. Coaches & Seat Configurations

In traditional Bangladesh Railway operations, trains are split into multiple coaches (`KA`, `KHA`, `GA`, etc.) across multiple fare classes (`Shovon`, `Shovon Chair`, `Snigdha`, `AC Seat`, `AC Berth`).

**MVP Simplification (`CON-03`):**
- **No Seat Classes:** Every train operates as a **single flat class**.
- **No Separate Coach Entities in MVP:** Rather than modeling multi-coach hierarchies, each train defines a single unified seat configuration of `1` through `seatCapacity` (up to **100 seats** max).
- **Seat Addressing:** Each seat is uniquely identified within a Trip by an integer seat number $n \in \{1, 2, \dots, \text{seatCapacity}\}$.
- **Interactive Presentation (`3A`):** The seat map presents all seats `1..seatCapacity` visually with three distinct states for the user's chosen segment: `Available`, `Booked`, and `Selected` (layout grid details noted in `UD-05`).

### Business Rules (`BR-SEAT`)
- **BR-SEAT-01:** Seat numbers are contiguous integers starting at `1` up to `trip.seatCapacity` (`≤ 100`).
- **BR-SEAT-02:** Every seat on a Trip has the same fare for a given `(origin, destination)` segment (no window/aisle surcharge, no class multiplier).
- **BR-SEAT-03:** Seat identity is fixed for the entire requested journey segment—if a passenger books Seat `12` from `Dhaka → Chattogram`, they hold Seat `12` continuously across all traversed legs (`Leg 1`, `Leg 2`, `Leg 3`).

---

## 4. Segment-Based Seat Allocation & Overlap Analysis (Core Domain Logic)

This is the most critical correctness area in the entire platform.

### 4.1 The Overlap Invariant
Given two journey segments on the **same Trip** and the **same Seat Number**:
- Existing confirmed reservation: $[s_1, e_1)$
- Requested reservation: $[s_2, e_2)$

The two segments **overlap (conflict)** if and only if:

$$s_1 < e_2 \quad \text{AND} \quad s_2 < e_1$$

Equivalently, they are **compatible (non-overlapping)** if and only if:

$$e_1 \le s_2 \quad \text{OR} \quad e_2 \le s_1$$

Equivalently in leg-set terms, they conflict if and only if they share at least one atomic leg:

$$\text{Legs}(s_1, e_1) \cap \text{Legs}(s_2, e_2) \neq \emptyset$$

### 4.2 Atomic Leg Occupancy Invariant (Strongest Domain Guarantee)
For every combination of `(Trip, SeatNumber, LegIndex)` where `1 ≤ LegIndex ≤ N - 1`:

> **Invariant (`INV-SEAT-01`):** At most **one** `CONFIRMED` booking may occupy a given `(Trip, SeatNumber, LegIndex)` at any point in time.

This leg-level invariant is mathematically equivalent to the half-open interval overlap test, and it gives the future Architecture/Data Modeling stage a rock-solid foundation for enforcing zero double-booking (`NFR-CONC-01`).

### 4.3 Worked Overlap Truth Table
Using route `Dhaka (1) → Bhairab (2) → Cumilla (3) → Chattogram (4)` where **Seat 12** is already `CONFIRMED` for **`Dhaka → Cumilla` `[1, 3)`** (occupying `Leg 1` and `Leg 2`):

| Requested Segment | Interval $[s_2, e_2)$ | Traversed Legs | Overlap Test (`1 < e2 && s2 < 3`) | Seat 12 Status | Why |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `Dhaka → Bhairab` | `[1, 2)` | `{1}` | `1 < 2 && 1 < 3` → **True** | **Booked (Conflict)** | Shares `Leg 1` |
| `Bhairab → Cumilla` | `[2, 3)` | `{2}` | `1 < 3 && 2 < 3` → **True** | **Booked (Conflict)** | Shares `Leg 2` |
| `Dhaka → Cumilla` | `[1, 3)` | `{1, 2}` | `1 < 3 && 1 < 3` → **True** | **Booked (Conflict)** | Identical segment (`Leg 1, 2`) |
| `Dhaka → Chattogram` | `[1, 4)` | `{1, 2, 3}` | `1 < 4 && 1 < 3` → **True** | **Booked (Conflict)** | Superset (`Leg 1, 2` conflict) |
| `Bhairab → Chattogram` | `[2, 4)` | `{2, 3}` | `1 < 4 && 2 < 3` → **True** | **Booked (Conflict)** | Partial overlap on `Leg 2` |
| `Cumilla → Chattogram` | `[3, 4)` | `{3}` | `1 < 4 && 3 < 3` → **False** | **Available** | Boundary touch at Stop 3; passenger 1 alights at Cumilla, passenger 2 boards at Cumilla |

### 4.4 Multi-Passenger Reuse of a Single Seat (Visual Timeline)
A single seat (`Seat 12`) can be validly booked up to $N - 1$ times on the same Trip if segments are disjoint:

```text
Stop:   1 (Dhaka) ─────── 2 (Bhairab) ─────── 3 (Cumilla) ─────── 4 (Chattogram)
Seat 12: [=== Passenger A: [1,2) ===][=== Passenger B: [2,3) ===][=== Passenger C: [3,4) ===]
```

- **Search `Dhaka → Bhairab` `[1,2)`:** Seat 12 is **Booked** (by A).
- **Search `Bhairab → Chattogram` `[2,4)`:** Seat 12 is **Booked** (by B and C).
- If only A (`[1,2)`) and C (`[3,4)`) exist:
  - **Search `Bhairab → Cumilla` `[2,3)`:** Seat 12 is **Available**!
  - **Search `Dhaka → Chattogram` `[1,4)`:** Seat 12 is **Booked** (conflicts with A and C).

### 4.5 Multi-Seat Booking Atomicity & Unheld Pending Window
- **All-or-Nothing Multi-Seat Rule (`BR-ALLOC-01`):** When a booking requests multiple seats (e.g., Seats `14, 15, 16`) for segment `[s, e)`, **every** requested seat must be free across **every** leg in `[s, e)`. If even one seat conflicts on one leg, the entire booking fails atomically—no partial confirmation is allowed.
- **No Pre-Payment Temporary Seat Holds in MVP (`AMB-02` Deferred):**
  - `PENDING` online bookings do **not** block seats from appearing `Available` to other users.
  - Only `CONFIRMED` bookings occupy seats in availability queries and conflict enforcement.
  - **Concurrency Protection (`NFR-CONC-01`):** Seat conflict verification and seat claiming happen atomically when confirming a booking (either at SSLCommerz server-side validation for online bookings or immediately on Operator submission for counter bookings).
  - **Known Tradeoff (Documented):** If User A and User B both initiate SSLCommerz Sandbox checkout for Seat 12 on overlapping segments simultaneously, whichever confirmation commits first wins (`CONFIRMED`), and the second confirmation is atomically rejected (`FAILED` with conflict reason) so **zero double-booking** occurs.

### Business Rules (`BR-ALLOC`)
- **BR-ALLOC-01:** Multi-seat bookings are strictly all-or-nothing across all selected seats and all legs in `[originStopOrder, destinationStopOrder)`.
- **BR-ALLOC-02:** Only `CONFIRMED` bookings occupy seat inventory in MVP; `PENDING` and `FAILED` bookings never occupy seats.
- **BR-ALLOC-03:** Seat availability count shown in trip search equals the count of seats $n \in \{1..\text{seatCapacity}\}$ that have zero overlapping `CONFIRMED` bookings for `[originStopOrder, destinationStopOrder)`.
- **BR-ALLOC-04:** A booking cannot request duplicate seat numbers within the same order (e.g., `[12, 12]`) or seat numbers outside `1..trip.seatCapacity`.

---

## 5. Fare Calculation (`AMB-01-A`)

Approved decision **AMB-01-A** defines a clean **cumulative per-leg fare model**:

- Each consecutive leg $k \to (k+1)$ on a route has an Admin-configured positive fare $F_k > 0$ (in **BDT / ৳**).
- The per-seat fare for journey segment $[s, e)$ is:

$$\text{UnitSegmentFare}(s, e) = \sum_{k=s}^{e-1} F_k$$

- The total booking fare for $M$ selected seats (`M ≥ 1`) is:

$$\text{TotalBookingFare}(s, e, M) = M \times \text{UnitSegmentFare}(s, e)$$

### Worked Example
Given `Dhaka (1) → Bhairab (2) → Cumilla (3) → Chattogram (4)` with leg fares:
- `Leg 1 (Dhaka → Bhairab)`: `200 BDT`
- `Leg 2 (Bhairab → Cumilla)`: `150 BDT`
- `Leg 3 (Cumilla → Chattogram)`: `250 BDT`

Then:
- `Dhaka → Cumilla` `[1, 3)` for 1 seat = `200 + 150 = 350 BDT`
- `Bhairab → Chattogram` `[2, 4)` for 3 seats = `3 × (150 + 250) = 1,200 BDT`
- `Dhaka → Chattogram` `[1, 4)` for 2 seats = `2 × (200 + 150 + 250) = 1,200 BDT`

### Business Rules (`BR-FARE`)
- **BR-FARE-01:** All fare calculations are performed exclusively on the server; client-submitted fare totals are never trusted (`NFR-SEC-02`).
- **BR-FARE-02:** Every consecutive leg fare must be strictly greater than zero (`F_k > 0`).
- **BR-FARE-03:** A booking captures and freezes its `unitFare` and `totalFare` at booking creation/confirmation time so future Admin fare updates never alter historical receipts or e-tickets.
- **BR-FARE-04:** No discounts, promo codes, class surcharges, taxes, or convenience fees are applied in MVP (`CON-02`, `CON-03`).

---

## 6. Booking Lifecycle

The domain supports **two booking channels** with clean, minimal state transitions:

1. **Online Channel (`ONLINE` — Passenger via SSLCommerz Sandbox)**
2. **Counter Channel (`COUNTER` — Operator via Instant `COUNTER_CASH`)**

### Lifecycle State Diagram
```mermaid
stateDiagram-v2
    [*] --> PENDING : Passenger initiates online checkout\n(pre-check passes, SSLCommerz session created)
    PENDING --> CONFIRMED : SSLCommerz Validation API succeeds\nAND atomic seat-overlap check passes\n(PNR issued, email triggered)
    PENDING --> FAILED : SSLCommerz fail/cancel callback\nOR validation fails\nOR atomic seat conflict at confirmation

    [*] --> CONFIRMED : Operator submits counter booking (COUNTER_CASH)\nAND atomic seat-overlap check passes\n(PNR issued, optional email triggered)

    CONFIRMED --> [*] : Terminal state (No cancel / No refund)
    FAILED --> [*] : Terminal state (No seats occupied)
```

### State Definitions
| State | Meaning | Occupies Seats? | Has Valid PNR? | Terminal? |
| :--- | :--- | :---: | :---: | :---: |
| **`PENDING`** | Online booking created prior to SSLCommerz Sandbox completion. | No (`AMB-02` deferred) | No | No |
| **`CONFIRMED`** | Payment verified (SSLCommerz Sandbox or Counter Cash) and seats atomically claimed. | **Yes** | **Yes** | **Yes** |
| **`FAILED`** | Gateway payment failed/cancelled, validation failed, or seat was claimed by another booking before confirmation committed. | No | No | **Yes** |

### Lifecycle Rules (`BR-LIFE`)
- **BR-LIFE-01 (Online Creation):** Creating a `PENDING` online booking requires at least 1 valid, currently unconfirmed seat for `[s, e)` and generates a unique gateway transaction reference (`tran_id`).
- **BR-LIFE-02 (Online Confirmation Gate):** An online booking transitions `PENDING → CONFIRMED` **only** after server-side confirmation via the **SSLCommerz Order Validation API** (verifying status, `tran_id`, amount, and `BDT` currency) **and** passing the atomic seat-overlap check (`FR-PAY-02`, `FR-BKG-04`).
- **BR-LIFE-03 (Idempotent Confirmation):** Receiving duplicate SSLCommerz IPN/redirect callbacks for an already `CONFIRMED` or `FAILED` booking must be a no-op that preserves the existing PNR and avoids duplicate confirmation emails (`FR-PAY-04`).
- **BR-LIFE-04 (Counter Immediate Confirmation):** An Operator counter booking skips `PENDING` and SSLCommerz entirely—if all selected seats pass the atomic overlap check, it commits directly as `CONFIRMED` with `PAYMENT_METHOD = COUNTER_CASH`, recording the issuing Operator (`FR-OPR-03`). If any seat conflicts, no booking is persisted.
- **BR-LIFE-05 (Decoupled Email Notification):** Upon entering `CONFIRMED`, confirmation email dispatch runs as a non-blocking/isolated step: email status transitions to `SENT`, `FAILED`, or `SKIPPED` (counter booking with no email provided), never rolling back a `CONFIRMED` booking (`NFR-REL-01`, `FR-TKT-04`).
- **BR-LIFE-06 (Abandoned `PENDING` Records):** Because `PENDING` bookings do not lock seats in MVP, uncompleted gateway sessions that never trigger a fail/cancel callback remain harmless `PENDING` audit records (never valid tickets and never blocking availability).

---

## 7. Cancellation & Refunds

Per approved constraint **CON-04**:
- **No Cancellations:** Once a booking reaches `CONFIRMED`, neither Passengers, Operators, nor Admins can cancel, modify, reschedule, or partially release seats.
- **No Refunds:** No refund workflow, refund state, or gateway refund API integration exists in MVP.
- **Pre-Purchase Disclosure:** The checkout summary must explicitly warn the buyer before payment that all ticket purchases are final (`FR-BKG-05`).
- **Non-Confirmed Attempts:** Aborting or failing at the SSLCommerz Sandbox gateway is **not** a cancellation of a ticket—it merely transitions an unconfirmed `PENDING` attempt to `FAILED` with zero seat impact.
- **Documented Sandbox Edge Case (`AMB-02` Tradeoff — Next Iteration):** If a rare concurrent payment race causes a paid SSLCommerz Sandbox transaction to collide with an already-confirmed seat, the system preserves seat integrity by marking the second booking `FAILED` with `manualRefundRequired = true` and logging gateway references (`tran_id`, `val_id`) for manual refund handling. Both pre-payment temporary seat holds (e.g., 10-minute lock) and automated refund processing are deferred to the next iteration.

### Business Rules (`BR-CANC`)
- **BR-CANC-01:** `CONFIRMED` is strictly immutable with respect to journey, seats, and status (no `CANCELLED` or `REFUNDED` state exists in MVP).

---

## 8. Passenger & Counter Customer Rules

### Online Passenger Rules (`BR-PAX`)
- **BR-PAX-01 (Guest Browsing, Authenticated Booking):** Unauthenticated `Guest` users may search trips and inspect live seat availability on the `1–100` grid, but must authenticate as a `Passenger` before initiating checkout (`AMB-04-A`).
- **BR-PAX-02 (Minimal Account Identity):** Passenger registration requires only **Name, unique Email, and Password** (`AMB-06-A`).
- **BR-PAX-03 (No Per-Person Ticket Limit):** A Passenger may select any number of available seats (up to all remaining seats on the segment) in a single booking and may place unlimited separate bookings (`CON-05`).
- **BR-PAX-04 (Profile-Linked Ownership):** Online bookings store the booking Passenger's profile name and email as the ticket holder; no per-seat individual passenger names, ages, or NIDs are collected (`6A`, `CON-10`).
- **BR-PAX-05 (Private Ticket Visibility):** Passengers can view only their own bookings and e-tickets (`FR-TKT-02`).

### Walk-In Counter Customer Rules (`BR-CTR`)
- **BR-CTR-01 (Walk-In Identity):** For Operator counter bookings (`AMB-07-A`), the Operator enters the walk-in customer's **Name (required)** and **Email (optional)**—no Passenger account registration is required for the walk-in buyer.
- **BR-CTR-02 (Email Delivery for Counter Tickets):** If an optional email is supplied on a counter booking, the system sends the standard booking confirmation e-ticket email; otherwise, email status is recorded as `SKIPPED` and the Operator can display/print the PNR confirmation directly.
- **BR-CTR-03 (Read-Only Ticket Verification):** Any confirmed PNR (from either `ONLINE` or `COUNTER` channel) can be verified read-only by an Operator (`FR-OPR-01`, `AMB-09`).

---

## 9. Domain Assumptions (`DA`)

| ID | Assumption | Rationale |
| :--- | :--- | :--- |
| **DA-01** | **Unique PNR Scope:** Each booking (which may contain 1 to 100 seats on a single Trip and segment) produces **one PNR** listing all booked seat numbers for that transaction. | Standard Bangladesh Railway / e-ticketing convention: one PNR per booking transaction covering all seats purchased together. |
| **DA-02** | **Single Segment per Booking:** One booking transaction covers exactly one Trip and one `(origin, destination)` segment (a passenger wanting two different trips or two different segments places two bookings). | Keeps cart, fare calculation, PNR display, and overlap logic clean and simple (`CON-02`). |
| **DA-03** | **All Stops Serve Both Boarding and Alighting:** Except Stop `1` (boarding only) and Stop `N` (alighting only), every intermediate stop on a route allows both boarding and alighting. | Standard multi-stop passenger rail behavior (`2B`). |
| **DA-04** | **Seat Numbers Remain Stable for a Trip:** Seats on a Trip are numbered `1..seatCapacity` without gaps or custom seat labels (e.g., no `A1/B2` coach prefixes in MVP). | Matches the flat single-class `1–100` requirement (`CON-03`). |
| **DA-05** | **Bangladesh Timezone Baseline:** Operational travel dates and stop times are presented in Bangladesh Standard Time (`Asia/Dhaka`, `UTC+6`) to match Bangladesh Railway conventions (`A2`). | Prevents UTC date-boundary mismatches for early-morning/late-night Bangladesh departures (confirm in `UD-03`). |

---

## 10. Unresolved Domain Decisions (`UD`)

These subtle domain questions surfaced during analysis and are intentionally left open rather than assumed. Resolving them (or accepting the suggested defaults) will directly inform Stage 4 (Architecture & Data Modeling):

| ID | Domain Question | Impact | Suggested Simple Default |
| :--- | :--- | :--- | :--- |
| **UD-01** | **Route/Fare Edits vs. Already-Scheduled Trips:** If an Admin later modifies a Route's stops or leg fares, should existing scheduled Trips keep a snapshot of the stops/fares they were created with, or dynamically reflect Route edits? | Editing stops on a Route shared by booked Trips would corrupt stop order indices and segment calculations! | **Snapshot per Trip** (or lock Route stop-structure edits once any Trip uses that Route; leg fares copied onto each Trip). |
| **UD-02** | **Multiple Trips per Train per Day:** Can the same Train be scheduled on multiple Trips on the same calendar date (e.g., morning `Dhaka → Chattogram` and afternoon `Chattogram → Dhaka`)? | Determines uniqueness rules on `(train, date)` vs. `(train, route, departureTime)`. | **Allow multiple trips per train per date** (as long as departure timestamps/routes are distinct), since real trains run Up & Down trips. |
| **UD-03** | **Overnight Journeys & Timezone:** Should all stop times support overnight journeys crossing midnight (stored as full timestamps in `Asia/Dhaka`), and should `travelDate` search match the **boarding stop's** local date? | Affects search accuracy for night trains (e.g., train leaves Dhaka at 23:30 on Dec 1, arrives Bhairab at 00:45 on Dec 2). | Store full stop timestamps (`Asia/Dhaka`) and match search `travelDate` against the **boarding stop's** local date. |
| **UD-04** | **Integer BDT Fares:** Should all leg fares be whole integers in BDT (e.g., `200`, `150` — no decimals/paisa)? | Eliminates floating-point rounding bugs in fare sums and SSLCommerz amount checks. | **Whole integer BDT** (`≥ 1`). |
| **UD-05** | **Seat Grid Visual Arrangement:** How should seats `1..seatCapacity` be arranged in the UI (`10×10` numeric grid vs. `2+2` train-aisle rows of 4)? | Purely UX/presentation, zero impact on seat numbers `1..100`. | **`2+2` aisle rows** (4 seats per row, up to 25 rows for 100 seats) — feels like a train while staying trivially generated from `1..N`. |
| **UD-06** | **Deactivating a Booked Trip (`INACTIVE`):** We know deleting a Trip with confirmed bookings is blocked (`FR-ADM-06`). Should Admins still be allowed to set a booked Trip to `INACTIVE` to halt *new* bookings while keeping existing confirmed tickets valid and verifiable? | Clarifies Admin operational control without violating no-cancel (`CON-04`). | **Yes** — `INACTIVE` hides the Trip from new searches/bookings while preserving all existing `CONFIRMED` tickets and Operator manifest access. |
