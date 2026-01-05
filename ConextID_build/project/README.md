# ConextID — Deploy and Configure

## Netlify deploy (domain can be added later)
- netlify login
- netlify link (or netlify init)
- npm install
- Set environment variables (below)
- netlify deploy --prod

## Required env vars (Netlify)
- SUPABASE_URL=https://szxgshwkpgnbnmvszney.supabase.co
- SUPABASE_SERVICE_ROLE_KEY={{SUPABASE_SERVICE_ROLE_KEY}}
- SUPABASE_BUCKET=conextid-uploads
- SUPABASE_PROJECT_REF=szxgshwkpgnbnmvszney
- SUPABASE_S3_ENDPOINT=https://szxgshwkpgnbnmvszney.storage.supabase.co/storage/v1/s3
- S3_REGION=ap-southeast-1
- S3_ACCESS_KEY_ID={{SUPABASE_STORAGE_S3_ACCESS_KEY_ID}}
- S3_SECRET_ACCESS_KEY={{SUPABASE_STORAGE_S3_SECRET_ACCESS_KEY}}

CLI alternative:
- netlify env:set SUPABASE_URL "https://szxgshwkpgnbnmvszney.supabase.co"
- netlify env:set SUPABASE_SERVICE_ROLE_KEY "{{SUPABASE_SERVICE_ROLE_KEY}}"
- netlify env:set SUPABASE_BUCKET "conextid-uploads"
- netlify env:set SUPABASE_PROJECT_REF "szxgshwkpgnbnmvszney"
- netlify env:set SUPABASE_S3_ENDPOINT "https://szxgshwkpgnbnmvszney.storage.supabase.co/storage/v1/s3"
- netlify env:set S3_REGION "ap-southeast-1"
- netlify env:set S3_ACCESS_KEY_ID "{{SUPABASE_STORAGE_S3_ACCESS_KEY_ID}}"
- netlify env:set S3_SECRET_ACCESS_KEY "{{SUPABASE_STORAGE_S3_SECRET_ACCESS_KEY}}"

## Supabase SQL (run in SQL Editor)
```sql
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_ref text,
  subscriber_type text,
  payload jsonb not null,
  files jsonb
);
-- Bucket can be created automatically by the function if missing.
```

## Splash background
- Save your image to assets/splash.jpg (added as welcome background with translucent tile overlay).
