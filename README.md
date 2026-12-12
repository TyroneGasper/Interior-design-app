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
`npm run typecheck`, `npm run lint`, `npm run build`. CI runs them on every pull request.
