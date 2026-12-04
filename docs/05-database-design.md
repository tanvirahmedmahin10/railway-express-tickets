# 05 — MongoDB Database Design (Mongoose Data Model)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Proposed Database Design (Stage 5 — Ready for Approval)  
**Inputs:** [02-requirements.md](./02-requirements.md), [03-domain-analysis.md](./03-domain-analysis.md), [04-architecture.md](./04-architecture.md) (`ARCH-A1`, `ARCH-A5`, `ARCH-A6`)  
**Database Platform:** MongoDB Atlas (Replica Set with Multi-Document ACID Transactions) accessed via Mongoose sharing the native `MongoClient` with Better Auth's `mongodbAdapter`.  
**Scope Boundary:** Pure data model specification—no Mongoose implementation code or migration scripts are included in this document.

---

## 1. Mandatory Domain & Conflict Rules Reflected in Schema

| Rule / Decision | How the MongoDB Data Model Enforces It |
| :--- | :--- |
| **Trip Snapshots (`ARCH-A1` / `UD-01`)** | Every `trips` document embeds complete snapshots of `trainSnapshot`, `routeSnapshot`, ordered `stops[]`, and `legs[]` (fares) at creation time. Future edits to `routes` or `trains` never corrupt existing scheduled trips or bookings. |
| **Multiple Trips per Train per Day (`UD-02`)** | No unique constraint on `(trainId, serviceDate)`. Uniqueness is placed on `(trainId, departureAt)`, allowing Up/Down or morning/evening runs for the same train on the same day. |
| **`Asia/Dhaka` Timestamp Semantics (`UD-03`)** | All timestamps are persisted as canonical UTC `Date` instants representing exact `Asia/Dhaka` (`UTC+6`) wall-clock times. Each boarding stop also stores `departureLocalDate` (`"YYYY-MM-DD"` in `Asia/Dhaka`) so overnight journeys match searches against the **boarding stop's** local date without timezone drift. |
| **Integer BDT Fares (`UD-04`)** | Every leg fare (`fareBdt`), unit fare (`unitFareBdt`), total fare (`totalFareBdt`), and validated payment amount (`validatedAmountBdt`) is strictly an integer `>= 1` in BDT (no floating-point decimals). |
| **`2+2` Seat Layout (`UD-05`)** | `trains` and `trips.trainSnapshot` explicitly store `seatLayout` (`pattern: "2+2"`, `columnsPerRow: 4`, `aisleAfterColumn: 2`) alongside `seatCapacity` (`1..100`, single flat class). |
| **`INACTIVE` Trains & Trips Allowed on Booked Trips (`UD-06`)** | Marking a `Train` or `Trip` as `INACTIVE` is always permitted even when `CONFIRMED` bookings exist. `INACTIVE` trains cannot be assigned to *new* trips, and `INACTIVE` trips are excluded from *new* searches/bookings, while existing trips and confirmed tickets remain valid and verifiable via embedded snapshots. |
| **Zero Double-Booking (`NFR-CONC-01`, `INV-SEAT-01`)** | Enforced at the MongoDB engine level via a dedicated `seatLegAllocations` collection with a compound unique index `{ tripId: 1, seatNumber: 1, legIndex: 1 }` written inside a multi-document ACID transaction. |
| **Payment Conflict Policy (`ARCH-A6`)** | No pre-payment seat holds and no automated gateway refunds. If a validated SSLCommerz Sandbox payment loses a concurrent seat-leg race (`E11000`), the transaction aborts and the booking transitions to `FAILED` with `payment.manualRefundRequired = true`, preserving `payment.tranId` and `payment.valId` for manual reconciliation. |

---

## 2. Entity-Relationship & Collection Diagram

```mermaid
erDiagram
    user {
        ObjectId _id PK
        string name
        string email UK
        string role "passenger | operator | admin"
        boolean banned "Better Auth admin plugin"
        date createdAt
    }

    session {
        ObjectId _id PK
        ObjectId userId FK
        string token UK
        date expiresAt
    }

    stations {
        ObjectId _id PK
        string name
        string code UK
        string status "ACTIVE | INACTIVE"
        date createdAt
    }

    trains {
        ObjectId _id PK
        string name
        string code UK
        int seatCapacity "1..100"
        object seatLayout "2+2 config"
        string status "ACTIVE | INACTIVE"
    }

    routes {
        ObjectId _id PK
        string name
        string code UK
        array stops "Embedded ordered stops 1..N"
        array legs "Embedded leg fares 1..N-1"
        string status "ACTIVE | INACTIVE"
    }

    trips {
        ObjectId _id PK
        string tripCode UK
        ObjectId trainId FK
        ObjectId routeId FK
        object trainSnapshot "Embedded capacity & 2+2"
        object routeSnapshot "Embedded route meta"
        array stops "Embedded snapshot + Asia/Dhaka times"
        array legs "Embedded snapshot integer BDT fares"
        string serviceDate "YYYY-MM-DD Asia/Dhaka"
        date departureAt
        date arrivalAt
        string status "SCHEDULED | INACTIVE"
    }

    bookings {
        ObjectId _id PK
        string pnr UK "Partial unique: non-null CONFIRMED only"
        string channel "ONLINE | COUNTER"
        string status "PENDING | CONFIRMED | FAILED"
        ObjectId tripId FK
        ObjectId passengerUserId FK "Nullable for COUNTER"
        ObjectId issuedByOperatorId FK "Nullable for ONLINE"
        object customer "Embedded name & email snapshot"
        object journey "Embedded segmentKey & trip snapshot"
        array seatNumbers "Sorted unique ints 1..100"
        int seatCount
        object pricing "Embedded integer BDT snapshot"
        object payment "SSLCommerz tranId, valId & manualRefundRequired"
        object emailNotification "SENT | FAILED | SKIPPED"
        date confirmedAt
    }

    seatLegAllocations {
        ObjectId _id PK
        ObjectId tripId FK
        int seatNumber "1..100"
        int legIndex "1..N-1"
        ObjectId bookingId FK
        string pnr
        string segmentKey "Deterministic origin-dest key"
        int originStopOrder
        int destinationStopOrder
        date createdAt
    }

    user ||--o{ session : "authenticates via"
    user ||--o{ bookings : "books online (passengerUserId)"
    user ||--o{ bookings : "issues counter (issuedByOperatorId)"
    stations ||--o{ routes : "referenced in stops[]"
    trains ||--o{ trips : "lineage reference (trainId)"
    routes ||--o{ trips : "template lineage (routeId)"
    trips ||--o{ bookings : "has bookings"
    trips ||--o{ seatLegAllocations : "owns seat-leg inventory"
    bookings ||--o{ seatLegAllocations : "claims confirmed legs"
```

---

## 3. References vs. Embedded Documents Strategy

MongoDB rewards intentional decisions between **embedding** (fast single-document reads, immutable historical snapshots) and **referencing** (independent lifecycles, bounded document size, engine-level unique indexing).

| Relationship | Strategy | Rationale |
| :--- | :---: | :--- |
| **`routes` → `stops[]` and `legs[]`** | **Embedded** (with `stationId` reference inside each stop) | A railway route has a small, bounded stop count (typically 2–20 stops) that is always read together as an ordered sequence. Embedding avoids multi-collection joins while `stationId` preserves master linkage. |
| **`trips` → `trainSnapshot`, `routeSnapshot`, `stops[]`, `legs[]`** | **Embedded Snapshots** (plus `trainId` & `routeId` lineage references) | Mandatory `ARCH-A1` / `UD-01` & `INACTIVE` Train rule: guarantees that editing a Route's stops/fares or deactivating a Train never corrupts scheduled Trips, stop orders, or already-booked tickets. |
| **`bookings` → `customer`, `journey`, `pricing`, `payment`, `emailNotification`** | **Embedded Subdocuments** | Each booking owns exactly one receipt/payment/email lifecycle. Embedding makes e-ticket rendering (`FR-TKT-02`) and Operator PNR verification (`FR-OPR-01`) a single indexed lookup, and freezes historical ticket details (`FR-AUTH-05`, `BR-FARE-03`). |
| **`trips` → `bookings`** | **Referenced** (`bookings.tripId`) | A Trip can accumulate hundreds of booking attempts (`CONFIRMED`, `PENDING`, `FAILED`) across segments. Keeping `bookings` in its own collection prevents unbounded `Trip` document growth and allows independent Passenger history and PNR queries. |
| **`trips` & `bookings` → `seatLegAllocations`** | **Separate Referenced Collection** (`tripId`, `bookingId`) | **Mandatory for Concurrency (`NFR-CONC-01`):** MongoDB cannot enforce cross-document uniqueness across array elements inside `bookings`. A dedicated flat collection lets a single compound unique index `{ tripId: 1, seatNumber: 1, legIndex: 1 }` atomically block overlapping seat claims across concurrent serverless requests. |
| **`bookings` → `user`** | **Referenced** (`passengerUserId`, `issuedByOperatorId`) + **Embedded `customer` snapshot** | Links cleanly to Better Auth's `user` collection for access control (`FR-TKT-02`) and Operator auditing (`FR-OPR-03`), while keeping printed ticket names immutable if a user edits their profile later. |

---

## 4. Collection Schemas, Field Types & Validation Rules

### 4.1 Better Auth Managed Collections (`user`, `session`, `account`, `verification`)

Owned by Better Auth's `mongodbAdapter` + `admin` plugin in the same MongoDB database (`ARCH-A5`). Application Mongoose schemas **do not redefine or mutate** Better Auth's internal auth tables directly except through Better Auth APIs and read-only lookups.

- **`user` (Relevant Fields):**
  - `_id`: `ObjectId` (primary key)
  - `name`: `String` (required, trimmed, 2–100 chars)
  - `email`: `String` (required, lowercase, unique)
  - `role`: `String` enum (`"passenger"` | `"operator"` | `"admin"`, default `"passenger"`)
  - `banned`: `Boolean` (default `false`; set `true` by Admin to disable an Operator immediately per `FR-AUTH-04`)
  - `banReason`: `String | null`
  - `createdAt`, `updatedAt`: `Date`
- **`session`, `account`, `verification`:** Standard Better Auth collections managing `scrypt` credential records and `HttpOnly` DB-backed sessions.

---

### 4.2 `stations` Collection

Master registry of railway stations (`FR-ADM-01`).

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `name` | `String` | Required, trimmed, `2–80` chars (e.g., `"Dhaka Kamalapur"`). |
| `code` | `String` | Required, trimmed, uppercase, regex `^[A-Z0-9]{2,10}$` (e.g., `"DHK"`), **unique**. |
| `city` | `String \| null` | Optional, trimmed, max `60` chars. |
| `status` | `String` | Required enum: `"ACTIVE"` \| `"INACTIVE"`, default `"ACTIVE"`. |
| `createdAt` | `Date` | Auto-managed UTC timestamp. |
| `updatedAt` | `Date` | Auto-managed UTC timestamp. |

---

### 4.3 `trains` Collection

Master registry of train identities and flat single-class seat configurations (`FR-ADM-02`, `CON-03`, `UD-05`).

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `name` | `String` | Required, trimmed, `2–80` chars (e.g., `"Suborna Express"`). |
| `code` | `String` | Required, trimmed, uppercase, regex `^[A-Z0-9-]{2,20}$` (e.g., `"701"`), **unique**. |
| `seatCapacity` | `Number (Int)` | Required integer, `min: 1`, `max: 100` (`CON-03`; no seat classes). |
| `seatLayout` | `Object` | Required embedded layout config (MVP fixed to `2+2`): |
| `seatLayout.pattern` | `String` | Required enum: `"2+2"`, default `"2+2"`. |
| `seatLayout.columnsPerRow` | `Number (Int)` | Required integer, fixed `4`. |
| `seatLayout.aisleAfterColumn` | `Number (Int)` | Required integer, fixed `2` (seats `1,2` \| aisle \| `3,4` per row; up to 25 rows). |
| `status` | `String` | Required enum: `"ACTIVE"` \| `"INACTIVE"`, default `"ACTIVE"`. May be set to `"INACTIVE"` even if existing booked Trips reference this train (blocks *new* trip creation only). |
| `createdBy` | `Object` | Required creator snapshot, written by the API from the authenticated session. |
| `createdBy.userId` | `String` | Required Better Auth `user.id` of the creator. Operators are scoped to `{ "createdBy.userId": self }` for read/update/delete; Admins are not scoped. |
| `createdBy.name` | `String` | Required display-name snapshot at creation time. |
| `createdBy.email` | `String` | Required email snapshot at creation time. |
| `createdBy.role` | `String` | Required role snapshot at creation time (`"operator"` \| `"admin"`). |
| `createdAt`, `updatedAt` | `Date` | Auto-managed UTC timestamps. |

---

### 4.4 `routes` Collection

Reusable directional multi-stop route templates (`FR-ADM-03`, `FR-ADM-05`, `AMB-01-A`).

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `name` | `String` | Required, trimmed, `3–120` chars (e.g., `"Dhaka to Chattogram (Up)"`). |
| `code` | `String` | Required, trimmed, uppercase, regex `^[A-Z0-9-]{3,30}$`, **unique** (e.g., `"DHK-CGP-UP"`). |
| `status` | `String` | Required enum: `"ACTIVE"` \| `"INACTIVE"`, default `"ACTIVE"`. |
| `stops` | `Array<Object>` | Required, `length >= 2`. Must have contiguous `stopOrder = 1..N` and zero duplicate `stationId` values within the route. |
| `stops[].stopOrder` | `Number (Int)` | Required integer `1..N`, strictly increasing by `+1`. |
| `stops[].stationId` | `ObjectId` | Required reference to `stations._id`. |
| `stops[].stationCode` | `String` | Required uppercase station code snapshot. |
| `stops[].stationName` | `String` | Required station name snapshot. |
| `legs` | `Array<Object>` | Required, exact length `stops.length - 1`. Represents atomic consecutive legs `k → k+1`. |
| `legs[].legIndex` | `Number (Int)` | Required integer `1..(N-1)`, strictly equal to `fromStopOrder`. |
| `legs[].fromStopOrder` | `Number (Int)` | Required integer `k` (`1 <= k < N`). |
| `legs[].toStopOrder` | `Number (Int)` | Required integer `k + 1`. |
| `legs[].fromStationId` | `ObjectId` | Required, must match `stops[k-1].stationId`. |
| `legs[].toStationId` | `ObjectId` | Required, must match `stops[k].stationId`. |
| `legs[].fareBdt` | `Number (Int)` | Required positive integer `>= 1` BDT (`UD-04`, `BR-FARE-02`). |
| `createdAt`, `updatedAt` | `Date` | Auto-managed UTC timestamps. |

---

### 4.5 `trips` Collection

Concrete dated train runs with **embedded immutable snapshots** of train config, route stops, `Asia/Dhaka` stop schedule timestamps, and integer BDT leg fares (`FR-ADM-04`, `ARCH-A1`).

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `tripCode` | `String` | Required, uppercase, **unique** (e.g., `"701-20261205-01"`). Supports multiple trips per train per day (`UD-02`). |
| `trainId` | `ObjectId` | Required reference to `trains._id` (lineage only; Train may later become `INACTIVE` without affecting this Trip). |
| `routeId` | `ObjectId` | Required reference to `routes._id` (template lineage only). |
| `trainSnapshot` | `Object` | Required frozen train config snapshot copied at Trip creation: |
| `trainSnapshot.name` | `String` | Required train name. |
| `trainSnapshot.code` | `String` | Required train code. |
| `trainSnapshot.seatCapacity` | `Number (Int)` | Required integer `1..100`. Cannot be lowered below the highest confirmed `seatNumber` on this Trip (`FR-ADM-06`). |
| `trainSnapshot.seatLayout` | `Object` | Required `{ pattern: "2+2", columnsPerRow: 4, aisleAfterColumn: 2 }`. |
| `routeSnapshot` | `Object` | Required frozen `{ name, code }` copied from `routes`. |
| `stops` | `Array<Object>` | Required, `length >= 2`, contiguous `stopOrder = 1..N`, no duplicate `stationId`. |
| `stops[].stopOrder` | `Number (Int)` | Required integer `1..N`. |
| `stops[].stationId` | `ObjectId` | Required reference to `stations._id`. |
| `stops[].stationCode` | `String` | Required station code snapshot. |
| `stops[].stationName` | `String` | Required station name snapshot. |
| `stops[].arrivalTime` | `Date \| null` | `null` for `stopOrder === 1`; required UTC `Date` (exact `Asia/Dhaka` instant) for `stopOrder >= 2`. |
| `stops[].departureTime` | `Date \| null` | `null` for `stopOrder === N`; required UTC `Date` (exact `Asia/Dhaka` instant) for `stopOrder < N`. |
| `stops[].departureLocalDate` | `String \| null` | `null` for `stopOrder === N`; required `"YYYY-MM-DD"` derived in `Asia/Dhaka` (`UTC+6`) from `departureTime` for `stopOrder < N`. Enables overnight-safe search by boarding date (`UD-03`). |
| `legs` | `Array<Object>` | Required, exact length `stops.length - 1`. Frozen snapshot of leg fares copied from `routes.legs` (optionally overridden at trip creation). |
| `legs[].legIndex` | `Number (Int)` | Required integer `1..(N-1)` matching `fromStopOrder`. |
| `legs[].fromStopOrder` | `Number (Int)` | Required integer `k`. |
| `legs[].toStopOrder` | `Number (Int)` | Required integer `k + 1`. |
| `legs[].fromStationId` | `ObjectId` | Required, matches `stops[k-1].stationId`. |
| `legs[].toStationId` | `ObjectId` | Required, matches `stops[k].stationId`. |
| `legs[].fareBdt` | `Number (Int)` | Required positive integer `>= 1` BDT (`UD-04`). |
| `serviceDate` | `String` | Required `"YYYY-MM-DD"` in `Asia/Dhaka` equal to `stops[0].departureLocalDate` (Admin grouping/display). |
| `departureAt` | `Date` | Required UTC `Date`, equal to `stops[0].departureTime`. |
| `arrivalAt` | `Date` | Required UTC `Date`, equal to `stops[N-1].arrivalTime`. Must satisfy `arrivalAt > departureAt`. |
| `status` | `String` | Required enum: `"SCHEDULED"` \| `"INACTIVE"`, default `"SCHEDULED"`. Setting a booked Trip to `"INACTIVE"` is allowed (`UD-06`). |
| `createdAt`, `updatedAt` | `Date` | Auto-managed UTC timestamps. |

**Timestamp Monotonicity Validation (`BR-CORE-04`):**
- For every intermediate stop $i \in \{2 \dots N-1\}$: `stops[i].arrivalTime <= stops[i].departureTime`.
- For every consecutive leg $k \in \{1 \dots N-1\}$: `stops[k].departureTime < stops[k+1].arrivalTime`.

---

### 4.6 `bookings` Collection

Stores online (`SSLCOMMERZ_SANDBOX`) and counter (`COUNTER_CASH`) bookings, deterministic journey metadata, frozen BDT pricing, payment reconciliation state (including `manualRefundRequired`), and email delivery status.

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `pnr` | `String \| null` | `null` while `PENDING` or `FAILED`; required unique uppercase alphanumeric string (e.g., `"BRX-7K9P2M"`) strictly when `status === "CONFIRMED"`. Enforced by a **partial unique index**. |
| `channel` | `String` | Required enum: `"ONLINE"` \| `"COUNTER"`. |
| `status` | `String` | Required enum: `"PENDING"` \| `"CONFIRMED"` \| `"FAILED"`. (`CONFIRMED` and `FAILED` are terminal states — `BR-CANC-01`.) |
| `tripId` | `ObjectId` | Required reference to `trips._id`. |
| `passengerUserId` | `ObjectId \| null` | Required when `channel === "ONLINE"` (references Better Auth `user._id`); `null` when `channel === "COUNTER"`. |
| `issuedByOperatorId` | `ObjectId \| null` | Required when `channel === "COUNTER"` (references Better Auth `user._id`); `null` when `channel === "ONLINE"`. |
| `customer` | `Object` | Required immutable buyer snapshot: |
| `customer.name` | `String` | Required, trimmed, `2–100` chars. |
| `customer.email` | `String \| null` | Required valid email for `ONLINE`; optional valid email or `null` for `COUNTER` (`AMB-07-A`). |
| `journey` | `Object` | Required deterministic journey segment & trip snapshot: |
| `journey.segmentKey` | `String` | Required canonical segment ID `"<originStopOrder>-<destinationStopOrder>"` (e.g., `"1-3"`). |
| `journey.tripSegmentKey` | `String` | Required composite deterministic ID `"<tripId>:<originStopOrder>-<destinationStopOrder>"`. |
| `journey.trainName` | `String` | Required snapshot from `trip.trainSnapshot.name`. |
| `journey.trainCode` | `String` | Required snapshot from `trip.trainSnapshot.code`. |
| `journey.originStationId` | `ObjectId` | Required. |
| `journey.originStationCode` | `String` | Required. |
| `journey.originStationName` | `String` | Required. |
| `journey.originStopOrder` | `Number (Int)` | Required integer `>= 1`. |
| `journey.destinationStationId` | `ObjectId` | Required. |
| `journey.destinationStationCode` | `String` | Required. |
| `journey.destinationStationName` | `String` | Required. |
| `journey.destinationStopOrder` | `Number (Int)` | Required integer `> originStopOrder`. |
| `journey.legIndexes` | `Array<Int>` | Required contiguous integer array `[originStopOrder .. destinationStopOrder - 1]`. |
| `journey.boardingAt` | `Date` | Required UTC `Date` (`Asia/Dhaka` instant of origin stop departure). |
| `journey.alightingAt` | `Date` | Required UTC `Date` (`Asia/Dhaka` instant of destination stop arrival). |
| `journey.boardingLocalDate` | `String` | Required `"YYYY-MM-DD"` in `Asia/Dhaka`. |
| `seatNumbers` | `Array<Int>` | Required, `length >= 1`, strictly unique integers sorted ascending, each `1 <= seat <= trip.trainSnapshot.seatCapacity <= 100`. No per-person limit (`CON-05`). |
| `seatCount` | `Number (Int)` | Required integer `>= 1`, must equal `seatNumbers.length`. |
| `pricing` | `Object` | Required frozen integer BDT fare snapshot (`BR-FARE-03`, `UD-04`): |
| `pricing.currency` | `String` | Required literal `"BDT"`. |
| `pricing.unitFareBdt` | `Number (Int)` | Required integer `>= 1` (sum of `trip.legs` for `journey.legIndexes`). |
| `pricing.totalFareBdt` | `Number (Int)` | Required integer, strictly equal to `seatCount * unitFareBdt`. |
| `payment` | `Object` | Required payment & conflict-reconciliation subdocument (`ARCH-A6`): |
| `payment.method` | `String` | Required enum: `"SSLCOMMERZ_SANDBOX"` \| `"COUNTER_CASH"`. |
| `payment.status` | `String` | Required enum: `"INITIATED"` \| `"VALIDATED"` \| `"PAID_COUNTER"` \| `"GATEWAY_FAILED"` \| `"GATEWAY_CANCELLED"` \| `"VALIDATION_FAILED"` \| `"CONFLICT_PAID_NEEDS_REFUND"`. |
| `payment.tranId` | `String \| null` | Required unique string for `ONLINE` (enforced via partial unique index); `null` for `COUNTER`. **Always preserved on conflict.** |
| `payment.valId` | `String \| null` | Populated from SSLCommerz callback & Validation API; **always preserved even when booking becomes `FAILED` due to seat conflict (`ARCH-A6`).** |
| `payment.bankTranId` | `String \| null` | Optional SSLCommerz bank transaction reference for reconciliation. |
| `payment.cardType` | `String \| null` | Optional SSLCommerz payment instrument label (e.g., `"BKASH-BKash"`). |
| `payment.validatedAmountBdt` | `Number (Int) \| null` | Verified integer BDT amount returned by SSLCommerz Validation API. |
| `payment.paidAt` | `Date \| null` | UTC timestamp of verified payment. |
| `payment.failureReason` | `String \| null` | Structured reason code when `status === "FAILED"` (e.g., `"SEAT_ALREADY_BOOKED"`, `"GATEWAY_FAILED"`, `"GATEWAY_CANCELLED"`, `"AMOUNT_MISMATCH"`). |
| `payment.manualRefundRequired` | `Boolean` | Required, default `false`. Set to **`true`** strictly when SSLCommerz validated payment succeeded but atomic `seatLegAllocations` write failed with `E11000`. |
| `payment.manualRefundNotes` | `String \| null` | Optional reconciliation note (e.g., conflicting seat/leg summary captured automatically on conflict). |
| `emailNotification` | `Object` | Required decoupled email audit subdocument (`FR-TKT-04`, `NFR-REL-01`): |
| `emailNotification.status` | `String` | Required enum: `"PENDING"` \| `"SENT"` \| `"FAILED"` \| `"SKIPPED"`. |
| `emailNotification.provider` | `String \| null` | `"brevo"` \| `"smtp"` \| `"resend"` \| `"console"` \| `null`. |
| `emailNotification.recipient` | `String \| null` | Target email address if applicable. |
| `emailNotification.sentAt` | `Date \| null` | UTC timestamp when email succeeded. |
| `emailNotification.errorMessage` | `String \| null` | Truncated provider error string if `FAILED` (never includes API keys). |
| `confirmedAt` | `Date \| null` | UTC timestamp set strictly when `status === "CONFIRMED"`. |
| `createdAt`, `updatedAt` | `Date` | Auto-managed UTC timestamps. |

---

### 4.7 `seatLegAllocations` Collection (Critical Concurrency Collection)

Materializes domain invariant **`INV-SEAT-01`**: *at most one `CONFIRMED` booking may occupy any `(tripId, seatNumber, legIndex)`*.

| Field | Type | Validation & Constraints |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated primary key. |
| `tripId` | `ObjectId` | Required reference to `trips._id`. |
| `seatNumber` | `Number (Int)` | Required integer `1..100` (must be `<= trip.trainSnapshot.seatCapacity`). |
| `legIndex` | `Number (Int)` | Required integer `1..(N-1)` representing atomic leg `stopOrder = legIndex → legIndex + 1`. |
| `bookingId` | `ObjectId` | Required reference to the owning `CONFIRMED` document in `bookings._id`. |
| `pnr` | `String` | Required confirmed PNR (denormalized for fast Operator trip manifest inspection). |
| `segmentKey` | `String` | Required canonical segment ID of the owning booking (e.g., `"1-3"`). |
| `originStopOrder` | `Number (Int)` | Required integer `<= legIndex`. |
| `destinationStopOrder` | `Number (Int)` | Required integer `> legIndex`. |
| `createdAt` | `Date` | Required UTC timestamp. |

---

## 5. Deterministic Journey Segment Identifiers & Seat-Leg Allocation Mechanics

### 5.1 Deterministic Identifier Specification

Because a Trip embeds a frozen, contiguous `stops[]` array (`stopOrder = 1..N`), every atomic leg and passenger journey segment has a **100% deterministic, canonical identifier**:

| Identifier | Deterministic Formula | Example (`Dhaka(1) → Bhairab(2) → Cumilla(3) → Chattogram(4)`) | Purpose |
| :--- | :--- | :--- | :--- |
| **Atomic Leg Index (`legIndex`)** | Integer $k \in \{1 \dots N-1\}$ representing `stopOrder k → k+1` | `1` (`Dhaka→Bhairab`), `2` (`Bhairab→Cumilla`), `3` (`Cumilla→Chattogram`) | Component of the unique concurrency key in `seatLegAllocations`. |
| **Journey Segment Key (`segmentKey`)** | `"<originStopOrder>-<destinationStopOrder>"` where $1 \le s < e \le N$ | `"1-3"` (`Dhaka → Cumilla`), `"3-4"` (`Cumilla → Chattogram`) | Canonical segment label stored on `bookings` & `seatLegAllocations` for display, auditing, and manifest grouping. |
| **Composite Trip-Segment Key (`tripSegmentKey`)** | `"<tripId>:<originStopOrder>-<destinationStopOrder>"` | `"674f...a1:1-3"` | Globally unique deterministic reference to a specific journey segment on a specific Trip. |
| **Expanded Leg Set (`legIndexes`)** | Contiguous integer list $[s, s+1, \dots, e-1]$ | `"1-3"` → `[1, 2]`; `"2-4"` → `[2, 3]`; `"3-4"` → `[3]` | Exact list of `legIndex` rows written to `seatLegAllocations` per selected seat. |
| **Atomic Allocation Tuple** | `(tripId, seatNumber, legIndex)` | `(tripT, 12, 1)` and `(tripT, 12, 2)` | Enforced globally unique by MongoDB compound unique index! |

### 5.2 How Overlapping & Non-Overlapping Journeys Behave

Suppose `Trip T` runs `Dhaka (1) → Bhairab (2) → Cumilla (3) → Chattogram (4)` and **Booking A** (`CONFIRMED`) claims **Seat 12** for `Dhaka → Cumilla` (`segmentKey: "1-3"`, `legIndexes: [1, 2]`):

- **Documents in `seatLegAllocations`:**
  1. `{ tripId: T, seatNumber: 12, legIndex: 1, bookingId: A, segmentKey: "1-3" }`
  2. `{ tripId: T, seatNumber: 12, legIndex: 2, bookingId: A, segmentKey: "1-3" }`

Now evaluate three incoming requests for **Seat 12** on `Trip T`:
1. **Non-Overlapping — Booking B (`Cumilla → Chattogram`, `segmentKey: "3-4"`, `legIndexes: [3]`):**
   - Attempts to insert `{ tripId: T, seatNumber: 12, legIndex: 3 }`.
   - Unique key `(T, 12, 3)` does **not** exist → **Commit succeeds!** Seat 12 is cleanly reused after Cumilla.
2. **Partial Overlap — Booking C (`Bhairab → Chattogram`, `segmentKey: "2-4"`, `legIndexes: [2, 3]`):**
   - Attempts to insert `(T, 12, 2)` and `(T, 12, 3)`.
   - Unique index rejects `(T, 12, 2)` with **`E11000 duplicate key error`** → Transaction **aborts atomically** (neither leg `2` nor leg `3` is persisted).
3. **Multi-Seat All-or-Nothing — Booking D (`Dhaka → Bhairab`, `legIndexes: [1]`, Seats `[11, 12]`):**
   - Attempts to insert `(T, 11, 1)` and `(T, 12, 1)` inside one transaction.
   - `(T, 11, 1)` succeeds in-transaction, `(T, 12, 1)` throws **`E11000`** → Transaction **rolls back `(T, 11, 1)`** too! Zero partial seat claims (`BR-ALLOC-01`).

### 5.3 Live Availability Query Pattern
To compute the interactive `1..seatCapacity` seat grid for `Trip T` and requested segment `[reqStart, reqEnd)`:
1. Query `seatLegAllocations` with filter: `tripId = T`, `legIndex >= reqStart`, `legIndex < reqEnd`.
2. Project `seatNumber` only (index-covered scan via `{ tripId: 1, legIndex: 1, seatNumber: 1 }`).
3. Deduplicate into `occupiedSeatSet`.
4. Every integer `n` in `1..trip.trainSnapshot.seatCapacity` is marked **`BOOKED`** if `n ∈ occupiedSeatSet`, else **`AVAILABLE`**.
- **Scale bound:** Because `seatCapacity <= 100` and routes have few legs, a single trip has at most a few hundred `seatLegAllocations` documents—availability queries are consistently sub-millisecond!

---

## 6. Indexes & Unique Constraints

All indexes **must be pre-created before production traffic** via an initialization script (`scripts/init-indexes`), because MongoDB transactions cannot implicitly create new collections or indexes at runtime (`ARCH-A5`).

### 6.1 Complete Index Specification

| Collection | Index Key Specification | Options | Purpose & Performance Explanation |
| :--- | :--- | :--- | :--- |
| **`seatLegAllocations`** | `{ tripId: 1, seatNumber: 1, legIndex: 1 }` | **`unique: true`** | **Primary Concurrency Guard (`INV-SEAT-01`, `NFR-CONC-01`).** Makes overlapping confirmed allocations on the same trip & seat physically impossible across all concurrent Vercel functions. |
| **`seatLegAllocations`** | `{ tripId: 1, legIndex: 1, seatNumber: 1 }` | standard | **Covered Availability Query Index.** Optimizes `tripId = T AND legIndex >= s AND legIndex < e` returning only `seatNumber` without touching collection documents (powers both search availability counts and the `1–100` seat grid). |
| **`seatLegAllocations`** | `{ bookingId: 1 }` | standard | Fast lookup of all seat-leg rows belonging to a specific booking for verification/auditing. |
| **`bookings`** | `{ pnr: 1 }` | **`unique: true`**, `partialFilterExpression: { pnr: { $type: "string" } }` | Enforces globally unique PNRs across all `CONFIRMED` bookings while permitting unlimited `PENDING`/`FAILED` bookings with `pnr: null`. Powers `O(log n)` Operator PNR verification (`FR-OPR-01`). |
| **`bookings`** | `{ "payment.tranId": 1 }` | **`unique: true`**, `partialFilterExpression: { "payment.tranId": { $type: "string" } }` | Prevents duplicate SSLCommerz transaction IDs while permitting unlimited `COUNTER_CASH` bookings with `tranId: null`. Powers `O(log n)` SSLCommerz callback & IPN lookup (`FR-PAY-02`, `FR-PAY-04`). |
| **`bookings`** | `{ passengerUserId: 1, createdAt: -1 }` | `partialFilterExpression: { passengerUserId: { $exists: true, $type: "objectId" } }` | Powers Passenger booking history sorted newest-first (`FR-TKT-02`) without indexing walk-in counter bookings. |
| **`bookings`** | `{ tripId: 1, status: 1, createdAt: 1 }` | standard | Powers Operator trip passenger manifest (`FR-OPR-02`), Admin capacity/deletion guards (`FR-ADM-06`), and trip occupancy metrics (`FR-ADM-07`). |
| **`bookings`** | `{ "payment.manualRefundRequired": 1, createdAt: -1 }` | `partialFilterExpression: { "payment.manualRefundRequired": true }` | **Tiny Sparse Reconciliation Index (`ARCH-A6`).** Indexes *only* the rare concurrent-payment conflict bookings needing manual refund—gives Admins instant visibility to `tranId` and `valId` without bloating index RAM. |
| **`bookings`** | `{ status: 1, confirmedAt: -1 }` | standard | Powers Admin overview dashboard totals for `CONFIRMED` bookings and BDT volume (`FR-ADM-07`). |
| **`trips`** | `{ tripCode: 1 }` | **`unique: true`** | Unique operational Trip identifier. |
| **`trips`** | `{ trainId: 1, departureAt: 1 }` | **`unique: true`** | Allows **multiple trips per train per day** (`UD-02`) while preventing scheduling the exact same train at the exact same departure timestamp twice. |
| **`trips`** | `{ status: 1, "stops.stationId": 1, "stops.departureLocalDate": 1 }` | multikey | **Primary Public Trip Search Index (`FR-SRC-01`, `UD-03`).** Rapidly narrows `SCHEDULED` trips containing the requested boarding station on the exact `Asia/Dhaka` boarding date, even for overnight trains; application logic then verifies `originStopOrder < destinationStopOrder`. |
| **`trips`** | `{ serviceDate: 1, status: 1 }` | standard | Powers Admin trip schedule listing and Operator daily trip selector. |
| **`stations`** | `{ code: 1 }` | **`unique: true`** | Guarantees unique uppercase station short codes (`FR-ADM-01`). |
| **`stations`** | `{ status: 1, name: 1 }` | standard | Fast alphabetical dropdown population for active stations in search/admin forms. |
| **`trains`** | `{ code: 1 }` | **`unique: true`** | Guarantees unique train codes/numbers (`FR-ADM-02`). |
| **`trains`** | `{ "createdBy.userId": 1, createdAt: -1 }` | standard | Powers the operator-scoped train list (only records created by the signed-in operator) sorted newest-first. |
| **`routes`** | `{ code: 1 }` | **`unique: true`** | Guarantees unique route template codes (`FR-ADM-03`). |
| **`routes`** | `{ "stops.stationId": 1 }` | multikey | Fast referential-integrity check before allowing Admin to delete a Station (`FR-ADM-01`). |

---

## 7. Transaction Boundaries & Atomic Operations

Because MongoDB Atlas runs as a replica set, we use **strictly scoped, short-lived multi-document ACID transactions** (`readConcern: "snapshot"`, `writeConcern: "majority"`, with automatic retry on MongoDB `TransientTransactionError` / `WriteConflict`) ONLY where atomicity across `bookings` and `seatLegAllocations` is required. **External HTTP calls (SSLCommerz API, Email API) MUST NEVER execute inside a MongoDB transaction** (to avoid holding locks or exceeding Vercel's 10s serverless limit).

### Atomic Confirmation & Conflict Resolution Flow

```mermaid
flowchart LR
    Start["SSLCommerz Callback / IPN (tranId, valId)"] --> ExtVal["Step 1 (Outside TX): Call SSLCommerz Order Validation API"]
    ExtVal --> ValidCheck{"Valid & Amount/BDT Match?"}
    ValidCheck -- "No" --> MarkValFail["Update PENDING -> FAILED (VALIDATION_FAILED, manualRefundRequired=false)"]
    ValidCheck -- "Yes" --> TxStart["Step 2: Start MongoDB ACID Transaction"]

    subgraph MongoTX["Atomic MongoDB Transaction Boundary"]
        Idem["Read booking by tranId: If already CONFIRMED or FAILED -> Idempotent Exit"]
        InsertLegs["Insert M x L docs into seatLegAllocations (UNIQUE: tripId + seatNumber + legIndex)"]
        UpdateConf["Update booking -> CONFIRMED, assign unique PNR, store valId & paidAt"]
        Idem --> InsertLegs --> UpdateConf
    end

    TxStart --> MongoTX
    MongoTX -- "COMMIT (All legs free)" --> SendEmail["Step 3 (Outside TX): Isolated Email Dispatch -> update emailNotification.status"]
    MongoTX -- "ABORT (E11000 Duplicate Seat-Leg)" --> MarkConflict["Step 3b (Outside TX): Update PENDING -> FAILED, payment.status=CONFLICT_PAID_NEEDS_REFUND, manualRefundRequired=true, preserve tranId & valId"]
```

### Detailed Operation Boundaries

| Operation | Transaction? | Exact Step-by-Step Boundary | Concurrency & Failure Behavior |
| :--- | :---: | :--- | :--- |
| **1. Online Checkout Initiation (`POST /api/bookings/checkout`)** | **No** (single-doc write; no seat hold per `ARCH-A6`) | 1. Load Trip (`status === "SCHEDULED"`), validate `originStopOrder < destinationStopOrder`, validate `seatNumbers` (`1..seatCapacity`, unique).<br>2. Pre-check `seatLegAllocations` for overlaps; if any seat is already confirmed, abort immediately with `409 Conflict`.<br>3. Compute `unitFareBdt` & `totalFareBdt` from `trip.legs[]` (integer BDT).<br>4. Insert `bookings` doc (`status: "PENDING"`, `pnr: null`, unique `payment.tranId`, `payment.manualRefundRequired: false`).<br>5. Call SSLCommerz Session API outside DB and return `gatewayUrl`. | If SSLCommerz init fails, mark the `PENDING` doc `FAILED` (`GATEWAY_INIT_FAILED`). Because no seats are held, abandoned checkouts never block inventory. |
| **2. Online Payment Confirmation (`success` redirect & `ipn`)** | **YES** (multi-doc ACID TX across `bookings` + `seatLegAllocations`) | 1. *(Outside TX)* Load `booking` by `payment.tranId`. If already `CONFIRMED` or `FAILED`, return idempotently (`FR-PAY-04`).<br>2. *(Outside TX)* Call **SSLCommerz Order Validation API** using `valId`; verify `VALID`/`VALIDATED`, `tran_id`, integer `amount === pricing.totalFareBdt`, `currency === "BDT"`.<br>3. *(Inside TX)* Re-read `booking` by `_id`; if `status !== "PENDING"`, abort & return existing state (handles simultaneous `success` + `ipn` race!).<br>4. *(Inside TX)* Build all `seatNumbers × legIndexes` documents and execute `insertMany(..., { ordered: true })` into `seatLegAllocations`.<br>5. *(Inside TX)* Generate unique `pnr` and update `booking` (`status: "CONFIRMED"`, `pnr`, `confirmedAt`, `payment.status: "VALIDATED"`, `payment.valId`, `payment.validatedAmountBdt`, `payment.paidAt`).<br>6. Commit TX.<br>7. *(Outside TX)* Dispatch confirmation email in `try/catch` and update `emailNotification`. | **On `E11000` (Concurrent Payment Race):** TX automatically rolls back all inserted `seatLegAllocations`. Immediately outside TX, execute conditional update (`status: "PENDING"` → `status: "FAILED"`, `payment.status: "CONFLICT_PAID_NEEDS_REFUND"`, `payment.failureReason: "SEAT_ALREADY_BOOKED"`, `payment.manualRefundRequired: true`, **preserving `tranId`, `valId`, `bankTranId`, `validatedAmountBdt`, `paidAt`**).<br>**On MongoDB `WriteConflict`:** Retry TX up to 3 times (`withTransaction`). |
| **3. Online Payment Fail / Cancel Callback** | **No** (conditional single-doc update) | Update `bookings` where `payment.tranId = T` **AND `status = "PENDING"`** → set `status: "FAILED"`, `payment.status: "GATEWAY_FAILED" \| "GATEWAY_CANCELLED"`, `payment.manualRefundRequired: false`. | Guarding on `status = "PENDING"` guarantees a delayed cancel callback can never overwrite an already `CONFIRMED` ticket. |
| **4. Operator Counter Booking (`POST /api/operator/bookings`)** | **YES** (multi-doc ACID TX across `bookings` + `seatLegAllocations`) | 1. Verify Operator active/not banned; load Trip (`status === "SCHEDULED"`), validate segment, seats, and compute server-side integer BDT fare.<br>2. *(Inside TX)* Pre-generate `bookingId` and unique `pnr`, insert all `seatNumbers × legIndexes` rows into `seatLegAllocations`, and insert `bookings` doc directly as `status: "CONFIRMED"`, `channel: "COUNTER"`, `payment.method: "COUNTER_CASH"`, `payment.status: "PAID_COUNTER"`, `issuedByOperatorId`.<br>3. Commit TX.<br>4. *(Outside TX)* If walk-in `customer.email` provided, send confirmation email in `try/catch` and update `emailNotification`; else keep `SKIPPED`. | **On `E11000`:** TX rolls back cleanly—zero booking document and zero seat-leg rows persisted; API returns `409 Conflict` so Operator refreshes seat grid. |
| **5. Decoupled Email Status Update** | **No** (single-doc update outside TX) | Update only `bookings.emailNotification` (`SENT` / `FAILED`, `sentAt`, `errorMessage`) by `bookingId`. | Failure never affects `bookings.status` or `seatLegAllocations` (`NFR-REL-01`). |
| **6. Admin Protected Deletes & Edits** | **No** (pre-check guard + single-doc update) | - **Delete Station:** Allowed only if zero `routes` (`stops.stationId`) and zero `trips` (`stops.stationId`) reference it.<br>- **Delete Trip:** Allowed only if zero `bookings` with `status === "CONFIRMED"` reference `tripId`.<br>- **Lower `trip.trainSnapshot.seatCapacity`:** Allowed only if new capacity `>= max(seatNumber)` in `seatLegAllocations` for that `tripId`.<br>- **Deactivate Train or Trip (`INACTIVE`):** Always allowed—never touches existing confirmed bookings or `seatLegAllocations`. | Preserves referential integrity cleanly in the service layer despite MongoDB having no SQL foreign keys. |

---

## 8. Data Integrity Rules Summary (`DIR`)

1. **DIR-01 (Engine-Enforced Seat Uniqueness):** No application code may ever bypass `seatLegAllocations` when confirming a booking; every confirmed booking of $M$ seats over $L$ legs must own **exactly $M \times L$ documents** in `seatLegAllocations`.
2. **DIR-02 (Terminal State Immutability):** Once a `bookings` document reaches `CONFIRMED`, its `status`, `pnr`, `tripId`, `journey`, `seatNumbers`, `pricing`, and `payment` fields are strictly immutable (`CON-04`, `BR-CANC-01`). Only `emailNotification` may update once post-commit.
3. **DIR-03 (No Orphaned Seat-Leg Allocations):** Because `seatLegAllocations` rows are written strictly inside the same ACID transaction as the `CONFIRMED` booking, no `PENDING` or `FAILED` booking can ever own rows in `seatLegAllocations`.
4. **DIR-04 (Reconciliation Field Preservation):** When a booking fails due to concurrent payment conflict (`manualRefundRequired = true`), `payment.tranId`, `payment.valId`, `payment.validatedAmountBdt`, and `payment.paidAt` must never be cleared or overwritten.
5. **DIR-05 (Integer Money Invariant):** Every monetary field (`fareBdt`, `unitFareBdt`, `totalFareBdt`, `validatedAmountBdt`) must pass integer validation (`Number.isInteger(v) && v >= 1`); SSLCommerz amount comparison parses and verifies exact equality against `pricing.totalFareBdt`.
6. **DIR-06 (Trip Snapshot Isolation):** Runtime search, fare calculation, seat-grid rendering, and PNR verification must read from `trips.trainSnapshot`, `trips.stops[]`, and `trips.legs[]` (and `bookings.journey`)—never joining live `routes` or `trains` to compute fares or stop order! This ensures editing a Route or marking a Train `INACTIVE` never mutates historical or scheduled Trips.
7. **DIR-07 (`Asia/Dhaka` Date Consistency):** On Trip creation, `stops[i].departureLocalDate` and `serviceDate` must be computed deterministically on the server from the stop UTC `Date` using the `Asia/Dhaka` (`UTC+6`) timezone—never trusted from arbitrary client strings.
8. **DIR-08 (Better Auth Boundary Isolation):** Public signup defaults strictly to `role: "passenger"`; Operator creation and account disabling (`banned: true`) occur strictly via Admin-authorized server endpoints calling Better Auth's `admin` plugin APIs.
