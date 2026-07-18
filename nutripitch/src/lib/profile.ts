/**
 * NutriPitch — Accès au profil utilisateur (client browser, RLS-safe).
 *
 * Le profil est stocké dans `user_profiles` (scopé par `id = auth.uid()`).
 * Les objectifs effectifs sont calculés à la lecture via le moteur pur, en
 * respectant le mode auto/manuel.
 */

import { supabase } from '@/lib/supabase'
import { calculateAllNutritionTargets, type GoalOptions } from '@/utils/nutritionCalculations'
import type { ProfileMetrics } from '@/lib/nutrition/calc'
import type { UserProfile } from '@/types/database'

export function profileToMetrics(p: UserProfile): ProfileMetrics {
  return {
    age: p.age,
    weight_kg: p.weight_kg,
    height_cm: p.height_cm,
    gender: p.gender,
    activity_level: p.activity_level,
  }
}

export function profileToGoals(p: UserProfile): GoalOptions {
  return {
    goal_mode: p.goal_mode,
    deficit: p.daily_deficit,
    manual: {
      target_daily_calories: p.manual_daily_calories ?? undefined,
      protein_g: p.manual_protein_g ?? undefined,
      carbs_g: p.manual_carbs_g ?? undefined,
      fats_g: p.manual_fats_g ?? undefined,
    },
  }
}

/** Objectifs effectifs (auto ou manuel) d'un profil. */
export function getEffectiveTargets(p: UserProfile) {
  return calculateAllNutritionTargets(profileToMetrics(p), profileToGoals(p))
}

/** Charge le profil de l'utilisateur connecté (null si aucun / non connecté). */
export async function fetchProfile(): Promise<UserProfile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (error) throw error
  return data
}

export type ProfileInput = {
  gender: UserProfile['gender']
  age: number
  weight_kg: number
  height_cm: number
  activity_level: UserProfile['activity_level']
  goal_mode?: UserProfile['goal_mode']
  daily_deficit?: number
  manual_daily_calories?: number | null
  manual_protein_g?: number | null
  manual_carbs_g?: number | null
  manual_fats_g?: number | null
}

/** Crée ou met à jour le profil de l'utilisateur connecté (upsert sur l'id). */
export async function upsertProfile(input: ProfileInput): Promise<UserProfile> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({ id: user.id, ...input } as never, { onConflict: 'id' })
    .select()
    .single()

  if (error) throw error
  return data
}
