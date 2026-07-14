'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { calculateAllNutritionTargets, calculateWeeklyProgress } from '@/utils/nutritionCalculations'
import type { DailyLog } from '@/types/database'
import type { Gender, ProfileMetrics } from '@/utils/nutritionCalculations'

export function WeeklyClient() {
  const [weeklyLogs, setWeeklyLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [metrics, setMetrics] = useState<ProfileMetrics | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')

        const userGender = user.user_metadata?.gender as Gender | undefined
        const age = Number(user.user_metadata?.age)
        const weight_kg = Number(user.user_metadata?.weight_kg)
        const height_cm = Number(user.user_metadata?.height_cm)
        const activity_level = user.user_metadata?.activity_level as ProfileMetrics['activity_level'] | undefined

        if (!userGender || !age || !weight_kg || !height_cm || !activity_level) {
          throw new Error('Profile not found. Please complete onboarding.')
        }

        setMetrics({
          age,
          weight_kg,
          height_cm,
          gender: userGender,
          activity_level,
        })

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
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (!metrics) {
    return (
      <div className="p-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
          Profile not found. Please complete onboarding.
        </div>
      </div>
    )
  }

  const nutritionTargets = calculateAllNutritionTargets(metrics)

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

  // Calculate daily totals
  const dailyTotals = last7Days.map(date => ({
    date,
    calories: (logsByDate[date] || []).reduce((sum, log) => sum + log.calories, 0),
    dayName: new Date(date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'short' }),
  }))

  // Weekly summary
  const weeklyProgress = calculateWeeklyProgress(
    dailyTotals.map(d => ({ calories: d.calories, date: d.date })),
    nutritionTargets?.target_weekly_calories ?? 0
  )

  // Max calories for scaling
  const maxCalories = Math.max(nutritionTargets?.target_daily_calories ? nutritionTargets.target_daily_calories * 1.2 : 0, ...dailyTotals.map(d => d.calories), 1)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 p-4">
        <h1 className="text-2xl font-bold text-gray-900">📊 Vue Hebdomadaire</h1>
        <p className="text-sm text-gray-600">7 derniers jours</p>
      </div>

      {error && (
        <div className="p-4 m-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {/* Weekly Summary */}
      <div className="p-4 bg-white border-b space-y-4">
        <div>
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-bold text-gray-900">Budget Hebdomadaire</h2>
            <span className="text-sm text-gray-600">{weeklyProgress.percentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div
              className="bg-blue-500 h-4 rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, weeklyProgress.percentage)}%`,
              }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-2">
            <span>{weeklyProgress.week_calories} kcal consommé</span>
            <span>{nutritionTargets?.target_weekly_calories ?? 0} kcal cible</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Moyenne/jour</div>
            <div className="text-xl font-bold text-gray-900 mt-1">{weeklyProgress.daily_average}</div>
            <div className="text-xs text-gray-600 mt-1">kcal</div>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Statut</div>
            <div className="text-lg font-bold mt-1">
              {weeklyProgress.status === 'on-track' && '✅'}
              {weeklyProgress.status === 'under' && '📉'}
              {weeklyProgress.status === 'over' && '📈'}
            </div>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Reste</div>
            <div className="text-xl font-bold text-gray-900 mt-1">{Math.max(0, weeklyProgress.remaining)}</div>
            <div className="text-xs text-gray-600 mt-1">kcal</div>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="p-4">
        <h2 className="font-bold text-gray-900 mb-4">Consommation Quotidienne</h2>
        
        <div className="space-y-4">
          {dailyTotals.map((day, idx) => {
            const percentage = (day.calories / maxCalories) * 100
            const isTarget = Math.abs(day.calories - (nutritionTargets?.target_daily_calories ?? 0)) < 100
            const isOver = day.calories > (nutritionTargets?.target_daily_calories ?? 0)
            
            return (
              <div key={day.date}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-semibold text-gray-900">
                    {day.dayName.charAt(0).toUpperCase() + day.dayName.slice(1)}
                  </span>
                  <span className="text-xs text-gray-600">{day.calories} kcal</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
                  <div
                    className={`h-6 rounded-full transition-all duration-500 flex items-center justify-center text-xs font-bold text-white ${
                      isTarget
                        ? 'bg-green-500'
                        : isOver
                        ? 'bg-orange-500'
                        : 'bg-blue-500'
                    }`}
                    style={{ width: `${Math.min(100, percentage)}%` }}
                  >
                    {percentage > 10 && ''}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-gray-700">On target (±100 kcal)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span className="text-gray-700">Under target</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-500 rounded"></div>
            <span className="text-gray-700">Over target</span>
          </div>
        </div>
      </div>

      {/* Daily Target Reference */}
      <div className="p-4 mt-6 bg-white border-t">
        <h3 className="font-bold text-gray-900 mb-3">Référence</h3>
        <div className="flex justify-between items-center text-sm bg-gray-50 p-3 rounded-lg">
          <span className="text-gray-600">Cible quotidienne</span>
          <span className="font-bold text-gray-900">{nutritionTargets?.target_daily_calories ?? 0} kcal</span>
        </div>
      </div>
    </div>
  )
}
