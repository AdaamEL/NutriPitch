-- NutriPitch — Correctif : aligner les colonnes de daily_logs sur le code.
-- La table avait protein/carbs/fats ; le code, les types et food_favorites
-- utilisent protein_g/carbs_g/fats_g. Table vide → renommage sans risque.
-- À coller dans Supabase → SQL Editor.

alter table public.daily_logs rename column protein to protein_g;
alter table public.daily_logs rename column carbs  to carbs_g;
alter table public.daily_logs rename column fats   to fats_g;

-- Recharge le cache de schéma de PostgREST (au cas où il ne se rafraîchit pas seul).
notify pgrst, 'reload schema';
