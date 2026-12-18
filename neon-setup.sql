create table if not exists public.checklist_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.checklist_state enable row level security;
drop policy if exists "checklist_state_all" on public.checklist_state;
create policy "checklist_state_authenticated" on public.checklist_state
  for all to authenticated using (true) with check (true);
grant select, insert, update on public.checklist_state to authenticated;
revoke all on public.checklist_state from anonymous;
