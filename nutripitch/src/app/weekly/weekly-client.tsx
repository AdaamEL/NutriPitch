'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { calculateWeeklyProgress, calculateAllNutritionTargets } from '@/utils/nutritionCalculations'
import { fetchProfile, getEffectiveTargets } from '@/lib/profile'
import { fetchDayTargets } from '@/lib/day-target'
import { fetchWaterIntakes } from '@/lib/water'
import { computeWaterTarget, type ActivityLevel } from '@/lib/nutrition/calc'
import type { DailyLog, UserProfile } from '@/types/database'
import { TrendingUp, LoaderCircle, TriangleAlert, Check, Minus, Target, Droplet } from 'lucide-react'
import { AppHeader } from '@/components/app-header'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function WeeklyClient() {
  const [weeklyLogs, setWeeklyLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [dayTargets, setDayTargets] = useState<Record<string, number>>({})
  const [dayWater, setDayWater] = useState<Record<string, number>>({})

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')

        const userProfile = await fetchProfile()
        if (!userProfile) {
          throw new Error('Profile not found. Please complete onboarding.')
        }
        setProfile(userProfile)

        // Fetch last 7 days
        const today = new Date()
        const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
        const startDate = sevenDaysAgo.toISOString().split('T')[0]

        const { data: logsData, error: logsError } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('log_date', startDate)
          .order('log_date', { ascending: true })

        if (logsError) throw logsError
        setWeeklyLogs(logsData || [])

        // Surcharges d'objectif + eau bue par jour sur la fenêtre (today-6 → today)
        const windowStart = new Date()
        windowStart.setDate(windowStart.getDate() - 6)
        const winStart = windowStart.toISOString().split('T')[0]
        const winEnd = today.toISOString().split('T')[0]
        setDayTargets(await fetchDayTargets(winStart, winEnd))
        setDayWater(await fetchWaterIntakes(winStart, winEnd))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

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

  const nutritionTargets = getEffectiveTargets(profile)

  // Group logs by date
  const logsByDate = weeklyLogs.reduce((acc, log) => {
    if (!acc[log.log_date]) acc[log.log_date] = []
    acc[log.log_date].push(log)
    return acc
  }, {} as Record<string, DailyLog[]>)

  // Generate last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    return date.toISOString().split('T')[0]
  })

  const baseDaily = nutritionTargets?.target_daily_calories ?? 0

  // Presets de cycling (calories → type de jour) : sert à retrouver le « type »
  // d'un jour à partir de sa surcharge calorique, et donc sa cible d'eau.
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

  // Totaux du jour + objectif effectif + type de jour + hydratation.
  const dailyTotals = last7Days.map(date => {
    const override = dayTargets[date]
    const preset = override != null ? dayPresets.find((p) => p.calories === override) : undefined
    const activity: ActivityLevel = preset?.key ?? profile.activity_level
    return {
      date,
      calories: (logsByDate[date] || []).reduce((sum, log) => sum + log.calories, 0),
      target: override ?? baseDaily,
      typeLabel: preset?.label ?? null,
      water: dayWater[date] ?? 0,
      waterTarget: computeWaterTarget(profile.weight_kg, activity),
      dayName: new Date(date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'short' }),
    }
  })

  // Hydratation de la semaine (bu vs cible cumulés)
  const weekWater = dailyTotals.reduce((sum, d) => sum + d.water, 0)
  const weekWaterTarget = dailyTotals.reduce((sum, d) => sum + d.waterTarget, 0)
  const weekWaterPct =
    weekWaterTarget > 0 ? Math.min(100, Math.round((weekWater / weekWaterTarget) * 100)) : 0

  // Budget hebdo = somme des objectifs du jour (cyclés), pas « objectif × 7 »
  const weeklyTarget = dailyTotals.reduce((sum, d) => sum + d.target, 0)

  const weeklyProgress = calculateWeeklyProgress(
    dailyTotals.map(d => ({ calories: d.calories, date: d.date })),
    weeklyTarget
  )

  const statusMap = {
    'on-track': { label: 'Dans la cible', icon: Check, className: 'text-primary' },
    under: { label: 'En dessous', icon: Minus, className: 'text-protein' },
    over: { label: 'Au dessus', icon: TrendingUp, className: 'text-warning' },
  } as const
  const status = statusMap[weeklyProgress.status as keyof typeof statusMap] ?? statusMap['on-track']
  const StatusIcon = status.icon
  const hasCycling = dailyTotals.some((d) => d.target !== baseDaily)

  return (
    <div className="min-h-screen pb-safe-nav">
      <AppHeader icon={TrendingUp} title="Vue Hebdomadaire" subtitle="7 derniers jours" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {/* Budget hebdomadaire */}
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">Budget hebdomadaire</h2>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {weeklyProgress.percentage}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${Math.min(100, weeklyProgress.percentage)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>{weeklyProgress.week_calories} kcal consommé</span>
              <span>{weeklyTarget} kcal cible</span>
            </div>
          </CardContent>
        </Card>

        {/* Stats rapides */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">Moyenne/jour</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
                {weeklyProgress.daily_average}
              </div>
              <div className="text-[11px] text-muted-foreground">kcal</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-4 text-center">
              <div className="mb-1 text-xs text-muted-foreground">Statut</div>
              <StatusIcon className={cn('size-6', status.className)} strokeWidth={2.5} aria-hidden />
              <div className={cn('mt-1 text-[11px] font-medium', status.className)}>{status.label}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">Reste</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
                {Math.max(0, weeklyProgress.remaining)}
              </div>
              <div className="text-[11px] text-muted-foreground">kcal</div>
            </CardContent>
          </Card>
        </div>

        {/* Hydratation de la semaine */}
        <Card>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-protein/15 text-protein">
                  <Droplet className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Hydratation</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {(weekWater / 1000).toFixed(1)} / {(weekWaterTarget / 1000).toFixed(1)} L cette semaine
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold text-protein tabular-nums">{weekWaterPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-protein transition-all duration-700"
                style={{ width: `${weekWaterPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>Moyenne {Math.round(weekWater / 7)} ml/jour</span>
              <span>Cible {Math.round(weekWaterTarget / 7)} ml/jour</span>
            </div>
          </CardContent>
        </Card>

        {/* Graphique quotidien */}
        <Card>
          <CardContent>
            <h2 className="mb-4 text-base font-semibold tracking-tight">Consommation quotidienne</h2>
            <div className="space-y-3.5">
              {dailyTotals.map((day) => {
                // Remplissage relatif à la cible DU JOUR (cyclée), pas au max
                // global : un jour repos à sa cible se remplit comme un jour match.
                const percentage = day.target > 0 ? (day.calories / day.target) * 100 : 0
                const isTarget = Math.abs(day.calories - day.target) < 100
                const isOver = day.calories > day.target
                const barColor = isTarget ? 'bg-primary' : isOver ? 'bg-warning' : 'bg-protein'
                const isCycled = day.target !== baseDaily
                const waterPct = day.waterTarget > 0 ? (day.water / day.waterTarget) * 100 : 0
                return (
                  <div key={day.date}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-sm font-semibold capitalize text-foreground">
                        {day.dayName}
                        {isCycled && (
                          <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary">
                            {day.typeLabel ?? `${day.target} kcal`}
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {day.calories} kcal
                      </span>
                    </div>
                    <div className="h-5 w-full overflow-hidden rounded-lg bg-muted">
                      <div
                        className={cn('h-full rounded-lg transition-all duration-700', barColor)}
                        style={{ width: `${Math.max(2, Math.min(100, percentage))}%` }}
                      />
                    </div>
                    {/* Mini-barre hydratation */}
                    <div className="mt-1 flex items-center gap-2">
                      <Droplet className="size-3 shrink-0 text-protein" aria-hidden />
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-protein transition-all duration-700"
                          style={{ width: `${Math.max(day.water > 0 ? 3 : 0, Math.min(100, waterPct))}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {day.water}/{day.waterTarget} ml
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Légende */}
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" /> Dans la cible (±100)
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-protein" /> En dessous
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-warning" /> Au dessus
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Référence */}
        <Card>
          <CardContent className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
                <Target className="size-4.5" aria-hidden />
              </span>
              <div>
                <span className="text-sm text-muted-foreground">Cible quotidienne (base)</span>
                {hasCycling && (
                  <p className="text-[11px] text-primary">Cycling actif cette semaine</p>
                )}
              </div>
            </div>
            <span className="font-bold tabular-nums text-foreground">{baseDaily} kcal</span>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
