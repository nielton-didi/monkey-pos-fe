# Monkey POS — Frontend

Custom point-of-sale system for a food & beverage business: tables/takeaways, menu with add-ons and variable pricing, ordering, payments (incl. split payment), and daily cash flow/shift reconciliation.

This repo is the frontend only. See the shared implementation plan (frontend + backend, phased, with a status dashboard) at:

`~/.claude/plans/this-project-is-meant-greedy-knuth.md`

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4 + shadcn/ui ("base-vega" style, built on `@base-ui/react`)
- TanStack Query for server/async state, Zustand for ephemeral client/UI state
- A localStorage-backed mock data layer (`lib/data/`) standing in for the backend until it exists — swappable behind repository interfaces so real HTTP calls can replace it with minimal component changes

## Getting started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll land on `/tables`; use `/login` to switch which seeded staff member you're viewing the app as (this is a Phase 0 placeholder — real PIN/password login ships in Phase 1).

## Project layout

- `app/(app)/` — authenticated shell (sidebar nav) and its pages: tables, table-management, menu-management, shift, users
- `app/login/` — unauthenticated login page
- `lib/types/` — shared TypeScript types mirroring the backend data model
- `lib/data/` — mock repository layer (localStorage-backed), one file per domain
- `lib/hooks/` — TanStack Query hooks wrapping the repositories
- `lib/store/` — Zustand stores for ephemeral client state
- `proxy.ts` — Next 16 route guard stub (Next 16 renamed `middleware.ts` to `proxy.ts`; real auth enforcement lands in Phase 1)
