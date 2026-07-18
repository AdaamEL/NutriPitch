-- NutriPitch — Calorie cycling : objectif calorique ajustable par jour.
-- Une ligne = une surcharge d'objectif pour une date donnée (sinon défaut profil).
-- Valeur absolue (kcal) → ne réécrit pas le passé si le profil change ensuite.
-- À coller dans Supabase → SQL Editor.

create table if not exists public.daily_targets (
  user_id uuid not null references auth.users (id) on delete cascade,
  target_date date not null,
  target_calories int not null check (target_calories > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, target_date)
);

alter table public.daily_targets enable row level security;

drop policy if exists "day_targets_select_own" on public.daily_targets;
create policy "day_targets_select_own" on public.daily_targets
  for select using (auth.uid() = user_id);

drop policy if exists "day_targets_insert_own" on public.daily_targets;
create policy "day_targets_insert_own" on public.daily_targets
  for insert with check (auth.uid() = user_id);

drop policy if exists "day_targets_update_own" on public.daily_targets;
create policy "day_targets_update_own" on public.daily_targets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "day_targets_delete_own" on public.daily_targets;
create policy "day_targets_delete_own" on public.daily_targets
  for delete using (auth.uid() = user_id);

-- Réutilise le trigger set_updated_at() créé en 0001.
drop trigger if exists trg_daily_targets_updated_at on public.daily_targets;
create trigger trg_daily_targets_updated_at
  before update on public.daily_targets
  for each row execute function public.set_updated_at();

notify pgrst, 'reload schema';
