-- ============================================================================
-- Personalized Knee OA HEP Dual Web App System — Production Supabase Schema
-- Run this entire script once in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Patients table
create table if not exists public.patients (
  patient_id text primary key,
  auth_user_id uuid references auth.users(id) on delete set null,
  clinic_id text not null default 'default_clinic',
  full_name_th text not null,
  full_name_en text not null,
  age integer not null check (age > 0 and age <= 130),
  sex text check (sex in ('F', 'M', 'O')),
  phone text,
  condition_id text not null default 'knee_oa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patients_clinic_id on public.patients (clinic_id);

-- 2. PT Baseline Clinical Assessments (1 active baseline per patient)
create table if not exists public.pt_baselines (
  id uuid primary key default gen_random_uuid(),
  patient_id text not null unique references public.patients(patient_id) on delete cascade,
  clinic_id text not null default 'default_clinic',
  assessed_at timestamptz not null default now(),
  condition_id text not null default 'knee_oa',
  affected_side text check (affected_side in ('left', 'right', 'bilateral')),
  pt_mmt_quad numeric,
  pt_arom_flex numeric,
  pt_prom_flex numeric,
  pt_muscle_tight jsonb,
  pt_func_pain_stairs jsonb,
  max_allowed_tier smallint check (max_allowed_tier between 1 and 4),
  pt_body_chart_findings jsonb not null default '[]'::jsonb,
  pt_symptom_summary text not null default '',
  pt_exam_extra jsonb not null default '{}'::jsonb,
  clinical_notes text not null default '',
  tier_rationale text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_pt_baselines_clinic_id on public.pt_baselines (clinic_id);

-- 3. Client Daily Check-In Logs & Engine Inference Audits
create table if not exists public.daily_logs (
  log_id text primary key,
  patient_id text not null references public.patients(patient_id) on delete cascade,
  clinic_id text not null default 'default_clinic',
  date date not null,
  checkin jsonb not null,
  inference jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id, date)
);

create index if not exists idx_daily_logs_patient_date on public.daily_logs (patient_id, date desc);
create index if not exists idx_daily_logs_clinic_id on public.daily_logs (clinic_id);

-- 4. Enable Supabase Realtime so Client App & PT App sync live across devices
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'patients'
  ) then
    alter publication supabase_realtime add table public.patients;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pt_baselines'
  ) then
    alter publication supabase_realtime add table public.pt_baselines;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'daily_logs'
  ) then
    alter publication supabase_realtime add table public.daily_logs;
  end if;
end $$;

-- 5. Row-Level Security (RLS)
alter table public.patients enable row level security;
alter table public.pt_baselines enable row level security;
alter table public.daily_logs enable row level security;

-- ============================================================================
-- MODE A (Active Default): Clinic Pilot / Prototype RLS
-- Allows immediate cross-device Real-Time Sync between Vercel Client App & PT App
-- using your project's anon key.
-- ============================================================================
drop policy if exists "pilot_all_patients" on public.patients;
create policy "pilot_all_patients" on public.patients
  for all using (true) with check (true);

drop policy if exists "pilot_all_pt_baselines" on public.pt_baselines;
create policy "pilot_all_pt_baselines" on public.pt_baselines
  for all using (true) with check (true);

drop policy if exists "pilot_all_daily_logs" on public.daily_logs;
create policy "pilot_all_daily_logs" on public.daily_logs
  for all using (true) with check (true);

-- ============================================================================
-- MODE B (Strict Production Auth — Uncomment after enabling Supabase Auth):
-- Drop the 3 pilot policies above and enable the strict role-based policies below:
--
-- drop policy if exists "pilot_all_patients" on public.patients;
-- drop policy if exists "pilot_all_pt_baselines" on public.pt_baselines;
-- drop policy if exists "pilot_all_daily_logs" on public.daily_logs;
--
-- create policy "pt_full_access_patients" on public.patients
--   for all to authenticated
--   using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt')
--   with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt');
--
-- create policy "patient_read_own_profile" on public.patients
--   for select to authenticated
--   using (auth.uid() = auth_user_id);
--
-- create policy "pt_full_access_baselines" on public.pt_baselines
--   for all to authenticated
--   using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt')
--   with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt');
--
-- create policy "patient_read_own_baseline" on public.pt_baselines
--   for select to authenticated
--   using (exists (
--     select 1 from public.patients p
--     where p.patient_id = pt_baselines.patient_id and p.auth_user_id = auth.uid()
--   ));
--
-- create policy "pt_read_all_logs" on public.daily_logs
--   for all to authenticated
--   using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt')
--   with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'pt');
--
-- create policy "patient_manage_own_logs" on public.daily_logs
--   for all to authenticated
--   using (exists (
--     select 1 from public.patients p
--     where p.patient_id = daily_logs.patient_id and p.auth_user_id = auth.uid()
--   ))
--   with check (exists (
--     select 1 from public.patients p
--     where p.patient_id = daily_logs.patient_id and p.auth_user_id = auth.uid()
--   ));
-- ============================================================================
