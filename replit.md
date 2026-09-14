# MedOSCE by Stallions MedNexus

MedOSCE by Stallions MedNexus is a responsive OSCE rehearsal space from Stallions Nexus Solutions, with timed stations, scripted virtual-patient conversations, and structured feedback. The product tagline is “Learn. Practice. Perform.”

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/medosce-ai/src/App.tsx` — responsive station library, practice room, and results screens
- `artifacts/medosce-ai/src/index.css` — shared MedOSCE visual language and responsive styling
- `artifacts/api-server/src/lib/medosce.ts` — local scripted station catalog, practice session state, scoring, and examiner feedback
- `artifacts/api-server/src/routes/medosce.ts` — typed station and practice session API routes
- `lib/api-spec/openapi.yaml` — source of truth for station and practice session contracts

## Architecture decisions

- Practice sessions are held in server memory for the MVP; the browser stores the active session and most recent result so refreshes remain usable during development.
- Patient replies are fully local and scripted, so the MVP has no external AI dependency, API key, or subscription requirement.
- Scores are calculated locally across communication, history taking, clinical reasoning, and examination technique.
- The client is generated from the shared OpenAPI contract and uses React Query hooks for station and session operations.

## Product

- Browse and filter a small OSCE station library.
- Start a timed session with a station-specific checklist.
- Ask questions in a patient conversation and see checklist coverage update.
- Finish a run to receive a score, grade, examiner note, and item-level coaching.
- Use the same flow on desktop and mobile web.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Do not add a paid AI dependency to the core simulator; the local scripted fallback is the product's zero-cost baseline.
- After changing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen` before using new client hooks or server schemas.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
