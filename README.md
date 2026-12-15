# APP2 (working name)

Upload a room photo, blend design styles with sliders, and shop the look.
Studio app APP2; build plan: https://claude.ai/artifact/ALUzco5t8mHscEtSdXs6bt

## Stack
Next.js 16 (App Router, TypeScript), Tailwind v4, Kysely + Postgres (Neon),
hosted on Render (render.yaml). Same studio starter as Purchease.

## Run locally
1. `cp .env.example .env` and set `DATABASE_URL`.
2. `npm ci && npm run db:setup && npm run dev`
3. Open http://localhost:3000 (health check: /api/health).

## Checks
`npm run typecheck`, `npm run lint`, `npm run build`, and `npm run verify`
(end-to-end checks plus an accessibility scan against a running server on a
throwaway database with `FILE_STORAGE=local`). CI runs them on every pull request.

## What's built
- Sprint 1: sign-up, sign-in (5 wrong passwords lock an email for 15 minutes),
  sign-out; room and house photo upload. Photos are re-encoded (upright, max
  2048 px, all metadata such as GPS removed), stored in a private bucket and
  served only to their owner.
