# LotoPetsPlay — Project Context

## Stack

- **Framework:** Next.js 16 (App Router), React 19
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4, tw-animate-css, shadcn/ui (Radix UI)
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Validation:** Zod 4 + React Hook Form + @hookform/resolvers
- **State:** Zustand 5
- **Testing:** Vitest + @testing-library/react
- **Linting:** ESLint 9 + Prettier
- **Architecture:** Clean Architecture (domain/application/infrastructure)

## Project Structure

```
src/
  domain/     — Entities, value objects, repository interfaces
  application/ — Use cases
  infrastructure/ — Repositories (Supabase), external services
  lib/        — Utilities, helpers
app/
  _components/ — Shared UI components
  (routes)     — Next.js App Router pages
components/   — shadcn/ui components (auto-generated)
supabase/     — Migrations, seed, types
```

## Conventions

- Clean Architecture: domain → application → infrastructure (inward dependencies)
- Repository pattern for data access
- Server Components by default, Client Components only when needed
- Zod schemas for validation + Supabase types via `supabase gen types`
- Zustand stores for client-side state
- shadcn/ui components customized in `components/`
- Tailwind v4: `@theme` in globals.css, `cn()` utility for merging

## Skills Usage

### Setup (run once)

- `/setup-matt-pocock-skills` — configure issue tracker, labels, doc layout

### Daily workflow

- `/grill-with-docs` — align with the agent before coding (builds CONTEXT.md + ADRs)
- `/to-prd` — generate PRD from conversation
- `/to-issues` — break PRD into issues
- `/implement` — implement a piece of work based on a PRD or issues
- `/review` — review changes against standards and spec
- `/tdd` — red-green-refactor with Vitest
- `/improve-codebase-architecture` — periodic architecture health check

### Debugging & Design

- `/diagnosing-bugs` — disciplined bug diagnosis
- `claude-design` (auto-invoked) — UI/UX design
- `popular-web-designs` (auto-invoked) — design references

### Handoff

- `/handoff` — compact conversation for another agent
- `/prototype` — throwaway prototypes to validate ideas

## Agent skills

### Issue tracker

Issues tracked on GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses default label vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout. See `docs/agents/domain.md`.
