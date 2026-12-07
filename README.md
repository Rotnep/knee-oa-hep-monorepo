# Personalized Knee OA HEP Dual Web App System

Monorepo (`pnpm workspaces` + Vite + React + TypeScript + Tailwind CSS v4) containing two independent clinical web applications sharing a deterministic Safety Gate + multi-label CART Decision Tree engine (`@knee-oa/core-engine`), extensible SVG Knee Body Chart (`@knee-oa/body-chart`), geriatric/clinical tokens (`@knee-oa/ui-tokens`), and swappable storage adapter (`@knee-oa/shared-storage`).

## Workspace Structure

- `apps/client-app` — Senior-friendly Daily Symptom Check-In & HEP Web App (dev port `5173`)
- `apps/pt-app` — PT Clinician Assessment, Trajectory Monitor, Decision Tree Auditor & Sync Handoff Web App (dev port `5174`)
- `packages/core-engine` — Stage 1 Safety Gate (`LOCK_HEP`, `REFER_PT_REASSESS`) + Stage 2 CART Decision Tree (`knee_hep_xy_train.csv`, 14 OARSI/JOSPT exercises)
- `packages/body-chart` — Extensible `ConditionPlugin` registry & dual-mode SVG Knee Body Chart
- `packages/shared-storage` — `DataRepository` abstraction (`localStorage` + `BroadcastChannel` + `KEOA1:` URL sync + Supabase adapter stub)
- `packages/ui-tokens` — WCAG AAA design tokens, TH/EN dictionary, Buddhist Era date formatting

## Local Development

```bash
pnpm install
pnpm dev:all      # Run both apps (5173 & 5174) with live cross-origin SSE sync
pnpm typecheck    # Type-check all 6 packages & apps
pnpm test         # Run all 95 unit & integration tests
pnpm build:all    # Build production bundles
```

## Deploying to Vercel (2 Projects from 1 Repository)

Create **two Vercel projects** connected to this repository:

### Project 1: Client App (`apps/client-app`)
- **Root Directory:** `apps/client-app`
- **Framework Preset:** `Vite` (auto-configured by `apps/client-app/vercel.json`)

### Project 2: PT Clinician App (`apps/pt-app`)
- **Root Directory:** `apps/pt-app`
- **Framework Preset:** `Vite` (auto-configured by `apps/pt-app/vercel.json`)
- **Environment Variable (Optional):** Set `VITE_CLIENT_APP_URL` to your deployed Project 1 URL (e.g. `https://knee-oa-client.vercel.app`) so **Open Client App** and **Copy Client Demo Link** point directly to the live Client App.
