/**
 * NutriPitch — Moteur de calculs nutritionnels (fonctions pures, testables).
 *
 * Aucune dépendance à la BDD ni à l'UI. Toutes les constantes viennent de
 * `config.ts`. C'est ce module qui est couvert par les tests unitaires : ta
 * propre nutrition en dépend, il doit être juste.
 */

import {
  ACTIVITY_FACTORS,
  DAYS_PER_WEEK,
  DEFAULT_DAILY_DEFICIT,
  FAT_G_PER_KG,
  KCAL_PER_GRAM,
  MIFFLIN_ST_JEOR,
  PROTEIN_G_PER_KG,
  WATER_ACTIVITY_BONUS_ML,
  WATER_ML_PER_KG,
  type ActivityLevel,
  type Gender,
} from './config'

export type { ActivityLevel, Gender }

export interface ProfileMetrics {
  age: number
  weight_kg: number
  height_cm: number
  gender: Gender
  activity_level: ActivityLevel
}

export interface MacroTargets {
  protein_g: number
  carbs_g: number
  fats_g: number
}

export interface NutritionTargets extends MacroTargets {
  bmr: number
  tdee: number
  target_daily_calories: number
  target_weekly_calories: number
}

/**
 * BMR (Basal Metabolic Rate) — formule Mifflin-St Jeor.
 * Homme : (10 × poids) + (6.25 × taille) − (5 × âge) + 5
 * Femme : (10 × poids) + (6.25 × taille) − (5 × âge) − 161
 */
export function computeBMR({ age, weight_kg, height_cm, gender }: ProfileMetrics): number {
  const base =
    MIFFLIN_ST_JEOR.weight * weight_kg +
    MIFFLIN_ST_JEOR.height * height_cm -
    MIFFLIN_ST_JEOR.age * age
  const constant =
    gender === 'male' ? MIFFLIN_ST_JEOR.constantMale : MIFFLIN_ST_JEOR.constantFemale
  return base + constant
}

/** TDEE (Total Daily Energy Expenditure) = BMR × facteur d'activité. */
export function computeTDEE(metrics: ProfileMetrics, bmr = computeBMR(metrics)): number {
  return bmr * ACTIVITY_FACTORS[metrics.activity_level]
}

/**
 * Répartition des macros à partir d'un objectif calorique et du poids.
 * Protéines & lipides sont fixées en g/kg ; les glucides absorbent le reste.
 * Les glucides ne peuvent pas être négatifs (objectif calorique trop bas).
 */
export function computeMacros(daily_calories: number, weight_kg: number): MacroTargets {
  const protein_g = PROTEIN_G_PER_KG * weight_kg
  const fats_g = FAT_G_PER_KG * weight_kg
  const carbs_kcal =
    daily_calories - protein_g * KCAL_PER_GRAM.protein - fats_g * KCAL_PER_GRAM.fat
  const carbs_g = Math.max(0, carbs_kcal / KCAL_PER_GRAM.carbs)
  return {
    protein_g: Math.round(protein_g),
    fats_g: Math.round(fats_g),
    carbs_g: Math.round(carbs_g),
  }
}

/**
 * Objectifs complets calculés depuis les mensurations (mode « auto »).
 * `deficit` permet de passer d'un déficit à un maintien (0) ou une prise (< 0).
 */
export function computeTargets(
  metrics: ProfileMetrics,
  deficit: number = DEFAULT_DAILY_DEFICIT
): NutritionTargets {
  const bmr = computeBMR(metrics)
  const tdee = computeTDEE(metrics, bmr)
  const target_daily_calories = Math.round(tdee - deficit)
  const macros = computeMacros(target_daily_calories, metrics.weight_kg)
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target_daily_calories,
    target_weekly_calories: target_daily_calories * DAYS_PER_WEEK,
    ...macros,
  }
}

/**
 * Cible d'hydratation du jour (en ml) : poids × ml/kg + bonus selon le type
 * de journée (repos/léger/modéré/match). Fonction pure, testable.
 */
export function computeWaterTarget(weight_kg: number, activity: ActivityLevel): number {
  return Math.round(weight_kg * WATER_ML_PER_KG + WATER_ACTIVITY_BONUS_ML[activity])
}

/**
 * Résout les objectifs effectifs selon le mode.
 * - `auto`   : recalcule tout depuis les mensurations.
 * - `manual` : respecte les valeurs fournies (calories et/ou macros), et ne
 *   recalcule que ce qui n'a pas été surchargé.
 */
export function resolveTargets(
  metrics: ProfileMetrics,
  options: {
    goal_mode?: 'auto' | 'manual'
    deficit?: number
    manual?: Partial<Pick<NutritionTargets, 'target_daily_calories' | 'protein_g' | 'carbs_g' | 'fats_g'>>
  } = {}
): NutritionTargets {
  const auto = computeTargets(metrics, options.deficit)
  if (options.goal_mode !== 'manual' || !options.manual) return auto

  const daily = options.manual.target_daily_calories ?? auto.target_daily_calories
  const baseMacros =
    options.manual.target_daily_calories != null
      ? computeMacros(daily, metrics.weight_kg)
      : auto
  return {
    ...auto,
    target_daily_calories: daily,
    target_weekly_calories: daily * DAYS_PER_WEEK,
    protein_g: options.manual.protein_g ?? baseMacros.protein_g,
    carbs_g: options.manual.carbs_g ?? baseMacros.carbs_g,
    fats_g: options.manual.fats_g ?? baseMacros.fats_g,
  }
}
