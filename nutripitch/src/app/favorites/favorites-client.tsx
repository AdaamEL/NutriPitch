'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { FoodFavorite } from '@/types/database'
import { Utensils, Plus, X, Trash2, Pencil, LoaderCircle, TriangleAlert } from 'lucide-react'
import { AppHeader } from '@/components/app-header'
import { Card, CardContent } from '@/components/ui/card'

export function FavoritesClient() {
  const [favorites, setFavorites] = useState<FoodFavorite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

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

  const resetForm = () => {
    setName('')
    setCalories('')
    setProtein('')
    setCarbs('')
    setFats('')
    setEditingId(null)
    setShowForm(false)
  }

  const startEdit = (fav: FoodFavorite) => {
    setEditingId(fav.id)
    setName(fav.name)
    setCalories(String(fav.calories))
    setProtein(String(fav.protein_g))
    setCarbs(String(fav.carbs_g))
    setFats(String(fav.fats_g))
    setShowForm(true)
  }

  const refreshFavorites = async (userId: string) => {
    const { data } = await supabase
      .from('food_favorites')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setFavorites(data || [])
  }

  const handleSubmitFavorite = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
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

      const payload = {
        name: name.trim(),
        calories: caloriesNum,
        protein_g: proteinNum,
        carbs_g: carbsNum,
        fats_g: fatsNum,
      }

      // RLS garantit qu'on ne touche que ses propres aliments.
      if (editingId) {
        const { error: err } = await supabase
          .from('food_favorites')
          .update(payload as never)
          .eq('id', editingId)
        if (err) throw err
      } else {
        const { error: err } = await supabase
          .from('food_favorites')
          .insert({ user_id: user.id, ...payload } as never)
        if (err) throw err
      }

      await refreshFavorites(user.id)
      resetForm()
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save favorite')
    }
  }

  const handleDeleteFavorite = async (id: string) => {
    try {
      const { error: err } = await supabase.from('food_favorites').delete().eq('id', id)
      if (err) throw err
      setFavorites((prev) => prev.filter((fav) => fav.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete favorite')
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

  return (
    <div className="min-h-screen pb-safe-nav">
      <AppHeader
        icon={Utensils}
        title="Aliments favoris"
        subtitle={`${favorites.length} aliment${favorites.length > 1 ? 's' : ''}`}
        action={
          <button
            onClick={() => (showForm ? resetForm() : setShowForm(true))}
            className="flex h-10 items-center gap-1.5 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.97]"
          >
            {showForm ? (
              <>
                <X className="size-4" aria-hidden />
                Fermer
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={2.5} aria-hidden />
                Ajouter
              </>
            )}
          </button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {/* Formulaire d'ajout */}
        {showForm && (
          <Card className="animate-in fade-in slide-in-from-top-2 duration-200">
            <CardContent>
              <p className="mb-3 text-sm font-semibold text-muted-foreground">
                {editingId ? 'Modifier l’aliment' : 'Nouvel aliment'}
              </p>
              <form onSubmit={handleSubmitFavorite} className="space-y-3">
                <input
                  type="text"
                  placeholder="Nom de l'aliment"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className={fieldClass}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Calories"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  required
                  className={fieldClass}
                />
                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="Prot. (g)"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    required
                    className={fieldClass}
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="Gluc. (g)"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    required
                    className={fieldClass}
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="Lip. (g)"
                    value={fats}
                    onChange={(e) => setFats(e.target.value)}
                    required
                    className={fieldClass}
                  />
                </div>
                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center rounded-2xl bg-primary text-[15px] font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
                >
                  {editingId ? 'Mettre à jour' : 'Sauvegarder'}
                </button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Liste */}
        {favorites.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-muted-foreground">
                <Utensils className="size-6" aria-hidden />
              </span>
              <p className="text-sm font-medium text-foreground">Aucun aliment favori</p>
              <p className="text-xs text-muted-foreground">
                Ajoute tes aliments préférés pour un accès rapide
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {favorites.map((fav) => (
              <Card key={fav.id} className="overflow-hidden">
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="mt-0.5 h-10 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-foreground">{fav.name}</div>
                    <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                      <span className="font-semibold text-foreground">{fav.calories} kcal</span>
                      {' · '}P{fav.protein_g} · C{fav.carbs_g} · L{fav.fats_g}
                    </div>
                  </div>
                  <button
                    onClick={() => startEdit(fav)}
                    aria-label={`Modifier ${fav.name}`}
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button
                    onClick={() => handleDeleteFavorite(fav.id)}
                    aria-label={`Supprimer ${fav.name}`}
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive active:scale-95"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
