-- NutriPitch — Étape 2 : daily_logs (entry_type + FK nullable) + RLS complète
-- À coller dans Supabase → SQL Editor. Idempotent.

-- 1) Colonnes daily_logs : type d'entrée + lien (nullable) vers le favori source.
--    La vérité nutritionnelle reste figée dans le log (snapshot), la FK ne sert
--    qu'au confort UX (« re-add en un clic »).
alter table public.daily_logs
  add column if not exists entry_type text not null default 'manual'
    check (entry_type in ('favorite', 'manual', 'ai'));

alter table public.daily_logs
  add column if not exists food_favorite_id uuid
    references public.food_favorites (id) on delete set null;

create index if not exists idx_daily_logs_user_date
  on public.daily_logs (user_id, log_date);

-- 2) RLS sur food_favorites — chaque user ne touche que ses aliments.
alter table public.food_favorites enable row level security;

drop policy if exists "favorites_select_own" on public.food_favorites;
create policy "favorites_select_own" on public.food_favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.food_favorites;
create policy "favorites_insert_own" on public.food_favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_update_own" on public.food_favorites;
create policy "favorites_update_own" on public.food_favorites
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.food_favorites;
create policy "favorites_delete_own" on public.food_favorites
  for delete using (auth.uid() = user_id);

-- 3) RLS sur daily_logs — chaque user ne touche que ses logs.
alter table public.daily_logs enable row level security;

drop policy if exists "logs_select_own" on public.daily_logs;
create policy "logs_select_own" on public.daily_logs
  for select using (auth.uid() = user_id);

drop policy if exists "logs_insert_own" on public.daily_logs;
create policy "logs_insert_own" on public.daily_logs
  for insert with check (auth.uid() = user_id);

drop policy if exists "logs_update_own" on public.daily_logs;
create policy "logs_update_own" on public.daily_logs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "logs_delete_own" on public.daily_logs;
create policy "logs_delete_own" on public.daily_logs
  for delete using (auth.uid() = user_id);
