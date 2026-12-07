# Personalized Knee OA HEP Dual Web App System

Monorepo (`pnpm workspaces` + Vite + React + TypeScript + Tailwind CSS v4) containing two independent clinical web applications sharing a deterministic Safety Gate + multi-label CART Decision Tree engine (`@knee-oa/core-engine`), extensible SVG Knee Body Chart (`@knee-oa/body-chart`), geriatric/clinical tokens (`@knee-oa/ui-tokens`), and swappable storage adapter (`@knee-oa/shared-storage`).

## Workspace Structure

- `apps/client-app` — Senior-friendly Daily Symptom Check-In & HEP Web App (dev port `5173`)
- `apps/pt-app` — PT Clinician Assessment, Trajectory Monitor, Decision Tree Auditor & Sync Handoff Web App (dev port `5174`)
- `packages/core-engine` — Stage 1 Safety Gate (`LOCK_HEP`, `REFER_PT_REASSESS`) + Stage 2 CART Decision Tree (`knee_hep_xy_train.csv`, 14 OARSI/JOSPT exercises)
- `packages/body-chart` — Extensible `ConditionPlugin` registry & dual-mode SVG Knee Body Chart
- `packages/shared-storage` — `DataRepository` abstraction (`SupabaseDataRepository` with Realtime + `LocalDataRepository` fallback)
- `packages/ui-tokens` — WCAG AAA design tokens, TH/EN dictionary, Buddhist Era date formatting
- `supabase/schema.sql` — Production PostgreSQL schema, Realtime publication, and RLS policies

## Local Development

```bash
pnpm install
pnpm dev:all      # Run both apps (5173 & 5174) with live cross-origin SSE sync
pnpm typecheck    # Type-check all 6 packages & apps
pnpm test         # Run all unit & integration tests
pnpm build:all    # Build production bundles
```

## Production Deployment on Vercel + Supabase Real-Time Sync

### Step 1: Provision Supabase Database (Free Tier)
1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Copy your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`) from **Project Settings → API**.

### Step 2: Deploy Project 1 — Client App (`apps/client-app`) on Vercel
- **Root Directory:** `apps/client-app`
- **Framework Preset:** `Vite` (auto-configured via `apps/client-app/vercel.json`)
- **Environment Variables:**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

### Step 3: Deploy Project 2 — PT Clinician App (`apps/pt-app`) on Vercel
- **Root Directory:** `apps/pt-app`
- **Framework Preset:** `Vite` (auto-configured via `apps/pt-app/vercel.json`)
- **Environment Variables:**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_CLIENT_APP_URL` = Deployed URL of Project 1 (e.g. `https://knee-oa-client.vercel.app`)

Once deployed, both apps automatically switch to `SupabaseDataRepository` and sync in real time across devices via Supabase Realtime (`postgres_changes`).
