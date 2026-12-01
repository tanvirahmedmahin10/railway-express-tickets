# 04 — System Architecture

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

**Document Status:** Approved Architecture Baseline (Stage 4 — Separate Next.js Client & Express Server on Vercel + MongoDB Atlas + Better Auth)  
**Inputs:** [01-project-discovery.md](./01-project-discovery.md), [02-requirements.md](./02-requirements.md), [03-domain-analysis.md](./03-domain-analysis.md)  
**Guiding Constraints:** Simple overall design (`CON-02`), simple Vercel deployment (`CON-08`, `NFR-DEPL-01`), zero double-booking on confirmed multi-stop segment seats (`NFR-CONC-01`, `INV-SEAT-01`), SSLCommerz Sandbox (`AMB-03-B`), confirmation email integration (`CON-07`), MongoDB familiarity & clean client/server separation.

---

## 1. Architectural Overview & Style

We adopt a **Decoupled Two-Tier Web Architecture (Separate Client & Server Deployments on Vercel)** backed by **MongoDB Atlas** and **Better Auth**:

- **Client App (Vercel Project #1):** Dedicated responsive frontend web application (**Next.js App Router + TypeScript + Tailwind CSS**), responsible for UI, Guest/Passenger search, the interactive `1–100` seat grid, e-ticket printing, and Operator/Admin dashboards.
- **Server API (Vercel Project #2):** Dedicated REST API service (**Express + TypeScript** on Vercel Serverless Functions), owning all business logic, Better Auth session & RBAC enforcement, MongoDB Atlas ACID transactions, SSLCommerz Sandbox callbacks/validation, and confirmation email delivery.
- **Same-Origin Cookie Proxy:** The Next.js Client configures `next.config.ts` **rewrites** (`/api/:path*` → `${SERVER_API_URL}/api/:path*`) so browser requests and Better Auth `HttpOnly` cookies remain **same-origin** in both local development and Vercel production, preventing Safari/Chrome third-party cookie blocking across `*.vercel.app` subdomains.
- **Database-Enforced Concurrency (`NFR-CONC-01`):** MongoDB Atlas runs as a replica set, enabling **multi-document ACID transactions** paired with a dedicated **`seatLegAllocations`** collection enforcing a compound unique index on `(tripId, seatNumber, legIndex)`.

### System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Clients (Responsive Web Browser)"]
        Guest["Guest (Search & Seat Map)"]
        Passenger["Passenger (Book & E-Tickets)"]
        Operator["Operator (Verify, Manifest & Counter)"]
        Admin["Admin (Master Data & Operators)"]
    end

    subgraph VercelClient["Vercel Project 1: Client App (Next.js App Router + TS)"]
        SPA["Next.js Frontend UI (Search, 1-100 Seat Grid, Dashboards)"]
        Proxy["Next.js Rewrite Proxy (/api/* -> Server URL)"]
    end

    subgraph VercelServer["Vercel Project 2: Server API (Express + TS Serverless)"]
        subgraph Edge["HTTP & Auth Layer"]
            Auth["Better Auth (/api/auth/* + MongoDB Adapter + Admin Plugin)"]
            RBAC["RBAC & Validation Middleware (Zod + Role/Ban Guard)"]
            RestAPI["REST JSON Routes (/api/trips, /api/bookings, /api/operator, /api/admin)"]
            PayCallbacks["SSLCommerz Callbacks (/api/payments/sslcommerz/*)"]
            Health["Health Check (/api/health)"]
        end

        subgraph Core["Domain & Application Services"]
            SegmentEngine["Segment Overlap & Availability Engine"]
            FareEngine["Cumulative Leg Fare Calculator"]
            BookingSvc["Booking & Atomic Confirmation Service"]
            AdminSvc["Master Data & Schedule Service"]
            PayAdapter["SSLCommerz Sandbox Adapter (fetch)"]
            EmailAdapter["Email Notification Adapter (Decoupled)"]
        end

        MongoPool["Cached MongoClient / Mongoose Pool (globalThis)"]
    end

    subgraph External["Managed & Third-Party Services"]
        DB[("MongoDB Atlas (Replica Set + ACID Transactions)")]
        SSL["SSLCommerz Sandbox (Checkout & Order Validation API)"]
        Email["Email Provider (Brevo / Gmail SMTP / Resend)"]
        Logs["Vercel Runtime Logs (Structured JSON)"]
    end

    Guest --> SPA
    Passenger --> SPA
    Operator --> SPA
    Admin --> SPA

    SPA --> Proxy
    Proxy --> Auth
    Proxy --> RBAC
    RBAC --> RestAPI
    RestAPI --> Core
    PayCallbacks --> BookingSvc

    Auth --> MongoPool
    BookingSvc --> SegmentEngine
    BookingSvc --> FareEngine
    BookingSvc --> PayAdapter
    BookingSvc --> EmailAdapter
    BookingSvc --> MongoPool
    AdminSvc --> MongoPool
    SegmentEngine --> MongoPool
    Health --> MongoPool

    MongoPool --> DB
    PayAdapter --> SSL
    SSL -. "Direct POST success / fail / cancel / ipn" .-> PayCallbacks
    PayCallbacks -. "303 Redirect to Client Ticket/Result Page" .-> SPA
    EmailAdapter --> Email
    VercelServer -. "stdout JSON" .-> Logs
```

---

## 2. Technology Evaluation & Trade-Off Analysis

### 2.1 Frontend & Backend Architecture (Separate Client & Server on Vercel)

**Selected Architecture:** **Separate Client (Next.js App Router + TypeScript + Tailwind CSS)** and **Separate Server (Express + TypeScript on Vercel Serverless Functions)** deployed as **two independent Vercel projects** from a **single repository (`/client` and `/server`)**.

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **Separate Next.js Client + Separate Express (TS) Server on Vercel** | Clean physical separation of UI and API; secrets never touch frontend deployment; first-class Next.js routing, layouts & Vercel optimizations; `next.config.ts` rewrites proxy `/api/*` cleanly in both local dev and Vercel prod; familiar Express REST backend. | Two Vercel projects & two `.env` setups; serverless cold starts & 10s Hobby timeout on Express server; Next.js Server Components calling the backend directly must forward incoming `Cookie` headers (or use client fetches via `/api/*`). | **Selected** |
| **Separate React (Vite) SPA + Separate Express (TS) Server** | Lighter pure SPA build without Next.js SSR/Server Component distinction. | No file-based routing/layouts out of the box; requires separate Vite dev proxy + `vercel.json` rewrite configs. | Evaluated Alternative |
| **Separate Client + Hono (TypeScript) Server on Vercel** | Lighter cold starts and Web Standards `Request`/`Response` API. | Slightly less familiar than Express if team prefers traditional Express middleware patterns. | Evaluated Alternative |
| **Next.js Full-Stack Monolith on Vercel** | Single Vercel project, zero proxy setup, shared types in one app. | Couples frontend and backend into one deployment; user explicitly prefers separate client & server deployments. | Not Selected |
| **Microservices Architecture** | Independent scaling per sub-domain. | Massive over-engineering; complicates atomic seat-leg transactions and violates `CON-02`. | Rejected |

#### Internal Server Modularity (`/server/src`)
- `routes/` — Express routers (`/api/trips`, `/api/bookings`, `/api/payments/sslcommerz`, `/api/operator`, `/api/admin`, `/api/health`) plus Better Auth handler mounted at `/api/auth/*`.
- `middleware/` — Auth session loader (`auth.api.getSession`), RBAC role + active/non-banned guard, Zod input validator, global error handler.
- `domain/` — Pure, framework-free domain logic (`segment-overlap.ts`, `fare-calculator.ts`, `pnr.ts`) with fast unit tests (`NFR-MAINT-01`).
- `services/` — Application use-cases coordinating MongoDB transactions (`booking.service.ts`, `trip-search.service.ts`, `admin.service.ts`, `operator.service.ts`).
- `lib/` — Infrastructure adapters (`mongo.ts`, `auth.ts`, `sslcommerz.ts`, `email.ts`, `logger.ts`).

---

### 2.2 Database (Selected: MongoDB Atlas)

**Selected Database:** **MongoDB Atlas (Free M0+ Replica Set)** using the **official MongoDB Node.js Driver** (shared cleanly with Better Auth's `mongodbAdapter`) or **Mongoose** (sharing the underlying native MongoDB client — see `ARCH-A5`).

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **MongoDB Atlas (Replica Set)** | Team already has prior MongoDB experience; Atlas M0+ supports **multi-document ACID transactions**; embedding Trip `stops[]` and `legFares[]` snapshots directly in `Trip` documents fits `UD-01` cleanly; official Better Auth MongoDB adapter. | No DB-enforced foreign keys (referential checks like blocking station/trip deletion must be enforced in service code); local standalone `mongod` lacks transactions unless run as a replica set (or using an Atlas dev DB); requires global connection caching on Vercel. | **Selected** |
| **PostgreSQL (Neon / Supabase + Prisma)** | Native foreign keys, SQL joins, and composite unique keys out of the box. | Less familiar to the developer compared to MongoDB; adds ORM learning overhead. | Evaluated Alternative |
| **Local SQLite** | Zero external setup locally. | Incompatible with Vercel's ephemeral serverless filesystem (`NFR-DEPL-01`). | Rejected |

#### Mandatory MongoDB Safeguards for Concurrency & Serverless
1. **Atomic Zero-Double-Booking Mechanism (`NFR-CONC-01`, `INV-SEAT-01`):**
   - Maintain a dedicated **`seatLegAllocations`** collection with a **compound unique index** on `{ tripId: 1, seatNumber: 1, legIndex: 1 }` (`unique: true`).
   - Every booking confirmation (SSLCommerz validation or Operator `COUNTER_CASH`) executes inside a **MongoDB multi-document ACID transaction** (`session.withTransaction`):
     - Insert one allocation document for each `(tripId, seatNumber, legIndex)` across all selected seats and legs in `[originStopOrder, destinationStopOrder)`.
     - Update/create the `Booking` document as `CONFIRMED` with a unique PNR.
   - If two concurrent requests target an overlapping seat-leg, MongoDB rejects the second write with duplicate key error **`E11000`** and rolls back the entire transaction—guaranteeing **zero double-booked seats** across concurrent Vercel serverless invocations.
2. **Serverless Connection Pooling on Vercel:**
   - Cache the `MongoClient` promise on `globalThis` across warm serverless invocations.
   - Configure a conservative pool size (e.g., `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`) to stay well within Atlas M0 connection limits.
   - Pre-create collections and unique indexes via a startup/migration script (`scripts/init-indexes.ts`), because MongoDB transactions cannot implicitly create new collections/indexes at runtime.
3. **Service-Layer Referential Integrity:**
   - Admin delete operations (`FR-ADM-01`, `FR-ADM-06`) explicitly query referencing routes/trips/bookings before allowing deletion or capacity reduction.

---

### 2.3 Authentication & Authorization (Selected: Better Auth)

**Selected Auth Solution:** **Better Auth** mounted on the Server API (`/api/auth/*`) using the official **MongoDB adapter (`mongodbAdapter`)**, `emailAndPassword` authentication, and the built-in **`admin` plugin** for 3-role RBAC (`passenger`, `operator`, `admin`) and Operator account management.

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **Better Auth (+ MongoDB Adapter + Admin Plugin)** | Official MongoDB support; built-in `scrypt` password hashing, `HttpOnly` DB-backed sessions, CSRF protection, custom roles (`passenger`, `operator`, `admin`), `admin.createUser` (Admin creates Operators — `FR-AUTH-04`), and `banUser`/`unbanUser` (instant Operator lockout + session revocation); typed `better-auth/react` client. | Requires careful cross-origin cookie setup on `*.vercel.app` (solved via Vercel Rewrite proxy); adds 1 lightweight MongoDB session lookup per authenticated request. | **Selected** |
| **Custom JWT Auth (`bcryptjs` + `jose`)** | Tiny footprint; stateless reads. | More security boilerplate to hand-roll; requires manual DB check for Operator deactivation anyway. | Evaluated Alternative |
| **Managed Auth (Clerk / Supabase Auth)** | Prebuilt hosted UI. | Creates dual-database user sync overhead alongside MongoDB and complicates Admin-created Operator accounts. | Rejected (`CON-02`) |

#### Auth & RBAC Security Controls (`FR-AUTH-01..04`, `NFR-SEC-01`)
- **Public Self-Registration Lock:** Public signup via Better Auth assigns `role = "passenger"` only; client payloads cannot escalate to `operator` or `admin`.
- **Admin-Managed Operators (`FR-AUTH-04`):** Admins create Operator accounts (`role = "operator"`) via Admin API / Better Auth Admin plugin and disable them via `banned = true`, immediately invalidating active Operator sessions.
- **Same-Origin Cookie Reliability (Critical Vercel Safeguard):**
  - Because `*.vercel.app` is on the Public Suffix List, `client.vercel.app` and `server.vercel.app` are treated by browsers as **cross-site**, causing Safari/strict browsers to block `SameSite=None` third-party cookies.
  - **Architectural Solution:** The Next.js Client configures `next.config.ts` rewrites (`/api/:path*` → `${SERVER_API_URL}/api/:path*`). The browser sends all auth and API requests to its own origin, allowing standard **`HttpOnly`, `Secure`, `SameSite=Lax`** cookies to work reliably across every browser with zero CORS preflight issues!
  - Better Auth `trustedOrigins` explicitly includes `CLIENT_URL` and local dev origin (`http://localhost:3000`).

---

### 2.4 API Communication

**Recommendation:** **RESTful JSON API on the Express Server (`/api/*`) + Zod Schema Validation** consumed by the Next.js Client via same-origin `/api/*` (`next.config.ts` rewrites).

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **REST JSON API (Express + Zod)** | Standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409 Conflict`); natively serves Better Auth (`/api/auth/*`) and SSLCommerz `POST` callbacks (`/api/payments/sslcommerz/*`); easy to test with Postman/Vitest. | Requires keeping frontend request/response TypeScript types aligned with server Zod schemas (mitigated via shared types or documented OpenAPI/contract doc). | **Recommended** |
| **tRPC** | End-to-end TypeScript inference. | Extra setup across separate client/server deployments; still requires plain REST routes for Better Auth & SSLCommerz. | Unnecessary Complexity |
| **GraphQL** | Flexible client-driven queries. | Heavy schema/resolver overhead unjustified for a simple railway domain (`CON-02`). | Rejected |

#### API Design Principles
- **Server-Side Authority (`NFR-SEC-02`):** Fares, seat availability, role assignments, and booking confirmation status are computed strictly on the Server API.
- **Consistent Error Envelope:** `{ error: { code, message, details? } }` with clear HTTP status codes (`409` for seat-overlap conflicts).

---

### 2.5 Payment Integration (SSLCommerz Sandbox — Approved `AMB-03-B`)

**Recommendation:** **Direct Server-Side Typed Adapter (`server/src/lib/sslcommerz.ts`) using Native `fetch` against SSLCommerz Sandbox REST APIs**, with shared idempotent confirmation logic across `success` redirect and `ipn` webhook handlers.

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **Direct Typed `fetch` Adapter to SSLCommerz Sandbox** | Minimal footprint (2 HTTP calls: Session Init + Order Validation API); 100% Vercel serverless compatible; full TypeScript types; easy to mock in tests; strict BDT amount & `tran_id` verification. | Must format `application/x-www-form-urlencoded` payload cleanly per SSLCommerz spec. | **Recommended** |
| **Community `sslcommerz-lts` npm Package** | Pre-wrapped helper calls. | Outdated dependencies, weak TypeScript typing, occasional serverless bundling issues. | Rejected |
| **Stripe Test Mode** | Clean developer SDK. | Out of scope per approved decision `AMB-03-B`. | Out of Scope |

#### Online Checkout, Atomic Confirmation & Post-Payment Conflict Flow
Per your confirmed rule (**10-minute temporary seat holds and automated refunds deferred to next iteration**):
1. Passenger buys based on live availability → Server verifies no confirmed overlap, creates a `PENDING` booking with unique `tran_id` and frozen fare snapshot, and initializes an **SSLCommerz Sandbox** session.
2. SSLCommerz callbacks (`success_url`, `fail_url`, `cancel_url`, `ipn_url`) point **directly to the Server Vercel URL** (`https://<server>.vercel.app/api/payments/sslcommerz/*`).
3. On `success` or `ipn`, the server validates `val_id` directly with the **SSLCommerz Order Validation API** (checking `status`, `tran_id`, `amount`, `currency === "BDT"`).
4. Inside a **MongoDB ACID transaction**, the server checks booking status (idempotent exit if already finalized) and attempts to insert the `(tripId, seatNumber, legIndex)` claims into `seatLegAllocations`:
   - **If all seat-legs are free:** Transaction commits (`status = CONFIRMED`, unique `PNR` assigned), confirmation email fires asynchronously/decoupled, and browser receives **`303 See Other`** redirect to `CLIENT_URL/tickets/:pnr`.
   - **If another buyer paid & confirmed an overlapping seat first (`E11000`):** Transaction rolls back (**zero double-booking**), booking is marked **`FAILED`** with `conflictReason = "SEAT_ALREADY_BOOKED"` and `manualRefundRequired = true` (recording `tran_id` & `val_id` for manual refund follow-up; automated refund & 10-min seat holds deferred to next iteration), and browser is redirected (`303`) to `CLIENT_URL/booking-result?status=conflict`.

```mermaid
sequenceDiagram
    actor P as Passenger (Next.js Client)
    participant API as Server API (Vercel Project 2)
    participant DB as MongoDB Atlas (Replica Set)
    participant SSL as SSLCommerz Sandbox
    participant Mail as Email Provider

    P->>API: POST /api/bookings/checkout (via Client /api/* rewrite)
    API->>DB: Verify trip SCHEDULED, compute leg fare, pre-check seatLegAllocations
    API->>DB: Insert PENDING booking (unique tran_id, frozen fare)
    API->>SSL: POST /gwprocess/v4/api.php (store_id, store_passwd, tran_id, amount BDT, server callback URLs)
    SSL-->>API: GatewayPageURL
    API-->>P: 200 { gatewayUrl }
    P->>SSL: Completes mock bKash / Card payment on SSLCommerz Sandbox

    par Direct Redirect Success & Async IPN to Server URL
        SSL->>API: POST /api/payments/sslcommerz/success (tran_id, val_id)
    and
        SSL->>API: POST /api/payments/sslcommerz/ipn (tran_id, val_id)
    end

    API->>SSL: GET /validator/api/validationserverAPI.php (val_id, store_id, store_passwd)
    SSL-->>API: { status: VALID, tran_id, amount, currency: BDT }

    API->>DB: Start MongoDB ACID Transaction
    Note over API,DB: 1. Idempotency check (exit if already CONFIRMED or FAILED)
    Note over API,DB: 2. Verify amount & BDT currency match PENDING booking
    Note over API,DB: 3. Insert seatLegAllocations (UNIQUE: tripId + seatNumber + legIndex)
    Note over API,DB: 4. Update booking -> CONFIRMED + assign unique PNR
    alt All Seat-Legs Free (Commit)
        DB-->>API: Transaction Committed (CONFIRMED + PNR)
        API->>Mail: Send Booking Confirmation Email (isolated try/catch)
        API->>DB: Update emailStatus = SENT or FAILED
        API-->>P: 303 Redirect -> CLIENT_URL/tickets/[pnr]
    else E11000 Duplicate Seat-Leg Conflict (Concurrent Payment Race)
        DB-->>API: Transaction Aborted (Zero Double-Booking)
        API->>DB: Update booking -> FAILED (manualRefundRequired: true, val_id logged)
        API-->>P: 303 Redirect -> CLIENT_URL/booking-result?status=conflict
    end
```

---

### 2.6 Email Integration (Required by `CON-07` / `5A`)

**Recommendation:** **Provider-Abstracted `EmailAdapter` (`server/src/lib/email.ts`)** supporting **Brevo HTTP API / Gmail SMTP (Nodemailer)** (works without a custom domain for multi-email demos) or **Resend HTTP API** (ideal if using a verified custom domain).

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **Brevo Transactional HTTP API / Nodemailer SMTP** | Sends confirmation e-tickets to arbitrary passenger test emails without purchasing a custom domain; free tier available; Brevo HTTP API avoids SMTP overhead on serverless. | Gmail App Password SMTP has stricter daily quotas/spam checks than Brevo HTTP API. | **Recommended (No Custom Domain)** |
| **Resend (HTTP API)** | Ultra-clean serverless HTTP API; 3,000 free emails/month. | Without a verified custom domain, Resend restricts sending to the account owner's own email address. | **Recommended (With Custom Domain)** |
| **AWS SES** | Enterprise scale & low cost. | Heavy sandbox exit & IAM setup for an educational build (`CON-02`). | Rejected |

- **Decoupled Delivery (`NFR-REL-01`, `FR-TKT-04`):** Runs after the MongoDB confirmation transaction commits inside an isolated `try/catch`, updating `emailStatus` (`SENT` | `FAILED` | `SKIPPED`) without ever rolling back a confirmed ticket.

---

### 2.7 File Storage

**Recommendation:** **None (Zero External File/Blob Storage in MVP).**

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **No External Storage (Dynamic HTML E-Tickets + Print CSS)** | Zero extra service/credentials/costs; satisfies `FR-TKT-02` & `FR-TKT-04` cleanly; 100% Vercel serverless compatible. | No stored PDFs or user uploads (explicitly out of scope for MVP). | **Recommended** |
| **Vercel Blob / Cloudflare R2 / AWS S3** | Persistent object storage. | Unnecessary overhead for MVP; reserve for Future Scope if PDF attachments or uploads are added. | Future Scope Only |

---

### 2.8 Logging & Monitoring

**Recommendation:** **Structured JSON Logging (`server/src/lib/logger.ts`) to Vercel Runtime Logs + `GET /api/health` Endpoint** (optional free-tier Sentry later).

| Option | Pros | Cons / Trade-Offs | Verdict |
| :--- | :--- | :--- | :---: |
| **Structured JSON Logger + Vercel Runtime Logs + `/api/health`** | Built into Vercel dashboard for the Server project; zero extra infra; easily tracks `BOOKING_CONFIRMED`, `BOOKING_CONFLICT_MANUAL_REFUND`, `PAYMENT_VALIDATED`, `EMAIL_SEND_FAILED`. | Short free-tier retention on Vercel Hobby plan (sufficient for educational project). | **Recommended** |
| **Sentry (Free Tier)** | Automatic exception grouping & alerts across Client and Server projects. | Extra SDK/account setup; optional enhancement. | Optional |
| **Datadog / ELK / Grafana** | Enterprise observability. | Costly and complex (`CON-02`). | Rejected |

- **PII & Secret Redaction (`NFR-SEC-01`, `NFR-SEC-03`):** Never log passwords, Better Auth session cookies/secrets, `MONGODB_URI`, `SSLCOMMERZ_STORE_PASSWD`, or email API keys.
- **Health Endpoint (`GET /api/health`):** Runs a lightweight MongoDB `ping` command and returns `200 OK` / `503 Service Unavailable`.

---

### 2.9 Deployment & Environment Strategy (2 Vercel Projects)

**Recommendation:** **Single Git Repository containing `/client` and `/server` folders**, connected to **two separate Vercel Projects** (each configured with its respective Root Directory), backed by **MongoDB Atlas**, with **GitHub Actions CI** running lint, typecheck, and unit tests.

| Vercel Project | Root Directory | Responsibilities | Public URL Role |
| :--- | :---: | :--- | :--- |
| **Client Project** | `/client` | Serves Next.js App Router frontend + `next.config.ts` rewrite (`/api/:path*` → `SERVER_API_URL/api/:path*`). | User-facing app URL (`CLIENT_URL`) |
| **Server Project** | `/server` | Runs Express + Better Auth + REST API + SSLCommerz callbacks + MongoDB Atlas transactions. | Backend API & SSLCommerz webhook host (`SERVER_URL`) |

#### Environment Matrix
| Environment | Client Host | Server Host | Database | Payment & Email |
| :--- | :--- | :--- | :--- | :--- |
| **Local Dev** | Next.js (`localhost:3000` with `next.config.ts` rewrite `/api/*` → `:4000`) | Express (`localhost:4000`) | MongoDB Atlas Dev DB *(ensures replica-set transactions work locally!)* | SSLCommerz Sandbox (tunnel/Vercel Preview for async IPN) + Console/Brevo test |
| **Preview (PR)** | Vercel Client Preview | Vercel Server Preview | MongoDB Atlas Dev/Preview DB | SSLCommerz Sandbox + Test Email |
| **Production (Demo)** | Vercel Client Production | Vercel Server Production | MongoDB Atlas Production DB | SSLCommerz Sandbox (`CON-09`) + Brevo/Resend |

#### Required Environment Variables
- **Server Project (`/server/.env`):**
  - `MONGODB_URI` (Atlas replica-set connection string)
  - `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_URL`, `SERVER_URL`
  - `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_LIVE=false`
  - `EMAIL_PROVIDER` (`brevo` | `resend` | `smtp` | `console`), `EMAIL_API_KEY` (or SMTP creds), `EMAIL_FROM`
- **Client Project (`/client/.env`):**
  - `SERVER_API_URL` (Server Vercel URL used by `next.config.ts` server-side rewrites; zero secret keys in Client).

---

## 3. Architecture Decisions & Confirmed Baseline

| ID | Decision / Assumption | Approved Choice | Status |
| :--- | :--- | :--- | :---: |
| **ARCH-A1** | **Domain Defaults (`UD-01`–`UD-06`):** Trip embeds snapshots of route stops/fares (`UD-01`), multiple trips per train per day (`UD-02`), `Asia/Dhaka` full timestamps (`UD-03`), integer BDT fares (`UD-04`), `2+2` seat grid (`UD-05`), `INACTIVE` allowed on booked trips (`UD-06`). | Accepted all 6 defaults from [03-domain-analysis.md](./03-domain-analysis.md#10-unresolved-domain-decisions-ud). | **Confirmed** |
| **ARCH-A2** | **Client Framework (Vercel Project #1):** Frontend framework for separate client deployment. | **Next.js (App Router) + TypeScript + Tailwind CSS** with `next.config.ts` `/api/*` rewrites. | **Confirmed** |
| **ARCH-A3** | **Server Framework (Vercel Project #2):** Node backend framework for separate server deployment. | **Express + TypeScript** on Vercel Serverless Functions. | **Confirmed** |
| **ARCH-A4** | **Repository Layout:** Single repo with `/client` + `/server` folders deployed as 2 Vercel projects. | **Single repo (`/client` + `/server`)** → 2 independent Vercel projects. | **Confirmed** |
| **ARCH-A5** | **MongoDB Layer & Email Provider:** ODM/driver & transactional email provider. | **Mongoose** (sharing native `MongoClient` with Better Auth's `mongodbAdapter`) + **Brevo HTTP API / Gmail SMTP** *(no custom domain required)*. | **Confirmed** |
| **ARCH-A6** | **Concurrent Post-Payment Conflict Policy:** Pre-payment 10-min seat holds (`AMB-02`) and automated gateway refunds are deferred to the next iteration. | Zero double-booking enforced via MongoDB `seatLegAllocations` unique index; losing concurrent payment is marked `FAILED` with `manualRefundRequired = true` and `val_id`/`tran_id` logged for manual refund. | **Confirmed** |
