# 01 — Project Discovery & Product Scope

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Approved Baseline (Stage 1)  
**Target Deployment:** Simple Vercel deployment  
**Guiding Principle:** Overall simple, maintainable full-stack architecture with clear domain boundaries.

---

## 1. Problem & Objectives

### Problem Statement
Manual or fragmented train ticketing makes it difficult to track accurate seat availability across multi-stop journeys, prevent double-booking during concurrent checkouts, issue verifiable tickets, and coordinate daily operations between passengers and railway staff. At the same time, real-world national railway platforms carry heavy institutional complexity (multiple classes, quotas, refund rules, government identity integrations) that is unnecessary for a clean educational build.

### Project Objectives
- Build an end-to-end, Bangladesh Railway–inspired full-stack web application for learning and demonstration.
- Support clean role-based workflows across three user types: **Passenger**, **Operator**, and **Admin**.
- Accurately model **multi-stop routes** with **segment-level seat availability** (up to **100 seats** per scheduled train trip, single flat class).
- Provide an **interactive seat picker** (`1–100`) with concurrency-safe booking and **sandbox payment gateway** integration.
- Deliver automated **booking confirmation e-ticket emails** upon successful booking.
- Keep the overall system simple to develop, test, and deploy on **Vercel**.

---

## 2. Target Users & Roles

Only three user roles exist in the system (Approved Decision **1A**):

| Role | Access Provisioning | Core Responsibilities |
| :--- | :--- | :--- |
| **Passenger** | Self-registration & login | Search train trips between origin and destination stops on a date; inspect live segment-based seat availability on an interactive seat map; pick specific seats (no per-person ticket limit); complete sandbox checkout; view e-tickets & booking history; receive confirmation email. |
| **Operator** | Created/managed by Admin | Look up and verify passenger tickets (by ticket code/PNR); view passenger manifests/lists for scheduled trips; assist with and record counter bookings. |
| **Admin** | Seeded initial Admin / managed by Admin | Manage stations, trains, multi-stop routes, schedules, and fares; create/manage Operator accounts (and view users); monitor overall bookings and system summaries. |

---

## 3. Core Features (Approved Scope)

1. **Authentication & Role-Based Access Control (RBAC)**
   - Account registration and login for `Passenger`.
   - Protected routes and APIs enforced by role (`Passenger`, `Operator`, `Admin`).
2. **Station, Train, Multi-Stop Route & Schedule Management (Admin)**
   - CRUD for stations, trains (capacity up to **100 seats**, single flat class), ordered multi-stop routes (e.g., Dhaka → Bhairab → Cumilla → Chattogram), scheduled trips, and fares.
3. **Multi-Stop Trip Search & Segment-Level Availability (Approved Decision 2B)**
   - Search trips by boarding station (`origin`), alighting station (`destination`), and travel date where `origin` precedes `destination` on the route.
   - Compute available seats specifically for the requested segment (a seat booked for A → B remains available for B → C on the same trip).
4. **Interactive Seat Selection (Approved Decision 3A)**
   - Visual seat grid displaying up to 100 seats per trip with live status (Available / Booked / Selected) for the chosen route segment.
   - No per-person ticket limit (bounded only by available seats for that segment).
   - Booking links directly to the logged-in Passenger's profile rather than collecting separate individual passenger names per seat (Approved Decision **6A**).
5. **Sandbox Payment Checkout (Approved Decision 4B)**
   - Integration with a real sandbox payment gateway (**Stripe Test Mode** or **SSLCommerz Sandbox** — final provider to be selected in the Architecture stage).
   - Final-sale policy: once paid and confirmed, bookings cannot be cancelled or refunded.
6. **E-Ticket Generation & Email Confirmation (Approved Decision 5A)**
   - Generate a unique ticket/booking reference (PNR) upon confirmed payment.
   - Viewable/printable e-ticket in the Passenger's account.
   - Automated **booking confirmation email only** containing journey details, selected seat numbers, total fare, and ticket reference.
7. **Ticket Verification & Counter Operations (Operator)**
   - Search and verify ticket authenticity/status by ticket code/PNR.
   - View trip passenger lists / seat occupancy.
   - Record counter-assisted bookings for walk-in passengers.
8. **Admin Dashboard**
   - Concise operational overview of active trips, bookings, and seat occupancy.

---

## 4. MVP vs. Future Scope

### MVP (Phase 1 — Current Target)
- 3-role authentication and authorization (`Passenger`, `Operator`, `Admin`).
- Admin management of stations, trains (≤ 100 seats, single class), multi-stop routes, schedules, fares, and Operator accounts.
- Passenger search across multi-stop trips with segment-level seat availability.
- Interactive seat picker (`1–100`) with no per-person ticket limit and profile-linked bookings.
- Concurrency-safe booking flow with sandbox payment gateway checkout (Stripe Test Mode or SSLCommerz Sandbox).
- In-app e-ticket view and automated booking confirmation email.
- Operator ticket verification, trip passenger list, and counter booking flow.
- Simple, clean deployment on Vercel.

### Future Scope (Post-MVP — Deferred)
- Multiple seat classes and coach layouts (e.g., Shovon, Snigdha, AC Chair, AC Berth).
- Ticket cancellations, rescheduling, and automated refund workflows.
- Individual passenger details per seat (name, age, NID/passport).
- Auth/account lifecycle emails (email verification, password reset) and SMS notifications.
- QR code scanning app for ticket checkers and downloadable PDF ticket attachments.
- Per-user purchase limits and special passenger quotas.
- Live train tracking, delay alerts, and advanced analytics/reporting.

---

## 5. Constraints & Documented Assumptions

### Hard Constraints (Confirmed)
| # | Constraint |
| :--- | :--- |
| **C1** | Independent educational project — must display a non-official disclaimer and avoid misusing official Bangladesh Railway branding. |
| **C2** | Keep the overall design, UX, and codebase simple and easy to maintain. |
| **C3** | Maximum **100 seats** per train trip; **single flat class** (no seat classes). |
| **C4** | **No cancellations** and **no refunds** — all confirmed tickets are final. |
| **C5** | **No per-person ticket limit** — passengers may book any number of currently available seats. |
| **C6** | Exactly **three roles**: `Passenger`, `Operator`, and `Admin`. |
| **C7** | Email integration required for booking confirmation e-tickets. |
| **C8** | Simple **Vercel** deployment required. |

### Documented Assumptions
| ID | Assumption | Notes / Next-Stage Action |
| :--- | :--- | :--- |
| **A1** | The max 100-seat limit applies **per scheduled train trip** (train + departure date/time), not permanently across all dates. | Confirmed baseline; modeled in data schema. |
| **A2** | Sample stations (e.g., Dhaka, Bhairab, Cumilla, Chattogram, Sylhet, Rajshahi) and currency (**BDT / ৳**) follow Bangladesh conventions; UI language is English. | Educational sample seed data only. |
| **A3** | Concurrency safety is required: two concurrent bookings for overlapping segments on the same seat must never both succeed. | Must be enforced in DB transactions / unique constraints / temporary seat holds during sandbox checkout. |
| **A4** | Only `Passenger` users can self-register; `Operator` and `Admin` accounts are provisioned by an Admin (with an initial seeded Admin). | Prevents unauthorized privilege escalation. |
| **A5** | Because this is an educational project, payments run exclusively in **sandbox/test mode** — no real money is collected. | Exact provider (Stripe Test Mode vs. SSLCommerz Sandbox) to be decided in Architecture. |
| **A6** | Multi-stop segment pricing and temporary seat-hold timeout (while a passenger completes external sandbox payment) must be explicitly defined before implementation. | To be finalized in Stage 2 (Functional Requirements & Business Rules). |
| **A7** | Operator counter bookings need a defined payment handling rule (e.g., marked paid at counter as cash/offline vs. sandbox checkout) and customer contact field (name/email for e-ticket delivery). | To be finalized in Stage 2 (Functional Requirements & Business Rules). |

---

## 6. Out-of-Scope Features

The following are explicitly excluded from the MVP to protect simplicity:
- Ticket cancellations, booking edits/rescheduling, and refund processing.
- Seat classes, multiple coach types, or tiered pricing by class.
- Per-person ticket caps or special quota pools (student, defense, freedom fighter, etc.).
- Official Bangladesh Railway API integration or real NID/government identity verification.
- Production payment processing, real financial settlement, or banking compliance.
- Auth lifecycle emails (email verification / password reset) and SMS notifications.
- Collecting separate per-seat passenger identity records.
- Waitlists, standby queues, or dynamic/surge pricing.
- Real-time GPS train tracking or delay telemetry.
- Native iOS/Android mobile apps (responsive web app only).

---

## 7. Approved Discovery Decisions Log

| Topic | Decision | Summary |
| :--- | :---: | :--- |
| Operator vs. Admin split | **1A** | Admin manages master data (stations, trains, routes, schedules, fares) & Operators; Operator verifies tickets, views trip rosters, and records counter bookings. |
| Route & trip model | **2B** | Multi-stop routes with intermediate boarding/alighting and segment-level seat availability. |
| Seat selection | **3A** | Interactive visual seat picker (`1–100`). |
| Payment integration | **4B** | Real sandbox payment gateway (Stripe Test Mode or SSLCommerz Sandbox — TBD). |
| Email integration scope | **5A** | Booking confirmation e-ticket email only. |
| Passenger details per ticket | **6A** | Bookings linked to the logged-in Passenger's profile (no per-seat individual passenger form). |
