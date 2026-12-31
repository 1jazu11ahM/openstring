-- Open String cloud sync: run once in Supabase → SQL Editor (same project as QuizCraft and Flip).
create table if not exists public.openstring (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.openstring enable row level security;
drop policy if exists "own row read"   on public.openstring;
drop policy if exists "own row insert" on public.openstring;
drop policy if exists "own row update" on public.openstring;
create policy "own row read"   on public.openstring for select using (auth.uid() = user_id);
create policy "own row insert" on public.openstring for insert with check (auth.uid() = user_id);
create policy "own row update" on public.openstring for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
