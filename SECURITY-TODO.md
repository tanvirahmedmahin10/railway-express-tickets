# Security TODO

Working tracker for the server-side security review. Fix one item at a time, update the checkbox when the change is verified, and keep the progress table in sync.

- **Last updated:** 2026-12-13
- **Scope:** `api/` Express API, auth/payment/booking/chat routes, deployment config
- **Rule:** one item per change, `npm run typescript` in `api/` after each, and a short live check when authz changes

## Progress

| Status | Count |
|---|---|
| Done | 2 |
| Open | 14 |
| **Total** | **16** |

| ID | Severity | Item | Status |
|---|---|---|---|
| SEC-01 | Critical | Admin-only payment list | Done |
| SEC-02 | Critical | Session-required, ownership-scoped payment init | Done |
| SEC-03 | Critical | Remove/gate all-bookings aggregate | Open |
| SEC-04 | Critical | Harden payment failure/cancel callbacks | Open |
| SEC-05 | High | Scope train booking list to operator ownership | Open |
| SEC-06 | High | Payment init status integrity | Open |
| SEC-07 | High | Chat length cap, rate limit, remove demo routes | Open |
| SEC-08 | High | Rate limiting on custom APIs | Open |
| SEC-09 | Medium | Mongo config from environment | Open |
| SEC-10 | Medium | `confirmPayment` idempotency validates `valId` | Open |
| SEC-11 | Medium | Auth secret validation, email verification, URL env names | Open |
| SEC-12 | Low | Last-admin guard | Open |
| SEC-13 | Low | Security headers and JSON error handler | Open |
| SEC-14 | Low | Stale `require-auth` comment | Open |
| SEC-15 | Low | Fix `api/vercel.json` rewrite | Open |
| SEC-16 | Low | Remove demo availability routes and unused `cors` | Open |

---

## SEC-01 — Admin-only payment list (Critical) — DONE

- [x] `GET /api/v1/payments` requires `requireAuth` + `requireRole("admin")`
- [x] Passenger gets `403`, anonymous gets `401`
- [x] Verified live
- [ ] Optional hardening: return a projection without `providerValidation.valId`

Files: `api/src/modules/payment/payment.route.ts`

## SEC-02 — Session-required, ownership-scoped payment init (Critical) — DONE

- [x] `POST /api/v1/payments/init` requires `requireAuth`
- [x] Passengers can only init payment for their own booking (`passengerUserId` match)
- [x] Non-owned/missing booking returns the same `404` (no id probing)
- [x] Verified live: anonymous `401`, passenger foreign booking `404`
- [x] Contract updated in `docs/06-api-design.md` and `docs/openapi.yaml`

Files: `payment.route.ts`, `payment.controller.ts`, `payment.service.ts`

## SEC-03 — Remove/gate all-bookings aggregate (Critical)

`GET /api/v1/bookings/agg` lets any authenticated passenger read every booking with customer/passenger PII.

- [ ] Confirm nothing in `web/` calls `/bookings/agg`
- [ ] Delete the route and its commented-out pipelines
- [ ] If aggregates are needed later, add an admin-gated `/admin/...` endpoint returning counts, not documents
- [ ] Add authz check: passenger calling the old path gets `404`/`403`

Files: `api/src/modules/bookings/booking.route.ts`

## SEC-04 — Harden payment failure/cancel callbacks (Critical)

`/payments/failure` and `/payments/cancel` trust any `tran_id` and can move another user's `UNPAID` booking to `FAILED`/`CANCELLED`, permanently blocking payment.

- [ ] Require a gateway-verifiable body (`val_id`/`status`) or a signed token in the callback URL
- [ ] Verify with SSLCommerz before transitioning
- [ ] Reject transitions when the booking is already `PAID`
- [ ] Add `Origin`/`Referer` check as defense-in-depth
- [ ] Consider making IPN the only status authority and callbacks redirect-only
- [ ] Test forged `tran_id` does not change status

Files: `api/src/modules/payment/payment.controller.ts`, `payment.service.ts`

## SEC-05 — Scope train booking list to operator ownership (High)

Any operator can read bookings for any train because the service filters only on `train.trainId`.

- [ ] Pass the actor into `listBookingsByTrainId`
- [ ] For `operator`, require `train.createdBy.userId === actor.id`
- [ ] Return `403`/`404` for other operators' trains
- [ ] Test operator A requesting operator B's train

Files: `api/src/modules/bookings/booking.controller.ts`, `booking.service.ts`

## SEC-06 — Payment init status integrity (High)

`payment.service.initiatePayment` does not require `status === "UNPAID"` and overwrites `tranId` on every call.

- [ ] Decide retry semantics for `FAILED`/`CANCELLED` bookings
- [ ] Block init for `PAID` bookings
- [ ] Never overwrite `tranId` once a payment is `PAID`
- [ ] Keep amount sourced from the booking (already correct)

Files: `api/src/modules/payment/payment.service.ts`

## SEC-07 — Chat length cap, rate limit, remove demo routes (High)

Signed-in users can send unlimited, arbitrarily large prompts to paid Gemini calls.

- [ ] Cap `message` length (e.g. 2,000 chars) and return `400`
- [ ] Add per-user rate limit (e.g. 20/min, 200/day) on `POST /chats`
- [ ] Delete `GET /chats/general` and `GET /chats/stream`
- [ ] Fail fast at boot when `GEMINI_API_KEY`/`GEMINI_AI_MODEL` are missing

Files: `api/src/modules/chat/chat.routes.ts`, `api/src/config/env.ts`

## SEC-08 — Rate limiting on custom APIs (High)

Only Better Auth has a built-in limiter; custom routes have none.

- [ ] Add a global IP limiter
- [ ] Add tighter limits for auth-adjacent, `/chats`, and `/payments/*`
- [ ] Set `trust proxy` for Vercel
- [ ] Document the shared-store limitation for multi-instance deploys

Files: `api/src/app.ts`, `api/package.json`

## SEC-09 — Mongo config from environment (Medium)

The Atlas host `railwayDB` name are hardcoded; `MONGODB_URI` from `.env.example` is ignored, so environments can share a database.

- [ ] Read `process.env.MONGODB_URI` and fail at boot when missing
- [ ] Move the database name to `MONGODB_DB_NAME`
- [ ] Update `.env.example` to match the code
- [ ] Give preview deployments a separate database/credential

Files: `api/src/config/db.ts`, `api/src/config/env.ts`, `api/.env.example`

## SEC-10 — `confirmPayment` idempotency validates `valId` (Medium)

An already-`PAID` booking returns `paid: true` before the supplied `valId` is checked.

- [ ] Persist the validating `valId` on first success
- [ ] On the idempotent path, accept only the stored `valId`
- [ ] Otherwise re-run SSLCommerz `validate()` before replying `paid: true`

Files: `api/src/modules/payment/payment.service.ts`

## SEC-11 — Auth secret validation, email verification, URL env names (Medium)

- [ ] Validate `BETTER_AUTH_SECRET` (present, ≥32 chars) at boot
- [ ] Standardize on `CLIENT_URL` / `SERVER_URL`; update code and `.env.example`
- [ ] Enable `requireEmailVerification` once mail is configured (keep off only in dev)
- [ ] Add a production env checklist to the deploy notes

Files: `api/src/lib/auth.ts`, `payment.service.ts`, `payment.controller.ts`, `api/.env.example`

## SEC-12 — Last-admin guard (Low)

An admin can demote the only admin and lock the console.

- [ ] Count remaining admins before a demotion
- [ ] Return `409` when it would leave zero admins
- [ ] Optionally block self-demotion
- [ ] Revoke the target's sessions after a role change

Files: `api/src/modules/admin/admin-user.service.ts`

## SEC-13 — Security headers and JSON error handler (Low)

- [ ] Add `helmet`
- [ ] Disable `x-powered-by`
- [ ] Add a JSON 404 + error handler so malformed bodies don't return an HTML stack trace
- [ ] Keep the existing auth-before-body-parser order

Files: `api/src/app.ts`

## SEC-14 — Stale `require-auth` comment (Low)

The comment says admin routes only need *a* session, but they use `requireRole("admin")`.

- [ ] Update or remove the comment

Files: `api/src/middleware/require-auth.ts`

## SEC-15 — Fix `api/vercel.json` rewrite (Low, deployment)

`/api/(.*)` rewrites to `/api/index.ts`, which does not exist; the entrypoint is `src/server.ts`.

- [ ] Confirm the actual Vercel entrypoint
- [ ] Fix or remove the rewrite
- [ ] Verify a preview deploy

Files: `api/vercel.json`

## SEC-16 — Remove demo availability routes and unused `cors` (Low)

- [ ] Delete `GET /availability` and `GET /availability/events` or move them behind auth
- [ ] Remove the unused `cors` dependency or configure it deliberately

Files: `api/src/modules/availability/availability.route.ts`, `api/package.json`

---

## Deployment checklist (not code)

- [ ] `BETTER_AUTH_SECRET` set and ≥32 chars in Vercel
- [ ] `CLIENT_URL` / `SERVER_URL` point at the real domains
- [ ] Preview and production do not share Mongo credentials
- [ ] `SSLCOMMERZ_*` sandbox values set; `SSLCOMMERZ_IS_LIVE=false`
- [ ] `GEMINI_API_KEY` / `GEMINI_AI_MODEL` set
- [ ] `EMAIL_PROVIDER` configured (keep `console` only locally)

## Working notes

- One commit per SEC item: `fix(security): <item>`.
- After each authz change, re-check `401`/`403`/ownership with a live request.
- Keep this file updated in the same commit as the fix.
- Known residual after SEC-01: admins still receive raw payment docs including `valId`; add a projection if that becomes sensitive.
