-- NutriPitch — Étape 1 : table user_profiles + RLS
-- À coller dans Supabase → SQL Editor.
--
-- ⚠️ Un ancien schéma `user_profiles` (sans `gender`) pouvait préexister ; un
-- `create table if not exists` l'aurait laissé tel quel (colonnes manquantes).
-- On repart donc d'une table propre. `cascade` ne retire que les contraintes FK
-- qui la référencent, pas les données de daily_logs / food_favorites.
drop table if exists public.user_profiles cascade;

create table public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  gender text not null check (gender in ('male', 'female')),
  age int not null check (age between 15 and 100),
  weight_kg numeric(5, 1) not null check (weight_kg > 0),
  height_cm int not null check (height_cm > 0),
  activity_level text not null
    check (activity_level in ('sedentary', 'light', 'moderate', 'intense')),
  goal_mode text not null default 'auto' check (goal_mode in ('auto', 'manual')),
  daily_deficit int not null default 400,
  -- Surcharges du mode manuel (null = recalcul auto depuis les mensurations)
  manual_daily_calories int,
  manual_protein_g int,
  manual_carbs_g int,
  manual_fats_g int
);

-- RLS : chaque utilisateur ne voit/écrit que sa propre ligne (id = auth.uid()).
alter table public.user_profiles enable row level security;

drop policy if exists "profiles_select_own" on public.user_profiles;
create policy "profiles_select_own" on public.user_profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.user_profiles;
create policy "profiles_insert_own" on public.user_profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.user_profiles;
create policy "profiles_update_own" on public.user_profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.user_profiles;
create policy "profiles_delete_own" on public.user_profiles
  for delete using (auth.uid() = id);

-- Maintien automatique de updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();
