/**
 * NutriPitch — Hydratation : suivi du volume d'eau bu par jour.
 * Un compteur accumulé par date dans `daily_water` (RLS, scopé user).
 */

import { supabase } from '@/lib/supabase'

/** Volume bu (ml) pour une date (0 si aucune ligne). */
export async function fetchWaterIntake(date: string): Promise<number> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  const { data, error } = await supabase
    .from('daily_water')
    .select('water_ml')
    .eq('user_id', user.id)
    .eq('water_date', date)
    .maybeSingle()

  if (error) throw error
  return (data as { water_ml: number } | null)?.water_ml ?? 0
}

/** Volumes bus sur une plage de dates → map { 'YYYY-MM-DD': ml }. */
export async function fetchWaterIntakes(
  startDate: string,
  endDate: string
): Promise<Record<string, number>> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return {}

  const { data, error } = await supabase
    .from('daily_water')
    .select('water_date, water_ml')
    .eq('user_id', user.id)
    .gte('water_date', startDate)
    .lte('water_date', endDate)

  if (error) throw error
  const rows = (data ?? []) as { water_date: string; water_ml: number }[]
  return Object.fromEntries(rows.map((r) => [r.water_date, r.water_ml]))
}

/**
 * Ajoute (ou retire si négatif) un volume au compteur du jour, jamais < 0.
 * Lecture-puis-écriture : suffisant pour un usage mono-utilisateur ; on désactive
 * les boutons pendant l'attente côté UI pour éviter les doubles-clics concurrents.
 * Renvoie le nouveau total.
 */
export async function addWater(date: string, deltaMl: number): Promise<number> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const current = await fetchWaterIntake(date)
  const next = Math.max(0, current + Math.round(deltaMl))

  const { error } = await supabase
    .from('daily_water')
    .upsert(
      { user_id: user.id, water_date: date, water_ml: next } as never,
      { onConflict: 'user_id,water_date' }
    )
  if (error) throw error
  return next
}

/** Remet le compteur du jour à zéro (supprime la ligne). */
export async function resetWater(date: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('daily_water')
    .delete()
    .eq('user_id', user.id)
    .eq('water_date', date)
  if (error) throw error
}
