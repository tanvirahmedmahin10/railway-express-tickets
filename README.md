# Railway Express Tickets (Educational Project)

> **Project Disclaimer:** This is an **independent educational project** inspired by railway ticket booking workflows in Bangladesh. It is **not** affiliated with, endorsed by, or officially connected to Bangladesh Railway or any government agency.

A full-stack, multi-stop railway ticket booking system built as a decoupled **Next.js App Router** frontend (`/client`) and **Express + TypeScript** backend (`/server`) deployed as two independent **Vercel** projects backed by **MongoDB Atlas**, **Better Auth**, and **SSLCommerz Sandbox**.

---

## Repository Layout

| Directory | Purpose | Vercel Deployment |
| :--- | :--- | :--- |
| `/client` | Next.js App Router + TypeScript + Tailwind CSS frontend with `/api/*` rewrite proxy (`ARCH-A2`) | Vercel Project #1 (`Root Directory: client`) |
| `/server` | Express + TypeScript REST API on Vercel Serverless Functions (`ARCH-A3`) + Mongoose + Better Auth (`ARCH-A5`) | Vercel Project #2 (`Root Directory: server`) |
| `/docs` | Complete project specifications (`01`–`10`, `07-ui-ux.md`, and `openapi.yaml`) | Not deployed |

---

## Independent Local Setup (After Installing Dependencies)

Each application manages its own `package.json`, `tsconfig.json`, and `.env` independently (`ARCH-A4`).

### 1. Server (`/server`)
1. Copy `server/.env.example` to `server/.env` and fill in your MongoDB Atlas replica-set URI, Better Auth secret, SSLCommerz Sandbox credentials, and email provider settings.
2. Install dependencies inside `/server` when ready for implementation (`npm install`).
3. Pre-create MongoDB collections & unique/partial/covered indexes (`npm run init-indexes`) before running transactions.
4. Start the local Express server (`npm run dev` on port `4000`).

### 2. Client (`/client`)
1. Copy `client/.env.example` to `client/.env.local` (default `SERVER_API_URL=http://localhost:4000`).
2. Install dependencies inside `/client` when ready for implementation (`npm install`).
3. Start the Next.js dev server (`npm run dev` on port `3000`). Browser `/api/*` requests rewrite automatically to `${SERVER_API_URL}/api/*` to keep Better Auth cookies same-origin.

---

## Architecture & Documentation

- [01 — Project Discovery](./docs/01-project-discovery.md)
- [02 — Software Requirements Specification](./docs/02-requirements.md)
- [03 — Railway Domain Analysis](./docs/03-domain-analysis.md)
- [04 — System Architecture](./docs/04-architecture.md)
- [05 — MongoDB Database Design](./docs/05-database-design.md)
- [06 — REST API Design](./docs/06-api-design.md) & [OpenAPI 3.1 Contract](./docs/openapi.yaml)
- [07 — UI/UX Specification](./docs/07-ui-ux.md)
- [07 — Use Cases & Acceptance Criteria](./docs/07-use-cases-acceptance-criteria.md)
- [08 — Product Backlog](./docs/08-product-backlog.md)
- [09 — Milestone & Sprint Plan](./docs/09-sprint-milestone-plan.md)
- [10 — Execution Timeline & Traceability](./docs/10-execution-timeline.md)
