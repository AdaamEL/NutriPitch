'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { FoodFavorite } from '@/types/database'

export function FavoritesClient() {
  const [favorites, setFavorites] = useState<FoodFavorite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [showForm, setShowForm] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fats, setFats] = useState('')

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        setLoading(true)
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')

        const { data, error: err } = await supabase
          .from('food_favorites')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (err) throw err
        setFavorites(data || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchFavorites()
  }, [])

  const handleAddFavorite = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      // Validate inputs
      const caloriesNum = parseInt(calories, 10)
      const proteinNum = parseInt(protein, 10)
      const carbsNum = parseInt(carbs, 10)
      const fatsNum = parseInt(fats, 10)

      if (isNaN(caloriesNum) || isNaN(proteinNum) || isNaN(carbsNum) || isNaN(fatsNum)) {
        throw new Error('Tous les champs nutritionnels doivent être des nombres valides')
      }

      if (!name.trim()) {
        throw new Error('Le nom de l\'aliment est obligatoire')
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Use server route to bypass RLS policies
      const response = await fetch('/api/favorites/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          name,
          calories: caloriesNum,
          protein_g: proteinNum,
          carbs_g: carbsNum,
          fats_g: fatsNum,
        }),
      })

      const result = await response.json()
      if (!response.ok) {
        console.error('❌ Failed to add favorite:', result)
        throw new Error(result.error || 'Failed to add favorite')
      }

      // Refresh list
      const { data } = await supabase
        .from('food_favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setFavorites(data || [])
      setName('')
      setCalories('')
      setProtein('')
      setCarbs('')
      setFats('')
      setShowForm(false)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add favorite')
    }
  }

  const handleDeleteFavorite = async (id: string) => {
    try {
      // Use server route to bypass RLS policies
      const response = await fetch(`/api/favorites/delete?id=${id}`, {
        method: 'DELETE',
      })

      const result = await response.json()
      if (!response.ok) {
        console.error('❌ Failed to delete favorite:', result)
        throw new Error(result.error || 'Failed to delete favorite')
      }

      setFavorites(favorites.filter(fav => fav.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete favorite')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🍽️ Aliments favoris</h1>
          <p className="text-sm text-gray-600">{favorites.length} aliment(s)</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600"
        >
          {showForm ? '✕' : '➕ Ajouter'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 m-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {/* Add Form */}
      {showForm && (
        <div className="p-4 bg-white border-b">
          <form onSubmit={handleAddFavorite} className="space-y-4">
            <input
              type="text"
              placeholder="Nom de l'aliment"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 outline-none"
            />
            <input
              type="number"
              placeholder="Calories"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              required
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 outline-none"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                placeholder="Protéines (g)"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                required
                className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 outline-none"
              />
              <input
                type="number"
                placeholder="Glucides (g)"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                required
                className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 outline-none"
              />
              <input
                type="number"
                placeholder="Lipides (g)"
                value={fats}
                onChange={(e) => setFats(e.target.value)}
                required
                className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600"
            >
              Sauvegarder
            </button>
          </form>
        </div>
      )}

      {/* List */}
      <div className="p-4 space-y-3">
        {favorites.length === 0 ? (
          <div className="bg-white rounded-lg p-6 text-center text-gray-500">
            <p className="mb-2">📝 Aucun aliment favori</p>
            <p className="text-sm">Ajoute tes aliments préférés pour un accès rapide</p>
          </div>
        ) : (
          favorites.map((fav) => (
            <div key={fav.id} className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{fav.name}</div>
                  <div className="text-sm text-gray-600 mt-2">
                    <span className="font-semibold">{fav.calories} kcal</span>
                    {' • '}P: {fav.protein_g}g {' • '}
                    C: {fav.carbs_g}g {' • '}
                    L: {fav.fats_g}g
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteFavorite(fav.id)}
                  className="ml-4 text-red-500 hover:text-red-700 font-bold text-xl"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
