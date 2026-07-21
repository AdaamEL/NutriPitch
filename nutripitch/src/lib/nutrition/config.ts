/**
 * NutriPitch — Constantes physiologiques centralisées.
 *
 * Source scientifique : recommandations de nutrition sportive ISSN / ACSM.
 * (Aucun standard « clinique UEFA » : ces valeurs viennent de la littérature
 *  en nutrition sportive et sont vérifiables.)
 *
 * RÈGLE : les fonctions de calcul (`calc.ts`) importent ces constantes,
 * elles ne les hardcodent jamais. Changer un objectif = changer une valeur ici.
 */

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense'
export type Gender = 'male' | 'female'

/** Facteurs d'activité appliqués au BMR pour obtenir le TDEE. */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55, // préréglé pour le foot amateur (entraînements + match)
  intense: 1.725,
}

/**
 * Déficit calorique journalier par défaut (kcal).
 * −400 kcal/j : déficit modéré, conservateur, orienté préservation musculaire.
 */
export const DEFAULT_DAILY_DEFICIT = 400

/**
 * Répartition des macros par kg de poids corporel (bouclier musculaire).
 * - Protéines : 2.0 g/kg (fourchette ISSN/ACSM validée : 1.6–2.2 g/kg).
 * - Lipides : 1.0 g/kg (plancher acceptable ; en dessous, risque hormonal).
 * - Glucides : le reste des calories disponibles (carburant de l'effort).
 */
export const PROTEIN_G_PER_KG = 2.0
export const FAT_G_PER_KG = 1.0

/** Densité énergétique des macronutriments (kcal par gramme). */
export const KCAL_PER_GRAM = {
  protein: 4,
  carbs: 4,
  fat: 9,
} as const

/** Coefficients de la formule Mifflin-St Jeor (métabolisme de base). */
export const MIFFLIN_ST_JEOR = {
  weight: 10,
  height: 6.25,
  age: 5,
  constantMale: 5,
  constantFemale: -161,
} as const

export const DAYS_PER_WEEK = 7

/**
 * Hydratation. Cible = poids × WATER_ML_PER_KG + bonus selon le type de jour
 * (transpiration à l'effort). Source : recommandations de nutrition sportive.
 */
// 25 ml/kg = eau de BOISSON (le reste des besoins vient de l'alimentation).
export const WATER_ML_PER_KG = 25
export const WATER_ACTIVITY_BONUS_ML: Record<ActivityLevel, number> = {
  sedentary: 0, // repos
  light: 300, // léger
  moderate: 600, // modéré (entraînement)
  intense: 1000, // match / intense
}
/** Volume estimé d'une gorgée (ml), pour l'ajout « à la louche ». */
export const GORGEE_ML = 30
