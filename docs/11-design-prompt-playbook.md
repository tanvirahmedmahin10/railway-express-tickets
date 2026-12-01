# 11 — Application Design Prompt Playbook

> **Purpose:** A copy-paste prompt sequence for designing the RailExpress Demo application with a design agent, Figma AI, v0, or a coding agent.
>
> **Source of truth:** `docs/07-ui-ux.md` for screens, flows, copy, and states; `docs/06-api-design.md` and `docs/openapi.yaml` for data contracts; `docs/05-database-design.md` for domain fields; `docs/02-requirements.md` for constraints.
>
> **Rule:** Do not invent routes, roles, fields, or actions that are not in the specification. If a screen needs data that is not in the API contract, stop and ask instead of guessing.

---

## 1. How to Use This Playbook

1. Start a fresh design session for the application.
2. Paste **Prompt 0** first. It is the shared context for every later prompt.
3. Run prompts **1–20 in order**. Do not jump ahead to high-fidelity screens before the brief, map, and visual system are settled.
4. At each gate, review the output against the specification and the non-negotiable rules below before continuing.
5. Keep design artifacts out of source code until the handoff step. If the tool generates code, ask for tokens and components before page markup.
6. When iterating, quote the exact screen and say what is wrong. Avoid vague prompts like “make it modern.”

**Recommended output mode:** design one screen family per step, with desktop and mobile views, plus loading, empty, error, and success states.

---

## 2. Non-Negotiable Brief

Every prompt must preserve these constraints:

- **Independent educational project.** Show the non-official disclaimer on every screen and on the printed ticket. Never use official Bangladesh Railway logos, crests, or authority claims.
- **Four access states.** Guest, Passenger, Operator, Admin. Guests can search and inspect seats; checkout requires a Passenger account.
- **Single flat class.** No coach tabs, no Shovon/AC/Snigdha selectors. Every train is a `2+2` layout with seats `1..seatCapacity`, maximum 100.
- **Final sale.** No cancellation, reschedule, or refund actions. The “No cancellations and no refunds” notice must appear before payment and on the ticket.
- **No seat holds.** Seats are claimed only when payment is confirmed. Never imply a temporary reservation during checkout.
- **Backend-authoritative confirmation.** Never render a confirmed ticket or PNR from URL parameters or client state alone. The backend response is the authority.
- **No email resend and no check-in.** Email status is read-only. Operator PNR verification is read-only.
- **Asia/Dhaka and integer BDT.** Use Bangladesh time labels and whole-taka amounts, for example `05 Dec 2026, 23:30 BST` and `৳ 1,050 BDT`. No decimals.
- **Non-color-only states.** Seat status, booking status, and errors need text, icons, borders/patterns, and accessible names in addition to color.
- **Responsive and printable.** Design for 375px mobile, 768px tablet, and 1024px+ desktop. The e-ticket must print cleanly on A4/Letter.
- **No fake content.** Use real domain sample data: Dhaka, Bhairab, Cumilla, Chattogram; Suborna Express #701; fares such as `৳ 350`, `৳ 600`, `৳ 1,200`; PNR `BRX-7K9P2M`. No lorem ipsum, fake testimonials, or invented statistics.

---

## 3. Recommended Art Direction: “Platform Ledger”

Use this direction unless the user explicitly asks to explore alternatives. It should feel like a contemporary railway ticket counter and platform departure board, not a generic SaaS dashboard.

**Concept:** Enamel station signage, printed card tickets, route-line diagrams, timetable rows, and ledger stamps. Operational and legible first; nostalgic only as a subtle material reference. No official railway branding.

**Palette**

| Token | Hex | Use |
| :--- | :--- | :--- |
| Ink | `#13231D` | Primary text, dark rules, print text |
| Enamel | `#0C4A3A` | Header bands, primary actions, route lines |
| Ticket Paper | `#F2F5EC` | Main background; slightly green-tinted, not warm cream |
| Signal Amber | `#F0B429` | Selected seats, fare emphasis, active route markers |
| Stamp Red | `#C4473A` | Conflicts, destructive warnings, failed states |
| Fog | `#D8E3DA` | Dividers, disabled surfaces, secondary panels |

Use paper as the dominant surface. Reserve amber for selection and fare moments. Use red only for genuine failure or destructive risk.

**Typography**

- Use **Overpass** for display and interface text: weights 400, 500, 600, 700. Its transit-signage DNA fits the subject without looking like a default editorial serif.
- Use **Overpass Mono** for PNRs, transaction IDs, times, station codes, and tabular figures.
- Set body text at a comfortable reading size with line lengths under 80 characters. Use tabular numerals for fares and times.
- All caps is allowed only for short station codes, platform-style labels, and PNR display. Do not put every label in uppercase.

**Layout**

- Public pages: centered container up to `1200px`, 12-column grid, strong left alignment.
- Trip page: 60/40 split with the seat map left and a sticky checkout summary right. Stack on mobile with a sticky bottom summary.
- Admin: persistent `240px` sidebar on desktop, drawer on mobile, dense ledger-like tables.
- Prefer rules, bands, grids, and perforated ticket edges over stacks of identical rounded cards.
- Use small radii (`0–4px`) and rare shadows. Hierarchy should come from scale, spacing, rules, and surface changes.
- The perforated ticket edge is a signature detail for the booking summary and e-ticket, not for every card.

**Motion**

- One deliberate moment: the route line drawing in on the trip page.
- Use motion to explain state changes: seat selection, checkout connection, conflict refresh, payment verification.
- No fade-and-slide-up on every section. Respect `prefers-reduced-motion`.

**Voice**

- Plain, operational, specific. “Pay ৳ 1,050 via SSLCommerz Sandbox,” not “Continue your journey.”
- Errors say what happened and what to do next. Empty states invite the next action.
- Keep one name for an action across the flow. If the button says “Pay,” the result says “Payment.”

---

## 4. Prompt Sequence

### Prompt 0 — Shared Context

Paste this before every design session.

```text
You are the design lead for RailExpress Demo, an independent educational railway ticket-booking application inspired by Bangladesh railway workflows. It is not affiliated with, endorsed by, or officially connected to Bangladesh Railway. Never use official logos, crests, or government authority marks.

PRODUCT
Guests search scheduled multi-stop trips, compare fares, and inspect live seat availability. Passengers create an account, pay through SSLCommerz Sandbox, and view or print an e-ticket. Operators make counter cash bookings, verify PNRs, and inspect trip manifests. Admins manage stations, trains, routes, trips, operators, all bookings, and manual refund reconciliation.

STACK
Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4. The browser calls same-origin /api/*; the client proxies to the Express server.

AUTHORITATIVE SOURCES
Read or assume these documents:
- docs/07-ui-ux.md: pages, flows, wireframes, copy, states
- docs/06-api-design.md and docs/openapi.yaml: API contracts
- docs/05-database-design.md: domain fields and indexes
- docs/02-requirements.md: constraints and acceptance criteria

NON-NEGOTIABLES
- Show the independent educational disclaimer on every screen and printed ticket.
- Roles are Guest, Passenger, Operator, Admin. Guests can search; checkout requires Passenger.
- One flat class only. Render seats 1..seatCapacity, maximum 100, in a 2+2 layout with an aisle after column 2.
- No cancellation, reschedule, or refund UI. Show the final-sale notice before payment and on the ticket.
- No temporary seat holds. Seats are claimed only when payment is confirmed.
- Never show a confirmed ticket or PNR from query parameters or client state. The backend response is authoritative.
- Email status is read-only. No resend button. Operator PNR verification is read-only. No check-in toggle.
- Format all times in Asia/Dhaka with BST labels and all money as whole-integer BDT.
- Seat, booking, payment, and email states must be distinguishable without color alone.
- Design for 375px, 768px, 1024px, and 1280px. The e-ticket must print on A4/Letter.

ART DIRECTION: "Platform Ledger"
Draw from railway station signage, printed card tickets, route-line diagrams, timetable rows, and ledger stamps. Palette: Ink #13231D, Enamel #0C4A3A, Ticket Paper #F2F5EC, Signal Amber #F0B429, Stamp Red #C4473A, Fog #D8E3DA. Type: Overpass with Overpass Mono for codes and figures. Use rules, bands, grids, small radii, and rare shadows. Use the perforated ticket edge as a signature detail, not a repeated card decoration.

AVOID GENERIC AI DESIGN
Do not produce warm cream plus terracotta, near-black plus acid accent, broadsheet hairline pastiche, identical rounded card grids with soft shadows, gradient washes, tiny uppercase eyebrows above every heading, middle-dot meta strings, arrows appended to every button, or decorative numbered markers where the content is not actually a sequence.

USE REAL CONTENT
Use Dhaka, Bhairab, Cumilla, Chattogram; Suborna Express #701; Turna Night #741; fares such as ৳ 350, ৳ 600, ৳ 1,200; PNR BRX-7K9P2M. No lorem ipsum, fake testimonials, or invented metrics.

For every deliverable: state assumptions, show desktop and mobile, include relevant loading, empty, error, and success states, and explain how the design stays within these constraints.
```

---

### Prompt 1 — Design Brief and Success Criteria

```text
Using the shared context, write a one-page design brief for RailExpress Demo before proposing screens.

Cover:
1. Primary users and the top three jobs for each role, in plain language.
2. The emotional target: confidence, clarity, and operational trust rather than excitement.
3. What should make the product feel specific to a railway ticket counter and platform, without copying official railway branding.
4. Non-goals: no travel marketplace, no hotel/cargo booking, no cancellation or refunds, no multi-class fares, no social features.
5. Success criteria for usability, accessibility, trust at payment, and printability.
6. Five design principles that will guide later screen decisions.

Do not propose layouts yet. Do not use generic filler such as "seamless," "modern," or "delightful" without a concrete meaning.
```

**Gate:** The brief must mention final sale, no seat holds, sandbox payment, conflict handling, and the educational disclaimer.

---

### Prompt 2 — Application Map and State Inventory

```text
Map the application from docs/07-ui-ux.md §2–4.

Deliver:
1. A route table with path, access role, primary job, and the API contract it depends on.
2. A role matrix showing what Guest, Passenger, Operator, and Admin can see and do.
3. A Mermaid flow for the online booking path, including guest gate, checkout, SSLCommerz callback, conflict, failure, and cancellation.
4. A state inventory for each screen: loading, empty, error, success, and permission-denied where relevant.
5. A list of cross-screen components that must be shared.

Constraints:
- Do not add routes or actions outside the specification.
- Mark every place where a screen must wait for an authoritative backend response.
- Mark every place where a destructive or final action needs confirmation.
- Keep all state names consistent with booking, payment, and email enums in the API contract.
```

---

### Prompt 3 — Visual System and Tokens

```text
Translate the "Platform Ledger" art direction into a compact visual system for the whole application.

Deliver:
1. Color tokens with hex values and intended usage, including text, surfaces, borders, focus, selection, warning, error, success, and print.
2. Type roles, font weights, type scale, line heights, and numeral rules. Use Overpass and Overpass Mono.
3. Spacing scale, grid rules, container widths, breakpoints, radii, border weights, and shadow policy.
4. Button, input, select, table, badge, alert, tab, modal, drawer, and pagination anatomy.
5. Seat-state treatment for Available, Booked, and Selected using shape, icon, text, and border in addition to color.
6. Motion rules, including the single route-line reveal and reduced-motion behavior.
7. Three "do" and three "don't" examples using actual RailExpress content.

Then self-review: identify any part that looks like a default AI-generated design rather than a choice made for this railway product. Revise it and briefly state what changed and why.

Do not design full pages yet.
```

**Gate:** No cream-and-terracotta palette, no identical rounded-card kit, no decorative uppercase eyebrows, no gradient washes. The seat map should already feel like the signature element.

---

### Prompt 4 — Global Shell and Navigation

```text
Design the global application shell using the approved tokens.

Include:
1. A slim disclaimer strip for the independent educational project and SSLCommerz Sandbox notice.
2. A role-adaptive sticky header for Guest, Passenger, Operator, and Admin.
3. The Admin sidebar variant with Master Data and Operations groups, plus a manual-refund count badge when greater than zero.
4. A mobile header and accessible slide-over navigation.
5. A footer with the non-official disclaimer, sandbox notice, final-sale summary, and quick links.
6. A skip link, visible keyboard focus, and active-route treatment.

Use the wordmark "RailExpress Demo" as text. Do not invent an official-looking logo or crest.

Show desktop and mobile states, including the signed-in user menu and the Admin badge state.
```

---

### Prompt 5 — Landing Page and Search Entry

```text
Design the landing page at "/" and the shared search form.

The hero is the search itself, not a large marketing headline. Make it feel like a departure board and ticket counter:
- Origin and destination station selectors using real stations.
- A swap-stations control with a clear accessible label.
- A Bangladesh-time travel-date field labelled for Asia/Dhaka.
- A primary "Search trains" action.
- A compact route diagram or timetable motif that explains multi-stop search without decorative illustration clutter.
- A short "How it works" strip covering search, choose seats, pay in sandbox, and print the ticket.
- The educational and sandbox notices in the global shell, not buried.

Include validation for identical origin and destination, loading stations, no stations available, and a mobile layout where the form remains the first task.

Do not add fake testimonials, partner logos, or large vanity statistics.
```

---

### Prompt 6 — Search Results

```text
Design the search results page at "/search".

Use a timetable/route-board structure rather than generic product cards:
- Sticky or collapsible search bar with the current route and date.
- Result count in plain language with Asia/Dhaka date.
- Sort by departure time or unit fare, ascending or descending.
- "Hide sold-out trips" control.
- Each trip row or board shows train name and code, origin and destination with BST times, overnight "+1 day" badge, number of legs, unit fare in BDT, available seat count, and a clear select action.
- Sold-out trips are visibly disabled and labelled, not just muted.
- Empty, loading, and API-error states with recovery actions.

Use real sample data: Suborna Express #701, Turna Night #741, Dhaka to Chattogram, ৳ 600 per seat, sold-out state at 0 seats.

Keep the route line and timetable rhythm consistent with the landing page.
```

---

### Prompt 7 — Authentication and Profile

```text
Design /register, /login, and /profile.

Registration:
- Only name, email, and password. No phone number and no role selector.
- Explain that the account is a Passenger account and that no verification email is sent.
- Show inline field errors and a duplicate-email state with a link to sign in.

Login:
- Email and password with show/hide control.
- Preserve returnUrl only for safe internal paths.
- Show a generic invalid-credentials message and a distinct banned-account message.
- Explain where each role lands after sign-in.

Profile:
- Editable display name; email and role are read-only.
- Explain that changing the name affects future bookings, not confirmed tickets.

Use the Platform Ledger shell, not a separate generic auth template. Show desktop and mobile, plus keyboard focus and error states.
```

---

### Prompt 8 — Trip Details and the 2+2 Seat Map

```text
Design the signature screen: /trips/[tripId].

This is where the product should be most distinctive. Use the route line, station-board typography, and ticket-ledger details to make seat selection feel operational and trustworthy.

Required content:
1. Trip header with train name and code, service date, single-class label, and a back-to-search action.
2. Ordered stop timeline with station names, BST times, and an overnight indicator where relevant.
3. Active segment summary: origin and destination, segment key, unit fare, and a fare breakdown by leg when expanded.
4. Interactive 2+2 seat map for seats 1..seatCapacity, maximum 100, with a visible aisle after column 2.
5. Seat states: Available, Booked, Selected. Use text, icon, border/pattern, and color; include accessible names and keyboard behavior.
6. Legend that does not rely on color alone.
7. Sticky summary with selected seats, seat count, unit fare, total fare in integer BDT, final-sale notice, and "Proceed to checkout."
8. Guest state: allow seat preview, then gate checkout with a clear sign-in/register message and preserved selection.
9. Operator/Admin state: explain that online checkout is unavailable and link to the operator workspace.
10. Conflict state: after a 409, identify the affected seats, refresh availability, and clear invalid selections.
11. Manual "Refresh availability" action and a note that seats are not held before payment.

Use real content: Dhaka (1) → Bhairab (2) → Cumilla (3) → Chattogram (4), segment 1-3, ৳ 350 per seat. Show desktop and mobile. On mobile, use a sticky bottom summary and touch targets of at least 44px.
```

**Gate:** The seat map must be usable without color, the summary must show server-verified fare language, and no copy may imply a seat hold.

---

### Prompt 9 — Checkout Review

```text
Design the pre-payment checkout page at /checkout for a signed-in Passenger.

Include:
1. Journey summary with train, route, segment, date, boarding and alighting times in BST, and selected seats.
2. Ticket holder card linked to the account profile: name, email, and a link to edit the display name. No per-seat passenger form and no phone field.
3. Fare breakdown showing seats × unit fare = total in integer BDT, with no extra fees.
4. Final-sale warning directly above the pay action: "All confirmed bookings are final. No cancellations and no refunds."
5. Concurrency disclosure: seats are confirmed when payment completes; there is no temporary hold; a rare overlapping confirmation results in a failed booking flagged for manual refund.
6. SSLCommerz Sandbox notice.
7. Primary action "Pay ৳ X via SSLCommerz Sandbox" with a connecting/disabled state to prevent double submission.
8. Inline 409 seat-conflict treatment listing conflicting seats, and 502 gateway treatment that says no money was charged.
9. "Change seats" secondary action.

Do not add a card form. Payment happens on the hosted SSLCommerz page. Never show a local "confirmed" state before the backend confirms it.
```

---

### Prompt 10 — Booking Result and Conflict Handling

```text
Design /booking-result using the authoritative backend booking and payment status.

Cover every variant:
1. Confirmed: immediately route to the ticket page; do not flash a false local success.
2. Failed with CONFLICT_PAID_NEEDS_REFUND: a serious but calm reconciliation card explaining that another buyer confirmed an overlapping seat, no ticket or PNR was issued, and the payment is flagged for manual refund. Show copyable tranId, valId when present, validated BDT amount, and links to search or bookings.
3. Failed with GATEWAY_FAILED or VALIDATION_FAILED: payment failed, no ticket issued, no seats reserved, with safe recovery actions.
4. Failed with GATEWAY_CANCELLED: neutral cancelled state, no charge and no reservation.
5. Pending: verification state with a bounded poll, a manual refresh action, and no confirmed-ticket UI.

Rules:
- Never trust the status query parameter alone.
- Never show a PNR unless the backend returns CONFIRMED with a non-null PNR.
- Explain manual refund clearly without promising an automatic refund.
- Keep the copy specific and actionable, not apologetic or vague.
```

**Gate:** A user who lost the seat race must understand what happened, what was charged, what happens next, and where to find the record.

---

### Prompt 11 — E-Ticket and Print View

```text
Design /tickets/[pnr] for the owning Passenger, including a print stylesheet.

Screen version:
1. Large PNR with copy action and a confirmed badge.
2. Journey block: train name and code, origin to destination, boarding and alighting date/time in BST, service date, segment key.
3. Seats and fare block: sorted seat pills, seat count, unit fare, total paid in BDT, payment method, tranId, confirmation timestamp in BST.
4. Frozen passenger name and email snapshot.
5. Read-only email delivery status: SENT, FAILED with "your ticket is still valid here," or PENDING. No resend action.
6. Final-sale notice and the independent educational disclaimer.
7. Print / save action.

Print version:
- Hide navigation, sidebars, and actions.
- Use a high-contrast black-on-white ticket layout that fits one A4/Letter page.
- Keep the PNR, route, seats, fare, channel, and notices legible.
- Make the perforated edge and ledger rules meaningful in print, not decorative noise.

Show screen and print previews.
```

---

### Prompt 12 — Passenger Dashboard and Booking History

```text
Design /bookings for a Passenger.

Include:
1. Header with summary counts and status filters: All, Confirmed, Failed, Pending.
2. A desktop table and a mobile stacked-card version showing PNR or dash, train and segment, boarding date/time in BST, seats, total fare in BDT, booking status, and payment/conflict sub-status.
3. Confirmed rows: "View / Print e-ticket."
4. Failed rows with manualRefundRequired: "View conflict details," with a manual-refund badge.
5. Pending and other failed rows: "View status" or "Search again."
6. Pagination using the standard API envelope.
7. Empty, loading, error, and filtered-empty states.

Strictly no cancel, refund, reschedule, or email-resend actions. The absence of those actions should feel intentional, not like a missing feature.
```

---

### Prompt 13 — Operator Workspace

```text
Design /operator as a three-tab operational workspace for Operators, with read-only Verify and Manifest access for Admins.

Tab 1 — Counter booking:
- Select a scheduled trip and valid segment.
- Reuse the exact same 2+2 seat grid from the Passenger flow.
- Walk-in customer form with required name and optional email. Fixed payment method: COUNTER_CASH.
- Submit, conflict refresh, and an immediate confirmed receipt with PNR, seats, customer, email status, and print action.

Tab 2 — Verify ticket:
- Single PNR search.
- Valid state: clear "valid and confirmed" result with read-only ticket details.
- Invalid state: clear not-found or unconfirmed message.
- No check-in or boarding toggle.

Tab 3 — Trip manifest:
- Trip selector including inactive trips so existing bookings remain inspectable.
- Optional segment-key filter.
- KPI strip: seat capacity, confirmed bookings, distinct seats occupied.
- Paginated table with PNR, seats, segment span, customer, channel, and confirmation time.

The workspace should feel denser and faster than the public flow while using the same design language. Show empty and conflict states.
```

---

### Prompt 14 — Admin Shell and Overview Dashboard

```text
Design the Admin shell and /admin overview.

Shell:
- Persistent 240px sidebar on desktop, drawer on mobile.
- Links: Overview, Stations, Trains, Routes, Trips & Schedules, Operators, All Bookings, Manual Refunds.
- Manual Refunds shows a count badge when greater than zero.
- Include the role-adaptive header and disclaimer strip.

Overview:
1. Date-range filter.
2. Alert banner when manual-refund conflicts exist, linking to the queue.
3. KPI strip for scheduled trips, confirmed bookings, confirmed seats sold, and confirmed revenue in BDT. Label that KPIs count confirmed bookings only.
4. Active Operators count or small supporting table.
5. Quick actions: schedule trip, add operator, open bookings.
6. Loading, empty, and error states.

Use a ledger/dashboard structure, not a wall of identical rounded cards. Keep the public brand language but make the density and hierarchy appropriate for daily operations.
```

---

### Prompt 15 — Admin Master Data

```text
Design the Admin master-data pages: /admin/stations, /admin/trains, /admin/routes, and /admin/trips.

For each page:
- Paginated table with status and search filters.
- Create and edit patterns using a modal, drawer, or dedicated panel appropriate to the complexity.
- Clear status toggles and destructive-action guards.
- Loading, empty, validation, duplicate, referential-conflict, and domain-rule error states.

Specific requirements:
1. Stations: name, uppercase code, optional city, status. Explain that referenced stations should be set inactive rather than deleted.
2. Trains: name, code, integer seat capacity 1–100, read-only "Single Class • 2+2" indicator, status. Explain that marking a train inactive is safe for existing trips.
3. Routes: ordered stop builder with at least two unique active stations, contiguous order, and auto-paired consecutive leg fares. Show a live cumulative full-route fare preview. Explain that edits affect newly scheduled trips only.
4. Trips: select active train and route, unique trip code, per-stop Asia/Dhaka datetime inputs with monotonic validation, and optional integer leg-fare overrides. Support status toggle, capacity adjustment, and protected delete.

Do not hide server errors behind generic toasts. Show the specific 409 or 422 reason where the user can act on it.
```

---

### Prompt 16 — Admin Operations, Bookings, and Reconciliation

```text
Design /admin/operators, /admin/bookings, and /admin/reconciliation.

Operators:
- Paginated table with banned and search filters.
- Create Operator form with name, email, and initial password.
- Disable/re-enable action with a confirmation dialog explaining that disabling immediately revokes active sessions.
- Optional ban reason.

All Bookings:
- Read-only audit explorer with filters for status, channel, trip, PNR, tranId, and manual-refund flag.
- Detail drawer showing frozen customer, journey, seats, pricing, payment, and email notification status.
- Clear empty and filtered-empty states.

Manual Refund Reconciliation:
- Queue of failed conflict bookings only.
- Show booking ID, customer, trip and segment, seats, validated amount, paid time in BST, copyable tranId and valId, bank transaction, card type, failure reason, and current notes.
- Inline notes editor with a 1–500 character limit.
- State clearly that notes record offline reconciliation only; no automated gateway refund is performed and the booking remains FAILED.
- Empty state that celebrates "all clear" without being cute.

This area should feel auditable: timestamps, IDs, and status history are first-class visual content.
```

---

### Prompt 17 — Component and State Library

```text
Consolidate the screens into a reusable component library.

For each component, specify anatomy, variants, sizes, states, content rules, keyboard behavior, and responsive behavior:
- DisclaimerBanner
- AppHeader and role-aware navigation
- RoleGuard / access-denied card
- StationSearchForm
- SeatGrid2x2
- StatusBadge for booking, payment, email, and entity status
- FinalSaleNotice
- PaginationBar
- DataStateWrapper for loading, empty, and error
- PrintableTicketCard
- Confirmation dialog
- Toast or inline success message

Include a status-badge matrix that maps every API enum to text, icon, color token, and accessible label. Include a form-error pattern and a conflict-alert pattern.

Map the tokens and component variants to Tailwind CSS v4 conventions without generating page code yet.
```

---

### Prompt 18 — Responsive and Accessibility Pass

```text
Audit the complete design at 375px, 768px, 1024px, and 1280px.

Check and fix:
1. Search form and result rows on small screens.
2. 2+2 seat grid touch targets, aisle clarity, and sticky summary behavior.
3. Tables that collapse into readable cards on mobile.
4. Admin sidebar and drawer behavior.
5. Keyboard order, visible focus, skip links, and focus return after dialogs.
6. Accessible names for icon-only controls, copy buttons, seat buttons, and status badges.
7. Contrast for text, borders, disabled states, and amber-on-paper combinations.
8. Non-color-only status cues in every state.
9. Reduced-motion behavior and the single route-line reveal.
10. The printed e-ticket at A4/Letter.

Deliver a screen-by-screen issue list and the corrected designs. Do not add new features to solve accessibility problems.
```

**Gate:** Every core flow is usable at 375px and with a keyboard, and every seat/status state remains understandable without color.

---

### Prompt 19 — Design Critique and Polish

```text
Review the full design as a demanding design director.

Critique against the brief:
1. Does it feel specific to a railway ticket counter and platform, or could it belong to any booking SaaS?
2. Is the seat map the signature moment, or is the visual interest spread thinly everywhere?
3. Are there generic AI tells: cream-and-terracotta, acid accents, card soup, gradient decoration, uppercase eyebrows, middle-dot meta, arrows on every CTA, decorative numbering?
4. Is trust strongest where it matters: fare breakdown, final-sale notice, payment handoff, conflict handling, and ticket verification?
5. Is anything visually loud that should be quiet, or quiet that should be unmistakable?
6. What one accessory would you remove?

Then produce a prioritized list of changes and implement only the changes that improve clarity, trust, or distinctiveness. Do not add decoration to compensate for weak hierarchy.
```

---

### Prompt 20 — Handoff and Implementation Spec

```text
Produce the final design handoff for the RailExpress Demo.

Include:
1. Final token sheet: color, type, spacing, radii, borders, shadows, motion, and print.
2. Component inventory with variants, states, and Tailwind mapping.
3. Page-by-page specs for every route, including desktop and mobile layout notes.
4. Interaction notes for guest gating, seat selection, checkout, callback handling, conflict refresh, polling, and print.
5. Data mapping from each screen to the API contract and domain fields.
6. Empty, loading, error, and success state checklist.
7. Implementation order that follows the application map, starting with shell, tokens, and shared components.
8. QA checklist covering roles, final sale, no seat holds, backend-authoritative confirmation, Asia/Dhaka, integer BDT, accessibility, responsive behavior, and print.

If generating code, use Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS v4. Keep browser API calls same-origin under /api/*. Do not invent backend endpoints or fields.
```

---

## 5. Final Design QA Checklist

- [ ] Every screen shows the non-official educational disclaimer.
- [ ] Guest, Passenger, Operator, and Admin navigation and guards are correct.
- [ ] No screen offers cancel, refund, reschedule, email resend, or check-in.
- [ ] The final-sale notice appears before payment and on the ticket.
- [ ] No copy implies a temporary seat hold.
- [ ] Confirmed tickets and PNRs appear only after an authoritative backend response.
- [ ] All times are Asia/Dhaka with BST labels; all money is integer BDT.
- [ ] Seat states and booking states are understandable without color.
- [ ] The 2+2 seat map shows seats `1..seatCapacity` with a real aisle and 44px touch targets.
- [ ] Conflict, failure, cancellation, pending, and manual-refund states are all designed.
- [ ] The e-ticket prints cleanly on one A4/Letter page.
- [ ] The design uses the subject’s visual language, not a generic SaaS card kit.
