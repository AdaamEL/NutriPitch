'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { calculateAllNutritionTargets, calculateCaloriesRemaining, calculateMacrosRemaining } from '@/utils/nutritionCalculations'
import type { FoodFavorite, DailyLog } from '@/types/database'
import type { Gender, ProfileMetrics } from '@/utils/nutritionCalculations'

export function DashboardClient() {
  const router = useRouter()
  const [favorites, setFavorites] = useState<FoodFavorite[]>([])
  const [todayLogs, setTodayLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [metrics, setMetrics] = useState<ProfileMetrics | null>(null)

  // Calcul des totaux du jour
  const totalCalories = todayLogs.reduce((sum, log) => sum + log.calories, 0)
  const totalProtein = todayLogs.reduce((sum, log) => sum + log.protein_g, 0)
  const totalCarbs = todayLogs.reduce((sum, log) => sum + log.carbs_g, 0)
  const totalFats = todayLogs.reduce((sum, log) => sum + log.fats_g, 0)
  const nutritionTargets = metrics ? calculateAllNutritionTargets(metrics) : null

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          throw new Error('Not authenticated')
        }

        const userGender = user.user_metadata?.gender as Gender | undefined
        const age = Number(user.user_metadata?.age)
        const weight_kg = Number(user.user_metadata?.weight_kg)
        const height_cm = Number(user.user_metadata?.height_cm)
        const activity_level = user.user_metadata?.activity_level as ProfileMetrics['activity_level'] | undefined

        if (!userGender || !age || !weight_kg || !height_cm || !activity_level) {
          router.replace('/onboarding')
          return
        }

        setMetrics({
          age,
          weight_kg,
          height_cm,
          gender: userGender,
          activity_level,
        })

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

  const handleAddFavorite = async (favorite: FoodFavorite) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const today = new Date().toISOString().split('T')[0]

      const { error } = await supabase.from('daily_logs').insert([{
        user_id: user.id,
        log_date: today,
        food_name: favorite.name,
        calories: favorite.calories,
        protein_g: favorite.protein_g,
        carbs_g: favorite.carbs_g,
        fats_g: favorite.fats_g,
      }] as any)

      if (error) throw error

      // Refresh logs
      const { data: logsData } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', today)
        .order('created_at', { ascending: false })

      setTodayLogs(logsData || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add food')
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!metrics) {
    return (
      <div className="p-4">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800">
          Profile not found. Please complete onboarding.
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

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {error && (
        <div className="p-4 m-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 p-6">
        <h1 className="text-2xl font-bold text-slate-900">📊 Aujourd'hui</h1>
        <p className="text-sm text-slate-600 mt-1 capitalize">
          {dayName} • {dateStr}
        </p>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Circular Progress */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="flex flex-col items-center">
            <div className="relative w-48 h-48 mb-6">
              <svg className="transform -rotate-90 w-full h-full" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="45"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="45"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-center">
                  <div className="text-4xl font-bold text-slate-900">
                    {Math.max(0, caloriesRemaining.remaining)}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">kcal restantes</div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm text-slate-600">
                Consommé:{' '}
                <span className="font-semibold text-slate-900">{totalCalories}</span> /{' '}
                {nutritionTargets?.target_daily_calories ?? 0} kcal
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {caloriesRemaining.percentage}% de l'objectif
              </p>
            </div>
          </div>
        </div>

        {/* Macros Grid */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              label: 'Protéines',
              value: Math.round(totalProtein),
              target: nutritionTargets?.target_protein_g ?? 0,
              unit: 'g',
              percent: macrosRemaining.protein_percentage,
              color: 'from-red-500 to-orange-500',
              bg: 'bg-red-50',
              text: 'text-red-700',
            },
            {
              label: 'Glucides',
              value: Math.round(totalCarbs),
              target: nutritionTargets?.target_carbs_g ?? 0,
              unit: 'g',
              percent: macrosRemaining.carbs_percentage,
              color: 'from-amber-500 to-yellow-500',
              bg: 'bg-amber-50',
              text: 'text-amber-700',
            },
            {
              label: 'Lipides',
              value: Math.round(totalFats),
              target: nutritionTargets?.target_fats_g ?? 0,
              unit: 'g',
              percent: macrosRemaining.fats_percentage,
              color: 'from-blue-500 to-indigo-500',
              bg: 'bg-blue-50',
              text: 'text-blue-700',
            },
          ].map((macro) => (
            <div key={macro.label} className={`${macro.bg} ${macro.text} p-4 rounded-xl`}>
              <div className="text-xs font-semibold opacity-75 mb-3">{macro.label}</div>
              <div className="flex justify-between items-baseline mb-3">
                <div className="text-2xl font-bold">{macro.value}</div>
                <div className="text-xs opacity-75">{macro.unit}</div>
              </div>
              <div className="w-full bg-white/50 rounded-full h-2 mb-2">
                <div
                  className={`bg-linear-to-r ${macro.color} h-2 rounded-full transition-all duration-500`}
                  style={{ width: `${Math.min(100, macro.percent)}%` }}
                ></div>
              </div>
              <div className="text-xs opacity-75">
                {macro.percent}% • {macro.target}g cible
              </div>
            </div>
          ))}
        </div>

        {/* Quick Add Favorites */}
        {favorites.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Ajouter rapidement</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {favorites.slice(0, 6).map((favorite) => (
                <button
                  key={favorite.id}
                  onClick={() => handleAddFavorite(favorite)}
                  className="p-4 bg-linear-to-br from-slate-50 to-slate-100 hover:from-blue-50 hover:to-blue-100 border border-slate-200 hover:border-blue-300 rounded-xl transition-all text-left group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-semibold text-slate-900 group-hover:text-blue-700 transition">
                      {favorite.name}
                    </div>
                    <span className="text-lg opacity-0 group-hover:opacity-100 transition">➕</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-900">{favorite.calories}</span> kcal •{' '}
                    P:{favorite.protein_g}g C:{favorite.carbs_g}g
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Today's Timeline */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-900">Repas du jour</h2>
            <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">
              {todayLogs.length} entrée(s)
            </span>
          </div>

          {todayLogs.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <p className="text-sm mb-1">📝 Aucun repas enregistré</p>
              <p className="text-xs">Ajoute des aliments pour démarrer le suivi</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors flex justify-between items-start group"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900">{log.food_name}</div>
                    <div className="text-xs text-slate-600 mt-2">
                      <span className="font-bold text-slate-900">{log.calories} kcal</span> •{' '}
                      P:{log.protein_g}g • C:{log.carbs_g}g • L:{log.fats_g}g
                    </div>
                    <div className="text-xs text-slate-500 mt-2">
                      {new Date(log.created_at).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="ml-4 px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition font-semibold text-sm"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
