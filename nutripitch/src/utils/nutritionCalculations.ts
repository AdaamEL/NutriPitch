/**
 * NutriPitch - Moteur de Calculs Nutritionnels
 * Formules cliniques selon les standards UEFA et Mifflin-St Jeor
 */

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense';
export type Gender = 'male' | 'female';

export interface ProfileMetrics {
  age: number;
  weight_kg: number;
  height_cm: number;
  gender: Gender;
  activity_level: ActivityLevel;
}

interface NutritionTargets {
  bmr: number; // Basal Metabolic Rate (kcal/day)
  tdee: number; // Total Daily Energy Expenditure (kcal/day)
  target_daily_calories: number; // TDEE - 400 (déficit sain)
  target_weekly_calories: number; // daily * 7
  target_protein_g: number;
  target_carbs_g: number;
  target_fats_g: number;
  daily_protein_kcal: number;
  daily_carbs_kcal: number;
  daily_fats_kcal: number;
}

/**
 * Calcule le BMR (Basal Metabolic Rate) selon la formule Mifflin-St Jeor
 * 
 * Homme: BMR = (10 × poids_kg) + (6.25 × taille_cm) - (5 × age) + 5
 * Femme: BMR = (10 × poids_kg) + (6.25 × taille_cm) - (5 × age) - 161
 */
export function calculateBMR(metrics: ProfileMetrics): number {
  const { age, weight_kg, height_cm, gender } = metrics;
  
  const baseBMR = (10 * weight_kg) + (6.25 * height_cm) - (5 * age);
  
  return gender === 'male' 
    ? baseBMR + 5 
    : baseBMR - 161;
}

/**
 * Retourne le facteur d'activité selon le niveau
 * Sédentaire: 1.2 | Léger: 1.375 | Modéré/Foot: 1.55 | Intense: 1.725
 */
function getActivityFactor(activity_level: ActivityLevel): number {
  const activityFactors: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55, // Préréglé pour footballeurs
    intense: 1.725,
  };
  return activityFactors[activity_level];
}

/**
 * Calcule le TDEE (Total Daily Energy Expenditure)
 * TDEE = BMR × Facteur d'activité
 */
export function calculateTDEE(metrics: ProfileMetrics, bmr: number): number {
  const activityFactor = getActivityFactor(metrics.activity_level);
  return bmr * activityFactor;
}

/**
 * Calcule les objectifs caloriques journaliers et hebdomadaires
 * Cible journalière = TDEE - 400 kcal (déficit sain)
 * Cible hebdomadaire = Cible journalière × 7
 */
export function calculateCalorieTargets(tdee: number): {
  daily: number;
  weekly: number;
} {
  const dailyDeficit = 400; // kcal - déficit sain pour préserver le muscle
  const daily = tdee - dailyDeficit;
  const weekly = daily * 7;
  
  return { daily, weekly };
}

/**
 * Calcule les objectifs macronutriments selon standards UEFA
 * Pour déficit calorique avec protection musculaire:
 * 
 * Protéines (g): poids_kg × 2.0 (1g = 4 kcal)
 * Lipides (g): poids_kg × 1.0 (1g = 9 kcal)
 * Glucides (g): (Cible Journalière - ((Protéines × 4) + (Lipides × 9))) / 4
 */
export function calculateMacroTargets(
  daily_calories: number,
  weight_kg: number
): {
  protein_g: number;
  fats_g: number;
  carbs_g: number;
  protein_kcal: number;
  fats_kcal: number;
  carbs_kcal: number;
} {
  // Protéines: 2.0g par kg (standard UEFA pour déficit)
  const protein_g = weight_kg * 2.0;
  const protein_kcal = protein_g * 4;
  
  // Lipides: 1.0g par kg (minimum sain)
  const fats_g = weight_kg * 1.0;
  const fats_kcal = fats_g * 9;
  
  // Glucides: reste des calories disponibles
  const carbs_kcal = daily_calories - protein_kcal - fats_kcal;
  const carbs_g = carbs_kcal / 4;
  
  return {
    protein_g: Math.round(protein_g),
    fats_g: Math.round(fats_g),
    carbs_g: Math.round(carbs_g),
    protein_kcal: Math.round(protein_kcal),
    fats_kcal: Math.round(fats_kcal),
    carbs_kcal: Math.round(carbs_kcal),
  };
}

/**
 * Calcule tous les objectifs nutritionnels du profil utilisateur
 * Fonction principale appelée lors de l'onboarding
 */
export function calculateAllNutritionTargets(metrics: ProfileMetrics): NutritionTargets {
  const bmr = calculateBMR(metrics);
  const tdee = calculateTDEE(metrics, bmr);
  const { daily: target_daily_calories, weekly: target_weekly_calories } = calculateCalorieTargets(tdee);
  
  const macros = calculateMacroTargets(target_daily_calories, metrics.weight_kg);
  
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target_daily_calories: Math.round(target_daily_calories),
    target_weekly_calories: Math.round(target_weekly_calories),
    target_protein_g: macros.protein_g,
    target_carbs_g: macros.carbs_g,
    target_fats_g: macros.fats_g,
    daily_protein_kcal: macros.protein_kcal,
    daily_carbs_kcal: macros.carbs_kcal,
    daily_fats_kcal: macros.fats_kcal,
  };
}

/**
 * Calcule les macros restantes pour le jour
 */
export function calculateMacrosRemaining(
  target: {
    protein_g: number;
    carbs_g: number;
    fats_g: number;
  },
  consumed: {
    protein_g: number;
    carbs_g: number;
    fats_g: number;
  }
): {
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  protein_percentage: number;
  carbs_percentage: number;
  fats_percentage: number;
} {
  const protein_g = Math.max(0, target.protein_g - consumed.protein_g);
  const carbs_g = Math.max(0, target.carbs_g - consumed.carbs_g);
  const fats_g = Math.max(0, target.fats_g - consumed.fats_g);
  
  const protein_percentage = Math.round((consumed.protein_g / target.protein_g) * 100);
  const carbs_percentage = Math.round((consumed.carbs_g / target.carbs_g) * 100);
  const fats_percentage = Math.round((consumed.fats_g / target.fats_g) * 100);
  
  return {
    protein_g,
    carbs_g,
    fats_g,
    protein_percentage,
    carbs_percentage,
    fats_percentage,
  };
}

/**
 * Calcule les calories restantes pour le jour
 */
export function calculateCaloriesRemaining(
  target_daily_calories: number,
  consumed_calories: number
): {
  remaining: number;
  percentage: number;
  status: 'surplus' | 'on-track' | 'deficit';
} {
  const remaining = target_daily_calories - consumed_calories;
  const percentage = Math.round((consumed_calories / target_daily_calories) * 100);
  
  let status: 'surplus' | 'on-track' | 'deficit' = 'on-track';
  if (remaining < 0) status = 'surplus';
  if (percentage >= 100) status = 'deficit';
  
  return {
    remaining: Math.max(0, remaining),
    percentage,
    status,
  };
}

/**
 * Calcule la progression hebdomadaire (7 derniers jours)
 */
export function calculateWeeklyProgress(
  dailyLogs: Array<{ calories: number; date: string }>,
  target_weekly_calories: number
): {
  week_calories: number;
  remaining: number;
  percentage: number;
  daily_average: number;
  status: 'on-track' | 'under' | 'over';
} {
  const week_calories = dailyLogs.reduce((sum, log) => sum + log.calories, 0);
  const remaining = target_weekly_calories - week_calories;
  const percentage = Math.round((week_calories / target_weekly_calories) * 100);
  const daily_average = Math.round(week_calories / Math.max(1, dailyLogs.length));
  
  let status: 'on-track' | 'under' | 'over' = 'on-track';
  if (percentage < 90) status = 'under';
  if (percentage > 110) status = 'over';
  
  return {
    week_calories: Math.round(week_calories),
    remaining: Math.max(0, remaining),
    percentage,
    daily_average,
    status,
  };
}
