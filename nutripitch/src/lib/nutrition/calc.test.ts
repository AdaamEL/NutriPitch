import { describe, it, expect } from 'vitest'
import {
  computeBMR,
  computeTDEE,
  computeMacros,
  computeTargets,
  resolveTargets,
  type ProfileMetrics,
} from './calc'

// Cas de référence — valeurs vérifiées à la main.
const homme: ProfileMetrics = {
  age: 25,
  weight_kg: 75,
  height_cm: 180,
  gender: 'male',
  activity_level: 'moderate',
}
const femme: ProfileMetrics = {
  age: 30,
  weight_kg: 60,
  height_cm: 165,
  gender: 'female',
  activity_level: 'light',
}

describe('computeBMR (Mifflin-St Jeor)', () => {
  it('homme 75kg/180cm/25a → 1755', () => {
    // 10*75 + 6.25*180 - 5*25 + 5 = 750 + 1125 - 125 + 5
    expect(computeBMR(homme)).toBe(1755)
  })

  it('femme 60kg/165cm/30a → 1320.25', () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 600 + 1031.25 - 150 - 161
    expect(computeBMR(femme)).toBeCloseTo(1320.25, 2)
  })
})

describe('computeTDEE', () => {
  it('applique le facteur modéré 1.55', () => {
    expect(computeTDEE(homme)).toBeCloseTo(1755 * 1.55, 5) // 2720.25
  })
  it('applique le facteur léger 1.375', () => {
    expect(computeTDEE(femme)).toBeCloseTo(1320.25 * 1.375, 5)
  })
})

describe('computeMacros', () => {
  it('protéines 2g/kg, lipides 1g/kg, glucides = reste', () => {
    // daily 2320, poids 75 → prot 150 (600), lip 75 (675), carbs (2320-1275)/4 = 261.25
    expect(computeMacros(2320, 75)).toEqual({ protein_g: 150, fats_g: 75, carbs_g: 261 })
  })

  it('ne renvoie jamais de glucides négatifs', () => {
    const m = computeMacros(800, 80) // prot 640 + lip 720 = 1360 > 800
    expect(m.carbs_g).toBe(0)
    expect(m.protein_g).toBe(160)
    expect(m.fats_g).toBe(80)
  })
})

describe('computeTargets (mode auto)', () => {
  it('homme moderate — objectifs complets', () => {
    expect(computeTargets(homme)).toEqual({
      bmr: 1755,
      tdee: 2720, // round(2720.25)
      target_daily_calories: 2320, // round(2720.25 - 400)
      target_weekly_calories: 16240, // 2320 * 7
      protein_g: 150,
      fats_g: 75,
      carbs_g: 261,
    })
  })

  it('déficit paramétrable — maintien (0)', () => {
    expect(computeTargets(homme, 0).target_daily_calories).toBe(2720)
  })
})

describe('resolveTargets (mode manuel)', () => {
  it('respecte un objectif calorique manuel et recalcule les macros', () => {
    const t = resolveTargets(homme, {
      goal_mode: 'manual',
      manual: { target_daily_calories: 2200 },
    })
    expect(t.target_daily_calories).toBe(2200)
    expect(t.target_weekly_calories).toBe(15400)
    // macros recalculées sur 2200 : carbs (2200 - 600 - 675)/4 = 231.25
    expect(t.carbs_g).toBe(231)
  })

  it('surcharge une macro seule sans toucher aux calories auto', () => {
    const t = resolveTargets(homme, {
      goal_mode: 'manual',
      manual: { protein_g: 170 },
    })
    expect(t.target_daily_calories).toBe(2320) // reste auto
    expect(t.protein_g).toBe(170) // surchargée
    expect(t.carbs_g).toBe(261) // reste auto
  })

  it('mode auto ignore les surcharges', () => {
    const t = resolveTargets(homme, {
      goal_mode: 'auto',
      manual: { target_daily_calories: 9999 },
    })
    expect(t.target_daily_calories).toBe(2320)
  })
})
