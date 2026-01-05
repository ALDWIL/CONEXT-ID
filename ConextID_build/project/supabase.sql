-- Supabase schema for ConextID submissions
-- Run this in the SQL editor of your Supabase project (project ref: szxgshwkpgnbnmvszney)

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_ref text,
  subscriber_type text,
  payload jsonb not null,
  files jsonb
);

-- RLS optional; service role key bypasses RLS. Enable if you want policies.
-- alter table public.submissions enable row level security;
-- create policy "service role only" on public.submissions for all
--   using (false) with check (false);

-- Storage bucket (can also be created by the function if missing)
-- select storage.create_bucket('conextid-uploads', public => false);
