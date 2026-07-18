/**
 * NutriPitch — Objectif calorique par jour (calorie cycling).
 * Surcharge optionnelle, stockée par date dans `daily_targets` (RLS).
 */

import { supabase } from '@/lib/supabase'

/** Objectif surchargé pour une date (null si aucun → défaut profil). */
export async function fetchDayTarget(date: string): Promise<number | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('daily_targets')
    .select('target_calories')
    .eq('user_id', user.id)
    .eq('target_date', date)
    .maybeSingle()

  if (error) throw error
  return (data as { target_calories: number } | null)?.target_calories ?? null
}

/** Surcharges d'objectif sur une plage de dates → map { 'YYYY-MM-DD': kcal }. */
export async function fetchDayTargets(
  startDate: string,
  endDate: string
): Promise<Record<string, number>> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return {}

  const { data, error } = await supabase
    .from('daily_targets')
    .select('target_date, target_calories')
    .eq('user_id', user.id)
    .gte('target_date', startDate)
    .lte('target_date', endDate)

  if (error) throw error
  const rows = (data ?? []) as { target_date: string; target_calories: number }[]
  return Object.fromEntries(rows.map((r) => [r.target_date, r.target_calories]))
}

/** Définit/écrase l'objectif d'un jour. */
export async function upsertDayTarget(date: string, calories: number): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('daily_targets')
    .upsert(
      { user_id: user.id, target_date: date, target_calories: calories } as never,
      { onConflict: 'user_id,target_date' }
    )
  if (error) throw error
}

/** Retire la surcharge d'un jour (retour au défaut profil). */
export async function deleteDayTarget(date: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('daily_targets')
    .delete()
    .eq('user_id', user.id)
    .eq('target_date', date)
  if (error) throw error
}
