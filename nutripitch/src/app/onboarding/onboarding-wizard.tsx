'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { calculateAllNutritionTargets } from '@/utils/nutritionCalculations'
import type { ActivityLevel, Gender } from '@/utils/nutritionCalculations'

type OnboardingStep = 'gender' | 'age' | 'weight' | 'height' | 'activity' | 'summary' | 'loading'

export function OnboardingWizard() {
  const router = useRouter()
  const [step, setStep] = useState<OnboardingStep>('gender')
  const [error, setError] = useState<string>('')

  // Form state
  const [gender, setGender] = useState<Gender | ''>('')
  const [age, setAge] = useState<string>('')
  const [weight, setWeight] = useState<string>('')
  const [height, setHeight] = useState<string>('')
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | ''>('')

  // Validation & navigation
  const canContinue = {
    gender: gender !== '',
    age: age !== '' && parseInt(age) >= 15 && parseInt(age) <= 100,
    weight: weight !== '' && parseFloat(weight) > 0,
    height: height !== '' && parseInt(height) > 0,
    activity: activityLevel !== '',
  }

  const handleNext = () => {
    setError('')
    const steps: OnboardingStep[] = ['gender', 'age', 'weight', 'height', 'activity', 'summary']
    const currentIndex = steps.indexOf(step)
    
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1])
    }
  }

  const handlePrev = () => {
    const steps: OnboardingStep[] = ['gender', 'age', 'weight', 'height', 'activity', 'summary']
    const currentIndex = steps.indexOf(step)
    
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1])
    }
  }

  const handleCreateProfile = async () => {
    try {
      setStep('loading')
      setError('')

      // Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) {
        throw new Error('User not authenticated')
      }

      // Calculate nutrition targets
      const metrics = {
        age: parseInt(age),
        weight_kg: parseFloat(weight),
        height_cm: parseInt(height),
        gender: gender as Gender,
        activity_level: activityLevel as ActivityLevel,
      }

      const { error: authUpdateError } = await supabase.auth.updateUser({
        data: {
          gender: metrics.gender,
          age: metrics.age,
          weight_kg: metrics.weight_kg,
          height_cm: metrics.height_cm,
          activity_level: metrics.activity_level,
        },
      })

      if (authUpdateError) {
        throw new Error(authUpdateError.message)
      }

      // Redirect to dashboard
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setStep('summary')
    }
  }

  // Render steps
  const renderStep = () => {
    switch (step) {
      case 'gender':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Quel est ton genre ?</h2>
              <p className="text-sm text-slate-600">Cela permet de calculer ton BMR avec précision.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'male', label: 'Homme', emoji: '👨' },
                { value: 'female', label: 'Femme', emoji: '👩' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setGender(opt.value as Gender)}
                  className={`p-4 rounded-xl border-2 transition ${
                    gender === opt.value
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-3xl mb-2">{opt.emoji}</div>
                  <div className="font-semibold text-slate-900">{opt.label}</div>
                </button>
              ))}
            </div>
          </div>
        )

      case 'age':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Quel âge as-tu ?</h2>
              <p className="text-sm text-slate-600">Entre 15 et 100 ans</p>
            </div>
            <input
              type="number"
              min="15"
              max="100"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="25"
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 outline-none text-lg"
              autoFocus
            />
          </div>
        )

      case 'weight':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Quel est ton poids ?</h2>
              <p className="text-sm text-slate-600">En kilogrammes</p>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="75"
                className="flex-1 px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 outline-none text-lg"
                autoFocus
              />
              <div className="px-4 py-3 bg-slate-100 rounded-xl font-semibold text-slate-600">kg</div>
            </div>
          </div>
        )

      case 'height':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Quelle est ta taille ?</h2>
              <p className="text-sm text-slate-600">En centimètres</p>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="180"
                className="flex-1 px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 outline-none text-lg"
                autoFocus
              />
              <div className="px-4 py-3 bg-slate-100 rounded-xl font-semibold text-slate-600">cm</div>
            </div>
          </div>
        )

      case 'activity':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Niveau d'activité ?</h2>
              <p className="text-sm text-slate-600">Pour les footballeurs, "Modéré" est préréglé</p>
            </div>
            <div className="space-y-2">
              {[
                { value: 'sedentary', label: 'Sédentaire', desc: '< 1h activité/jour' },
                { value: 'light', label: 'Léger', desc: '1-3h activité/jour' },
                { value: 'moderate', label: 'Modéré', desc: '3-5h activité/jour (Footballeur)' },
                { value: 'intense', label: 'Intense', desc: '> 5h activité/jour' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setActivityLevel(opt.value as ActivityLevel)}
                  className={`w-full p-4 rounded-xl border-2 transition text-left ${
                    activityLevel === opt.value
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="font-semibold text-slate-900">{opt.label}</div>
                  <div className="text-sm text-slate-600 mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )

      case 'summary':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Résumé</h2>
              <p className="text-sm text-slate-600">Vérifie tes informations</p>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
                ⚠ {error}
              </div>
            )}

            <div className="bg-slate-50 rounded-xl p-5 space-y-3 border border-slate-200">
              {[
                { label: 'Genre', value: gender === 'male' ? 'Homme' : 'Femme' },
                { label: 'Âge', value: `${age} ans` },
                { label: 'Poids', value: `${weight} kg` },
                { label: 'Taille', value: `${height} cm` },
                {
                  label: 'Activité',
                  value: activityLevel === 'moderate' ? 'Modéré (Footballeur)' : activityLevel,
                },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center py-2">
                  <span className="text-slate-600">{item.label}</span>
                  <span className="font-semibold text-slate-900">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-sm text-blue-900">
                ✓ Tes objectifs caloriques et macros seront calculés automatiquement selon la
                méthode clinique Mifflin-St Jeor.
              </p>
            </div>
          </div>
        )

      case 'loading':
        return (
          <div className="space-y-6 flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-slate-600 text-center">Création de ton profil...</p>
          </div>
        )
    }
  }

  const steps: OnboardingStep[] = ['gender', 'age', 'weight', 'height', 'activity', 'summary']
  const currentStepIndex = steps.indexOf(step) + 1

  return (
    <div className="max-w-md mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-slate-600 mb-2">
          <span>Étape {currentStepIndex}/6</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStepIndex / 6) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Step Content */}
      <div className="min-h-64 mb-8">{renderStep()}</div>

      {/* Navigation Buttons */}
      {step !== 'loading' && (
        <div className="flex gap-3">
          <button
            onClick={handlePrev}
            disabled={step === 'gender'}
            className="flex-1 px-4 py-3 border-2 border-slate-200 rounded-xl font-semibold text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition"
          >
            Précédent
          </button>
          {step !== 'summary' ? (
            <button
              onClick={handleNext}
              disabled={!canContinue[step as Exclude<OnboardingStep, 'summary' | 'loading'>]}
              className="flex-1 px-4 py-3 bg-blue-600 rounded-xl font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition"
            >
              Suivant
            </button>
          ) : (
            <button
              onClick={handleCreateProfile}
              className="flex-1 px-4 py-3 bg-emerald-600 rounded-xl font-semibold text-white hover:bg-emerald-700 transition"
            >
              Créer mon compte
            </button>
          )}
        </div>
      )}
    </div>
  )
}
