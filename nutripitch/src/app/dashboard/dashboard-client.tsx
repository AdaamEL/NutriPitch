'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { calculateCaloriesRemaining, calculateMacrosRemaining, calculateAllNutritionTargets, applyDayCalories } from '@/utils/nutritionCalculations'
import { fetchProfile, getEffectiveTargets } from '@/lib/profile'
import { fetchDayTarget, upsertDayTarget, deleteDayTarget } from '@/lib/day-target'
import { fetchWaterIntake, addWater, resetWater } from '@/lib/water'
import type { FoodFavorite, DailyLog, UserProfile } from '@/types/database'
import { computeWaterTarget, type ActivityLevel } from '@/lib/nutrition/calc'
import { GORGEE_ML } from '@/lib/nutrition/config'
import Link from 'next/link'
import { LayoutDashboard, Plus, Clock, X, LoaderCircle, TriangleAlert, Settings, RotateCcw, Droplet } from 'lucide-react'
import { AppHeader } from '@/components/app-header'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function DashboardClient() {
  const router = useRouter()
  const [favorites, setFavorites] = useState<FoodFavorite[]>([])
  const [todayLogs, setTodayLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [profile, setProfile] = useState<UserProfile | null>(null)

  // Objectif calorique du jour (calorie cycling) : surcharge optionnelle
  const [dayOverride, setDayOverride] = useState<number | null>(null)
  const [dayEditing, setDayEditing] = useState(false)
  const [dayCustom, setDayCustom] = useState('')

  // Hydratation du jour
  const [waterMl, setWaterMl] = useState(0)
  const [waterSaving, setWaterSaving] = useState(false)
  const [waterCustom, setWaterCustom] = useState('')
  const [waterGorgees, setWaterGorgees] = useState('')

  // Ajout manuel (calories requises, macros optionnelles)
  const [manualName, setManualName] = useState('')
  const [manualCalories, setManualCalories] = useState('')
  const [manualProtein, setManualProtein] = useState('')
  const [manualCarbs, setManualCarbs] = useState('')
  const [manualFats, setManualFats] = useState('')
  const [manualSaving, setManualSaving] = useState(false)

  // Calcul des totaux du jour
  const totalCalories = todayLogs.reduce((sum, log) => sum + log.calories, 0)
  const totalProtein = todayLogs.reduce((sum, log) => sum + log.protein_g, 0)
  const totalCarbs = todayLogs.reduce((sum, log) => sum + log.carbs_g, 0)
  const totalFats = todayLogs.reduce((sum, log) => sum + log.fats_g, 0)
  const baseTargets = profile ? getEffectiveTargets(profile) : null
  const nutritionTargets = baseTargets
    ? dayOverride != null
      ? applyDayCalories(baseTargets, dayOverride)
      : baseTargets
    : null

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          throw new Error('Not authenticated')
        }

        // Profil depuis user_profiles (redirige vers l'onboarding si absent)
        const userProfile = await fetchProfile()
        if (!userProfile) {
          router.replace('/onboarding')
          return
        }
        setProfile(userProfile)

        // Surcharge d'objectif pour aujourd'hui (si définie)
        setDayOverride(await fetchDayTarget(new Date().toISOString().split('T')[0]))

        // Volume d'eau déjà bu aujourd'hui
        setWaterMl(await fetchWaterIntake(new Date().toISOString().split('T')[0]))

        // Fetch favorites
        const { data: favoritesData, error: favoritesError } = await supabase
          .from('food_favorites')
          .select('*')
          .eq('user_id', user.id)

        if (favoritesError) throw favoritesError
        setFavorites(favoritesData || [])

        // Fetch today's logs
        const today = new Date().toISOString().split('T')[0]
        const { data: logsData, error: logsError } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', user.id)
          .eq('log_date', today)
          .order('created_at', { ascending: false })

        if (logsError) throw logsError
        setTodayLogs(logsData || [])
      } catch (err) {
        console.error('Dashboard error:', err)
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const refreshTodayLogs = async (userId: string) => {
    const today = new Date().toISOString().split('T')[0]
    const { data: logsData } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('log_date', today)
      .order('created_at', { ascending: false })
    setTodayLogs(logsData || [])
  }

  const handleAddFavorite = async (favorite: FoodFavorite) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const today = new Date().toISOString().split('T')[0]

      // Snapshot des macros dans le log ; FK vers le favori pour le confort UX.
      const { error } = await supabase.from('daily_logs').insert({
        user_id: user.id,
        log_date: today,
        food_name: favorite.name,
        calories: favorite.calories,
        protein_g: favorite.protein_g,
        carbs_g: favorite.carbs_g,
        fats_g: favorite.fats_g,
        entry_type: 'favorite',
        food_favorite_id: favorite.id,
      } as never)

      if (error) throw error
      await refreshTodayLogs(user.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add food')
    }
  }

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault()
    const calories = parseInt(manualCalories, 10)
    if (Number.isNaN(calories) || calories <= 0) {
      setError('Entre un nombre de calories valide.')
      return
    }
    try {
      setManualSaving(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const today = new Date().toISOString().split('T')[0]
      const { error } = await supabase.from('daily_logs').insert({
        user_id: user.id,
        log_date: today,
        food_name: manualName.trim() || 'Entrée manuelle',
        calories,
        protein_g: parseInt(manualProtein, 10) || 0,
        carbs_g: parseInt(manualCarbs, 10) || 0,
        fats_g: parseInt(manualFats, 10) || 0,
        entry_type: 'manual',
      } as never)

      if (error) throw error
      setManualName('')
      setManualCalories('')
      setManualProtein('')
      setManualCarbs('')
      setManualFats('')
      setError('')
      await refreshTodayLogs(user.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add food')
    } finally {
      setManualSaving(false)
    }
  }

  const handleDeleteLog = async (logId: string) => {
    try {
      const { error } = await supabase
        .from('daily_logs')
        .delete()
        .eq('id', logId)

      if (error) throw error

      setTodayLogs(todayLogs.filter(log => log.id !== logId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete log')
    }
  }

  const handleSetDayTarget = async (calories: number) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      await upsertDayTarget(today, calories)
      setDayOverride(calories)
      setDayEditing(false)
      setDayCustom('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set day target')
    }
  }

  const handleResetDayTarget = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      await deleteDayTarget(today)
      setDayOverride(null)
      setDayEditing(false)
      setDayCustom('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset day target')
    }
  }

  // Ajoute (ou retire) un volume d'eau ; boutons désactivés pendant l'écriture
  // pour éviter les doubles-clics concurrents (lecture-puis-écriture non atomique).
  const handleAddWater = async (deltaMl: number) => {
    if (waterSaving) return
    setWaterSaving(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      setWaterMl(await addWater(today, deltaMl))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add water')
    } finally {
      setWaterSaving(false)
    }
  }

  const handleResetWater = async () => {
    if (waterSaving) return
    setWaterSaving(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      await resetWater(today)
      setWaterMl(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset water')
    } finally {
      setWaterSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle className="size-10 animate-spin text-primary" aria-hidden />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="p-4 pt-safe">
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <span>Profil introuvable. Merci de compléter l&apos;onboarding.</span>
        </div>
      </div>
    )
  }

  const caloriesRemaining = calculateCaloriesRemaining(
    nutritionTargets?.target_daily_calories ?? 0,
    totalCalories
  )

  const macrosRemaining = calculateMacrosRemaining(
    {
      protein_g: nutritionTargets?.target_protein_g ?? 0,
      carbs_g: nutritionTargets?.target_carbs_g ?? 0,
      fats_g: nutritionTargets?.target_fats_g ?? 0,
    },
    {
      protein_g: totalProtein,
      carbs_g: totalCarbs,
      fats_g: totalFats,
    }
  )

  // Circular progress
  const circumference = 2 * Math.PI * 45
  const offset = circumference - (caloriesRemaining.percentage / 100) * circumference

  const today = new Date()
  const dayName = today.toLocaleDateString('fr-FR', { weekday: 'long' })
  const dateStr = today.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

  // Presets de calorie cycling : objectif calculé pour chaque type de journée.
  const dayPresets = (
    [
      { key: 'sedentary', label: 'Repos' },
      { key: 'light', label: 'Léger' },
      { key: 'moderate', label: 'Modéré' },
      { key: 'intense', label: 'Match' },
    ] as { key: ActivityLevel; label: string }[]
  ).map((p) => ({
    ...p,
    calories: calculateAllNutritionTargets(
      {
        gender: profile.gender,
        age: profile.age,
        weight_kg: profile.weight_kg,
        height_cm: profile.height_cm,
        activity_level: p.key,
      },
      { goal_mode: 'auto', deficit: profile.daily_deficit }
    ).target_daily_calories,
  }))

  // Type de journée effectif pour l'hydratation : si un preset de cycling est
  // actif (calories = preset), on prend son niveau ; sinon celui du profil.
  const activeDayPreset = dayOverride != null ? dayPresets.find((p) => p.calories === dayOverride) : undefined
  const waterActivity: ActivityLevel = activeDayPreset?.key ?? profile.activity_level
  const waterTarget = computeWaterTarget(profile.weight_kg, waterActivity)
  const waterRemaining = Math.max(0, waterTarget - waterMl)
  const waterPct = waterTarget > 0 ? Math.min(100, Math.round((waterMl / waterTarget) * 100)) : 0

  const macros = [
    {
      label: 'Protéines',
      value: Math.round(totalProtein),
      target: nutritionTargets?.target_protein_g ?? 0,
      percent: macrosRemaining.protein_percentage,
      className: 'text-protein',
    },
    {
      label: 'Glucides',
      value: Math.round(totalCarbs),
      target: nutritionTargets?.target_carbs_g ?? 0,
      percent: macrosRemaining.carbs_percentage,
      className: 'text-carbs',
    },
    {
      label: 'Lipides',
      value: Math.round(totalFats),
      target: nutritionTargets?.target_fats_g ?? 0,
      percent: macrosRemaining.fats_percentage,
      className: 'text-fats',
    },
  ]

  return (
    <div className="min-h-screen pb-safe-nav">
      <AppHeader
        icon={LayoutDashboard}
        title="Aujourd'hui"
        subtitle={`${dayName} · ${dateStr}`}
        action={
          <Link
            href="/settings"
            aria-label="Réglages"
            className="grid size-10 shrink-0 place-items-center rounded-2xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
          >
            <Settings className="size-5" aria-hidden />
          </Link>
        }
      />

      <div className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {/* Anneau calories */}
        <Card>
          <CardContent className="flex flex-col items-center py-8">
            <div className="relative mb-6 size-52">
              <svg className="size-full -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="45"
                  fill="none"
                  className="text-muted"
                  stroke="currentColor"
                  strokeWidth="10"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="45"
                  fill="none"
                  className="text-primary transition-all duration-700"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-5xl font-bold tabular-nums tracking-tight text-foreground">
                  {Math.max(0, caloriesRemaining.remaining)}
                </div>
                <div className="mt-1 text-xs font-medium text-muted-foreground">
                  kcal restantes
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground tabular-nums">{totalCalories}</span>
              {' / '}
              {nutritionTargets?.target_daily_calories ?? 0} kcal consommées
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {caloriesRemaining.percentage}% de l&apos;objectif
            </p>
          </CardContent>
        </Card>

        {/* Objectif du jour — calorie cycling */}
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Objectif du jour</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {dayOverride != null ? (
                    <span className="text-primary">Ajusté · {dayOverride} kcal</span>
                  ) : (
                    <>Défaut du profil · {baseTargets?.target_daily_calories ?? 0} kcal</>
                  )}
                </p>
              </div>
              <button
                onClick={() => setDayEditing((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-2xl border border-border px-3.5 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.97]"
              >
                {dayEditing ? 'Fermer' : 'Ajuster'}
              </button>
            </div>

            {dayEditing && (
              <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="grid grid-cols-2 gap-2.5">
                  {dayPresets.map((p) => {
                    const active = dayOverride === p.calories
                    return (
                      <button
                        key={p.key}
                        onClick={() => handleSetDayTarget(p.calories)}
                        className={cn(
                          'flex flex-col items-start rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98]',
                          active
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-secondary/40 hover:border-muted-foreground/40'
                        )}
                      >
                        <span className="text-sm font-semibold text-foreground">{p.label}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{p.calories} kcal</span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex gap-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={dayCustom}
                    onChange={(e) => setDayCustom(e.target.value)}
                    placeholder="Valeur perso (kcal)"
                    className="h-11 flex-1 rounded-2xl border border-border bg-input/40 px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40"
                  />
                  <button
                    onClick={() => {
                      const v = parseInt(dayCustom, 10)
                      if (!Number.isNaN(v) && v > 0) handleSetDayTarget(v)
                    }}
                    disabled={!dayCustom}
                    className="flex h-11 items-center justify-center rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.97] disabled:opacity-40"
                  >
                    OK
                  </button>
                </div>

                {dayOverride != null && (
                  <button
                    onClick={handleResetDayTarget}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-border text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-[0.98]"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    Revenir à l&apos;objectif du profil
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hydratation */}
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-protein/15 text-protein">
                  <Droplet className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Hydratation</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {waterMl} / {waterTarget} ml
                    <span className="text-muted-foreground/60">
                      {' · '}
                      {activeDayPreset ? activeDayPreset.label.toLowerCase() : 'profil'}
                    </span>
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold tabular-nums text-foreground">{waterPct}%</span>
            </div>

            {/* Barre de progression */}
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-protein transition-all duration-500"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {waterRemaining > 0 ? `Reste ${waterRemaining} ml à boire` : 'Objectif atteint 💧'}
            </p>

            {/* Ajout */}
            <div className="mt-4 space-y-2.5">
              <button
                onClick={() => handleAddWater(500)}
                disabled={waterSaving}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-protein/15 text-sm font-semibold text-protein transition-all hover:bg-protein/25 active:scale-[0.98] disabled:opacity-40"
              >
                <Droplet className="size-4" aria-hidden />
                Bouteille +500 ml
              </button>

              <div className="flex gap-2.5">
                <input
                  type="number"
                  inputMode="numeric"
                  value={waterCustom}
                  onChange={(e) => setWaterCustom(e.target.value)}
                  placeholder="Volume libre (ml)"
                  className="h-11 flex-1 rounded-2xl border border-border bg-input/40 px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40"
                />
                <button
                  onClick={() => {
                    const v = parseInt(waterCustom, 10)
                    if (!Number.isNaN(v) && v > 0) {
                      handleAddWater(v)
                      setWaterCustom('')
                    }
                  }}
                  disabled={!waterCustom || waterSaving}
                  className="flex h-11 items-center justify-center rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.97] disabled:opacity-40"
                >
                  OK
                </button>
              </div>

              <div className="flex gap-2.5">
                <input
                  type="number"
                  inputMode="numeric"
                  value={waterGorgees}
                  onChange={(e) => setWaterGorgees(e.target.value)}
                  placeholder={`Gorgées (~${GORGEE_ML} ml pièce)`}
                  className="h-11 flex-1 rounded-2xl border border-border bg-input/40 px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40"
                />
                <button
                  onClick={() => {
                    const n = parseInt(waterGorgees, 10)
                    if (!Number.isNaN(n) && n > 0) {
                      handleAddWater(n * GORGEE_ML)
                      setWaterGorgees('')
                    }
                  }}
                  disabled={!waterGorgees || waterSaving}
                  className="flex h-11 items-center justify-center rounded-2xl bg-secondary px-4 text-sm font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.97] disabled:opacity-40"
                >
                  Ajouter
                </button>
              </div>

              {waterMl > 0 && (
                <button
                  onClick={handleResetWater}
                  disabled={waterSaving}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-border text-sm font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-[0.98] disabled:opacity-40"
                >
                  <RotateCcw className="size-4" aria-hidden />
                  Réinitialiser
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Grille macros */}
        <div className="grid grid-cols-3 gap-3">
          {macros.map((macro) => (
            <Card key={macro.label}>
              <CardContent className="p-4">
                <div className="mb-2.5 text-xs font-semibold text-muted-foreground">
                  {macro.label}
                </div>
                <div className="mb-3 flex items-baseline gap-1">
                  <span className={cn('text-2xl font-bold tabular-nums', macro.className)}>
                    {macro.value}
                  </span>
                  <span className="text-xs text-muted-foreground">g</span>
                </div>
                <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full bg-current transition-all duration-700', macro.className)}
                    style={{ width: `${Math.min(100, macro.percent)}%` }}
                  />
                </div>
                <div className="text-[11px] text-muted-foreground tabular-nums">
                  {macro.percent}% · {macro.target}g
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Ajout manuel — filet pour tout ce qui n'est pas en favori */}
        <Card>
          <CardContent>
            <h2 className="mb-4 text-base font-semibold tracking-tight">Ajout manuel</h2>
            <form onSubmit={handleAddManual} className="space-y-2.5">
              <div className="flex gap-2.5">
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nom (optionnel)"
                  className="h-12 flex-1 rounded-2xl border border-border bg-input/40 px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={manualCalories}
                  onChange={(e) => setManualCalories(e.target.value)}
                  placeholder="kcal"
                  required
                  className="h-12 w-24 rounded-2xl border border-border bg-input/40 px-4 text-[15px] font-semibold text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <input type="number" inputMode="numeric" value={manualProtein} onChange={(e) => setManualProtein(e.target.value)} placeholder="Prot. (g)" className="h-11 w-full rounded-2xl border border-border bg-input/40 px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40" />
                <input type="number" inputMode="numeric" value={manualCarbs} onChange={(e) => setManualCarbs(e.target.value)} placeholder="Gluc. (g)" className="h-11 w-full rounded-2xl border border-border bg-input/40 px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40" />
                <input type="number" inputMode="numeric" value={manualFats} onChange={(e) => setManualFats(e.target.value)} placeholder="Lip. (g)" className="h-11 w-full rounded-2xl border border-border bg-input/40 px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40" />
              </div>
              <button
                type="submit"
                disabled={manualSaving || !manualCalories}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-40"
              >
                {manualSaving ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <>
                    <Plus className="size-4" strokeWidth={2.5} aria-hidden />
                    Ajouter au compteur
                  </>
                )}
              </button>
            </form>
          </CardContent>
        </Card>

        {/* Ajout rapide */}
        {favorites.length > 0 && (
          <Card>
            <CardContent>
              <h2 className="mb-4 text-base font-semibold tracking-tight">Ajouter rapidement</h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {favorites.slice(0, 6).map((favorite) => (
                  <button
                    key={favorite.id}
                    onClick={() => handleAddFavorite(favorite)}
                    className="group flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-3.5 text-left transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98]"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Plus className="size-5" strokeWidth={2.5} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-foreground">{favorite.name}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {favorite.calories} kcal · P{favorite.protein_g} C{favorite.carbs_g}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Repas du jour */}
        <Card>
          <CardContent>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">Repas du jour</h2>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground tabular-nums">
                {todayLogs.length} entrée{todayLogs.length > 1 ? 's' : ''}
              </span>
            </div>

            {todayLogs.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-muted-foreground">
                  <Clock className="size-6" aria-hidden />
                </span>
                <p className="text-sm font-medium text-foreground">Aucun repas enregistré</p>
                <p className="text-xs text-muted-foreground">
                  Ajoute des aliments pour démarrer le suivi
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayLogs.map((log) => (
                  <div
                    key={log.id}
                    className="group flex items-start gap-3 rounded-2xl border border-border bg-secondary/40 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-foreground">{log.food_name}</div>
                      <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                        <span className="font-semibold text-foreground">{log.calories} kcal</span>
                        {' · '}P{log.protein_g} · C{log.carbs_g} · L{log.fats_g}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="size-3" aria-hidden />
                        {new Date(log.created_at).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteLog(log.id)}
                      aria-label={`Supprimer ${log.food_name}`}
                      className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive active:scale-95"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
