/**
 * NutriPitch — Helpers nutritionnels côté UI.
 *
 * Le cœur des calculs vit désormais dans `@/lib/nutrition/calc` (fonctions
 * pures, testées) qui importe les constantes de `@/lib/nutrition/config`.
 * Ce fichier ne garde que les helpers d'affichage (restant du jour, progression
 * hebdo) et un adaptateur vers l'ancienne forme d'objet attendue par l'UI.
 *
 * Source scientifique : recommandations ISSN / ACSM (nutrition sportive).
 */

import { computeTargets, resolveTargets } from '@/lib/nutrition/calc'
import { KCAL_PER_GRAM } from '@/lib/nutrition/config'
import type { ProfileMetrics } from '@/lib/nutrition/calc'

export type { ActivityLevel, Gender, ProfileMetrics } from '@/lib/nutrition/calc'
export { computeBMR as calculateBMR, computeTDEE as calculateTDEE } from '@/lib/nutrition/calc'

interface NutritionTargets {
  bmr: number
  tdee: number
  target_daily_calories: number
  target_weekly_calories: number
  target_protein_g: number
  target_carbs_g: number
  target_fats_g: number
  daily_protein_kcal: number
  daily_carbs_kcal: number
  daily_fats_kcal: number
}

/** Surcharges d'objectifs (mode manuel) persistées dans `user_profiles`. */
export interface GoalOptions {
  goal_mode?: 'auto' | 'manual'
  deficit?: number
  manual?: {
    target_daily_calories?: number
    protein_g?: number
    carbs_g?: number
    fats_g?: number
  }
}

/**
 * Objectifs nutritionnels du profil, dans la forme attendue par l'UI.
 * Prend en compte le mode auto/manuel si des options sont fournies.
 */
export function calculateAllNutritionTargets(
  metrics: ProfileMetrics,
  goals?: GoalOptions
): NutritionTargets {
  const t = goals ? resolveTargets(metrics, goals) : computeTargets(metrics)
  return {
    bmr: t.bmr,
    tdee: t.tdee,
    target_daily_calories: t.target_daily_calories,
    target_weekly_calories: t.target_weekly_calories,
    target_protein_g: t.protein_g,
    target_carbs_g: t.carbs_g,
    target_fats_g: t.fats_g,
    daily_protein_kcal: Math.round(t.protein_g * KCAL_PER_GRAM.protein),
    daily_carbs_kcal: Math.round(t.carbs_g * KCAL_PER_GRAM.carbs),
    daily_fats_kcal: Math.round(t.fats_g * KCAL_PER_GRAM.fat),
  }
}

/**
 * Applique un objectif calorique spécifique à un jour (calorie cycling).
 * Protéines & lipides restent constants (basés sur le poids) ; les glucides
 * absorbent l'écart. Ne modifie pas le profil, juste la vue du jour.
 */
export function applyDayCalories(
  base: NutritionTargets,
  dayCalories: number
): NutritionTargets {
  const carbs_kcal =
    dayCalories -
    base.target_protein_g * KCAL_PER_GRAM.protein -
    base.target_fats_g * KCAL_PER_GRAM.fat
  const target_carbs_g = Math.max(0, Math.round(carbs_kcal / KCAL_PER_GRAM.carbs))
  return {
    ...base,
    target_daily_calories: dayCalories,
    target_weekly_calories: base.target_weekly_calories,
    target_carbs_g,
    daily_carbs_kcal: target_carbs_g * KCAL_PER_GRAM.carbs,
  }
}

/** Macros restantes pour le jour (valeurs + pourcentages consommés). */
export function calculateMacrosRemaining(
  target: { protein_g: number; carbs_g: number; fats_g: number },
  consumed: { protein_g: number; carbs_g: number; fats_g: number }
) {
  const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0)
  return {
    protein_g: Math.max(0, target.protein_g - consumed.protein_g),
    carbs_g: Math.max(0, target.carbs_g - consumed.carbs_g),
    fats_g: Math.max(0, target.fats_g - consumed.fats_g),
    protein_percentage: pct(consumed.protein_g, target.protein_g),
    carbs_percentage: pct(consumed.carbs_g, target.carbs_g),
    fats_percentage: pct(consumed.fats_g, target.fats_g),
  }
}

/** Calories restantes pour le jour. */
export function calculateCaloriesRemaining(
  target_daily_calories: number,
  consumed_calories: number
): {
  remaining: number
  percentage: number
  status: 'surplus' | 'on-track' | 'deficit'
} {
  const remaining = target_daily_calories - consumed_calories
  const percentage =
    target_daily_calories > 0
      ? Math.round((consumed_calories / target_daily_calories) * 100)
      : 0

  let status: 'surplus' | 'on-track' | 'deficit' = 'on-track'
  if (remaining < 0) status = 'surplus'
  if (percentage >= 100) status = 'deficit'

  return { remaining: Math.max(0, remaining), percentage, status }
}

/** Progression hebdomadaire (7 derniers jours). */
export function calculateWeeklyProgress(
  dailyLogs: Array<{ calories: number; date: string }>,
  target_weekly_calories: number
): {
  week_calories: number
  remaining: number
  percentage: number
  daily_average: number
  status: 'on-track' | 'under' | 'over'
} {
  const week_calories = dailyLogs.reduce((sum, log) => sum + log.calories, 0)
  const remaining = target_weekly_calories - week_calories
  const percentage =
    target_weekly_calories > 0
      ? Math.round((week_calories / target_weekly_calories) * 100)
      : 0
  const daily_average = Math.round(week_calories / Math.max(1, dailyLogs.length))

  let status: 'on-track' | 'under' | 'over' = 'on-track'
  if (percentage < 90) status = 'under'
  if (percentage > 110) status = 'over'

  return {
    week_calories: Math.round(week_calories),
    remaining: Math.max(0, remaining),
    percentage,
    daily_average,
    status,
  }
}
