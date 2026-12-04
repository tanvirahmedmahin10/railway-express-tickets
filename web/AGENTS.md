<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UI conventions

- Build new UI with shadcn primitives from `components/ui/` (`components.json` is configured: style `base-nova`, lucide icons, CSS variables in `app/globals.css`). Add one with `npx shadcn add <component>` before writing a bespoke equivalent.
- Use shadcn's `Button`, `Input`, `Select`, `Table`, `Badge`, `Alert`, `Dialog`, and similar instead of hand-rolled markup in new work.
- Leave the existing hand-authored Tailwind screens (navbar, dashboard, admin shell, role manager) unchanged unless a change is requested; there is no need to retrofit them.
- Theme shadcn primitives with the RailExpress tokens (`rail`, `rail-deep`, `signal`, `signal-soft`, `concourse`, `timetable`, `steel`, `graphite`) and IBM Plex fonts rather than inventing new colors.

