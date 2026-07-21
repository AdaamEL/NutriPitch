-- NutriPitch — Hydratation : compteur d'eau bue par jour.
-- Une ligne = volume cumulé (ml) pour une date donnée (sinon 0).
-- À coller dans Supabase → SQL Editor.

create table if not exists public.daily_water (
  user_id uuid not null references auth.users (id) on delete cascade,
  water_date date not null,
  water_ml int not null default 0 check (water_ml >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, water_date)
);

alter table public.daily_water enable row level security;

drop policy if exists "daily_water_select_own" on public.daily_water;
create policy "daily_water_select_own" on public.daily_water
  for select using (auth.uid() = user_id);

drop policy if exists "daily_water_insert_own" on public.daily_water;
create policy "daily_water_insert_own" on public.daily_water
  for insert with check (auth.uid() = user_id);

drop policy if exists "daily_water_update_own" on public.daily_water;
create policy "daily_water_update_own" on public.daily_water
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "daily_water_delete_own" on public.daily_water;
create policy "daily_water_delete_own" on public.daily_water
  for delete using (auth.uid() = user_id);

-- Réutilise le trigger set_updated_at() créé en 0001.
drop trigger if exists trg_daily_water_updated_at on public.daily_water;
create trigger trg_daily_water_updated_at
  before update on public.daily_water
  for each row execute function public.set_updated_at();

notify pgrst, 'reload schema';
