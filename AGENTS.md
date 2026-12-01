# AGENTS.md

Educational railway ticket booking app: Next.js client + Express API, deployed as two independent Vercel projects with MongoDB Atlas, Better Auth, and SSLCommerz Sandbox.

## Workspace

- There is **no root `package.json`** or shared workspace. Install, run, and verify separately in `client/` and `server/`.
- `client/` is Next.js 15 App Router, React 19, Tailwind CSS v4. `server/` is Express 5, ESM TypeScript, Mongoose, Better Auth, Vitest.
- Vercel: `client/` and `server/` are separate projects. `server/api/index.ts` is the serverless entrypoint; `server/src/index.ts` is only the local listener.
- The repo is mostly scaffolding: feature directories are `.gitkeep` placeholders. Do not assume implementations exist because a spec document describes them.

## Commands

Run from `server/`:

```bash
npm install
npm run dev            # tsx watch on :4000
npm run typecheck
npm test               # vitest run
npm test -- src/tests/unit/foo.test.ts   # single test file
npm run init-indexes   # must run before transaction traffic
npm run seed
npm run build
```

Run from `client/`:

```bash
npm install
npm run dev            # next dev on :3000
npm run typecheck
npm run lint
npm run build
```

- No client test suite or checked-in ESLint config yet; `typecheck` is the reliable client check.
- Server compiled output currently does **not** match `npm start`: `tsconfig.json` has `rootDir: "."`, so `tsc` emits `dist/src/index.js` and `dist/api/index.js`, while `start` runs `dist/index.js`. Emitted ESM also keeps extensionless imports (`./app`), which Node ESM cannot resolve. `tsx` dev works; fix build/start before relying on `node dist/...`.

## Architecture Rules

- Browser code must call same-origin `/api/*`; `client/next.config.ts` rewrites it to `${SERVER_API_URL}/api/*`. Do not call the server URL directly from the browser or bypass this proxy—it is what keeps Better Auth cookies same-origin on `*.vercel.app`.
- Next.js Server Components that call `SERVER_API_URL` directly must forward the incoming `Cookie` header.
- SSLCommerz callbacks go directly to `SERVER_URL/api/payments/sslcommerz/*`, never through the client proxy, and redirect back to `CLIENT_URL` with `303`.
- Mount Better Auth at `/api/auth/*splat` **before** `express.json()` / `express.urlencoded()`. `server/src/app.ts` currently mounts body parsers first; change the order when adding the auth handler or auth POSTs can hang.
- Public signup must force `role: "passenger"`. Roles are only `passenger`, `operator`, `admin`; Admins create/ban Operators through Better Auth's admin plugin.
- API envelopes: single success `{ data }`; lists `{ data, pagination }`; errors `{ error: { code, message, details? } }`. Canonical status/code mapping is in `docs/06-api-design.md` §1.3.
- `docs/06-api-design.md` and `docs/openapi.yaml` are the API contract. There is no codegen; update both when changing behavior.

## Domain Invariants

- All money is **integer BDT**; never use floating-point fares or amounts.
- Times are UTC `Date` instants representing Asia/Dhaka wall-clock times. Trip boarding stops also store `departureLocalDate` (`YYYY-MM-DD`); search matches this date, not UTC date slices.
- A journey segment is `[originStopOrder, destinationStopOrder)`, and `legIndex` equals the `fromStopOrder` of the atomic leg.
- Only `CONFIRMED` bookings occupy seats. Confirmation atomically inserts one `seatLegAllocations` row per `(tripId, seatNumber, legIndex)` inside a MongoDB transaction; the compound unique index produces `E11000` for overlapping claims.
- No pre-payment seat holds, no cancellation, no refund API. A validated payment that loses the seat race becomes `FAILED` with `payment.manualRefundRequired = true`, preserving `tranId` / `valId`.
- One booking covers one trip and one segment, may contain many seats, and produces one PNR. Do not add a per-person cap.
- Trips embed immutable snapshots of train/route stops/fares; editing master data must not mutate existing trips. Bookings embed frozen customer/journey/pricing snapshots.

## Data and Environment

- MongoDB must be an Atlas replica set; transactions fail on standalone local `mongod`. Pre-create collections and indexes with `npm run init-indexes` before bookings/payments.
- Cache the Mongo client on `globalThis` with a small pool (serverless); never make external SSLCommerz/email calls inside a DB transaction.
- Email is decoupled from confirmation: send after commit and keep failures from rolling back a confirmed booking. Use `EMAIL_PROVIDER=console` locally.
- `server/.env` and `client/.env.local` are independent. Never put database, auth, or payment secrets in `client/`. Key names are documented in the two `.env.example` files.

## Source of Truth

- `docs/04-architecture.md` — architecture, payment/email flow, deployment strategy.
- `docs/05-database-design.md` — collections, indexes, transaction mechanics.
- `docs/06-api-design.md` + `docs/openapi.yaml` — endpoints and contracts.
- `docs/07-use-cases-acceptance-criteria.md`, `docs/08-product-backlog.md`, `docs/09-sprint-milestone-plan.md`, `docs/10-execution-timeline.md` — requirement IDs, acceptance criteria, task IDs, risks.
- Actual server folders are `src/{config,domain,lib,middleware,models,modules,scripts,tests}`. `docs/04` §2.1 mentions `routes/` and `services/`, but the scaffold uses `src/modules/<feature>`; add code to the existing module directories rather than creating a parallel layout.
