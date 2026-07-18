'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { fetchProfile, upsertProfile } from '@/lib/profile'
import { calculateAllNutritionTargets } from '@/utils/nutritionCalculations'
import type { ActivityLevel, Gender, GoalMode } from '@/types/database'
import {
  Settings,
  LoaderCircle,
  TriangleAlert,
  CircleCheck,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react'
import { AppHeader } from '@/components/app-header'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const activityLabels: Record<ActivityLevel, string> = {
  sedentary: 'Sédentaire',
  light: 'Léger',
  moderate: 'Modéré (foot)',
  intense: 'Intense',
}

export function SettingsClient() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  // Champs
  const [gender, setGender] = useState<Gender>('male')
  const [age, setAge] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [activity, setActivity] = useState<ActivityLevel>('moderate')
  const [goalMode, setGoalMode] = useState<GoalMode>('auto')
  const [deficit, setDeficit] = useState('400')
  const [manualCalories, setManualCalories] = useState('')
  const [manualProtein, setManualProtein] = useState('')
  const [manualCarbs, setManualCarbs] = useState('')
  const [manualFats, setManualFats] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          router.replace('/')
          return
        }
        const p = await fetchProfile()
        if (!p) {
          router.replace('/onboarding')
          return
        }
        setGender(p.gender)
        setAge(String(p.age))
        setWeight(String(p.weight_kg))
        setHeight(String(p.height_cm))
        setActivity(p.activity_level)
        setGoalMode(p.goal_mode)
        setDeficit(String(p.daily_deficit))
        // Pré-remplit les surcharges manuelles avec les valeurs effectives
        const eff = calculateAllNutritionTargets(
          {
            gender: p.gender,
            age: p.age,
            weight_kg: p.weight_kg,
            height_cm: p.height_cm,
            activity_level: p.activity_level,
          },
          { goal_mode: p.goal_mode, deficit: p.daily_deficit }
        )
        setManualCalories(String(p.manual_daily_calories ?? eff.target_daily_calories))
        setManualProtein(String(p.manual_protein_g ?? eff.target_protein_g))
        setManualCarbs(String(p.manual_carbs_g ?? eff.target_carbs_g))
        setManualFats(String(p.manual_fats_g ?? eff.target_fats_g))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur de chargement')
      } finally {
        setLoading(false)
      }
    })()
  }, [router])

  // Aperçu live des objectifs effectifs
  const metricsValid = age && weight && height
  const preview = metricsValid
    ? calculateAllNutritionTargets(
        {
          gender,
          age: parseInt(age),
          weight_kg: parseFloat(weight),
          height_cm: parseInt(height),
          activity_level: activity,
        },
        {
          goal_mode: goalMode,
          deficit: parseInt(deficit) || 0,
          manual:
            goalMode === 'manual'
              ? {
                  target_daily_calories: manualCalories ? parseInt(manualCalories) : undefined,
                  protein_g: manualProtein ? parseInt(manualProtein) : undefined,
                  carbs_g: manualCarbs ? parseInt(manualCarbs) : undefined,
                  fats_g: manualFats ? parseInt(manualFats) : undefined,
                }
              : undefined,
        }
      )
    : null

  const handleSave = async () => {
    setError('')
    setSaved(false)
    if (!age || !weight || !height) {
      setError('Renseigne âge, poids et taille.')
      return
    }
    try {
      setSaving(true)
      await upsertProfile({
        gender,
        age: parseInt(age),
        weight_kg: parseFloat(weight),
        height_cm: parseInt(height),
        activity_level: activity,
        goal_mode: goalMode,
        daily_deficit: parseInt(deficit) || 0,
        manual_daily_calories: goalMode === 'manual' && manualCalories ? parseInt(manualCalories) : null,
        manual_protein_g: goalMode === 'manual' && manualProtein ? parseInt(manualProtein) : null,
        manual_carbs_g: goalMode === 'manual' && manualCarbs ? parseInt(manualCarbs) : null,
        manual_fats_g: goalMode === 'manual' && manualFats ? parseInt(manualFats) : null,
      })
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle className="size-10 animate-spin text-primary" aria-hidden />
      </div>
    )
  }

  const fieldClass =
    'h-12 w-full rounded-2xl border border-border bg-input/40 px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40'
  const labelClass = 'mb-1.5 block text-sm font-medium text-muted-foreground'

  return (
    <div className="min-h-screen pb-safe-nav">
      <AppHeader icon={Settings} title="Réglages" subtitle="Profil & objectifs" />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{error}</span>
          </div>
        )}
        {saved && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm text-foreground">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>Réglages enregistrés.</span>
          </div>
        )}

        {/* Mensurations */}
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-semibold tracking-tight">Mensurations</h2>

            <div>
              <span className={labelClass}>Genre</span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['male', 'female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={cn(
                      'h-11 rounded-2xl border-2 font-semibold transition-all active:scale-[0.98]',
                      gender === g
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-secondary/40 text-muted-foreground'
                    )}
                  >
                    {g === 'male' ? 'Homme' : 'Femme'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className={labelClass}>Âge</label>
                <input type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} className={fieldClass} />
              </div>
              <div>
                <label className={labelClass}>Poids (kg)</label>
                <input type="number" inputMode="decimal" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} className={fieldClass} />
              </div>
              <div>
                <label className={labelClass}>Taille (cm)</label>
                <input type="number" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} className={fieldClass} />
              </div>
            </div>

            <div>
              <span className={labelClass}>Niveau d&apos;activité</span>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(activityLabels) as ActivityLevel[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setActivity(a)}
                    className={cn(
                      'h-11 rounded-2xl border-2 text-sm font-semibold transition-all active:scale-[0.98]',
                      activity === a
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-secondary/40 text-muted-foreground'
                    )}
                  >
                    {activityLabels[a]}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Objectifs */}
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-semibold tracking-tight">Objectifs</h2>

            {/* Bascule auto/manuel */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-secondary p-1.5">
              <button
                type="button"
                onClick={() => setGoalMode('auto')}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]',
                  goalMode === 'auto' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                )}
              >
                <Sparkles className="size-4" aria-hidden />
                Auto
              </button>
              <button
                type="button"
                onClick={() => setGoalMode('manual')}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]',
                  goalMode === 'manual' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                )}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                Manuel
              </button>
            </div>

            {goalMode === 'auto' ? (
              <div>
                <label className={labelClass}>Déficit quotidien (kcal)</label>
                <input type="number" inputMode="numeric" value={deficit} onChange={(e) => setDeficit(e.target.value)} className={fieldClass} />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  400 = perte modérée · 0 = maintien · négatif = prise de masse
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Calories quotidiennes cible</label>
                  <input type="number" inputMode="numeric" value={manualCalories} onChange={(e) => setManualCalories(e.target.value)} className={fieldClass} />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className={labelClass}>Prot. (g)</label>
                    <input type="number" inputMode="numeric" value={manualProtein} onChange={(e) => setManualProtein(e.target.value)} className={fieldClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Gluc. (g)</label>
                    <input type="number" inputMode="numeric" value={manualCarbs} onChange={(e) => setManualCarbs(e.target.value)} className={fieldClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Lip. (g)</label>
                    <input type="number" inputMode="numeric" value={manualFats} onChange={(e) => setManualFats(e.target.value)} className={fieldClass} />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Aperçu des objectifs effectifs */}
        {preview && (
          <Card className="border-primary/25 bg-primary/5">
            <CardContent className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">Objectifs effectifs</h2>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tabular-nums text-primary">
                  {preview.target_daily_calories}
                </span>
                <span className="text-sm text-muted-foreground">kcal/jour · {preview.target_weekly_calories} kcal/sem</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-sm">
                <div>
                  <div className="font-bold tabular-nums text-protein">{preview.target_protein_g} g</div>
                  <div className="text-xs text-muted-foreground">Protéines</div>
                </div>
                <div>
                  <div className="font-bold tabular-nums text-carbs">{preview.target_carbs_g} g</div>
                  <div className="text-xs text-muted-foreground">Glucides</div>
                </div>
                <div>
                  <div className="font-bold tabular-nums text-fats">{preview.target_fats_g} g</div>
                  <div className="text-xs text-muted-foreground">Lipides</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-[15px] font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}
