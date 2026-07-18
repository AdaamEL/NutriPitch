'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { upsertProfile } from '@/lib/profile'
import type { ActivityLevel, Gender } from '@/utils/nutritionCalculations'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  CircleCheck,
  LoaderCircle,
  User,
  Armchair,
  Footprints,
  Activity,
  Flame,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type OnboardingStep = 'gender' | 'age' | 'weight' | 'height' | 'activity' | 'summary' | 'loading'

const activityOptions: { value: ActivityLevel; label: string; desc: string; icon: LucideIcon }[] = [
  { value: 'sedentary', label: 'Sédentaire', desc: '< 1h activité/jour', icon: Armchair },
  { value: 'light', label: 'Léger', desc: '1-3h activité/jour', icon: Footprints },
  { value: 'moderate', label: 'Modéré', desc: '3-5h activité/jour (Footballeur)', icon: Activity },
  { value: 'intense', label: 'Intense', desc: '> 5h activité/jour', icon: Flame },
]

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

      // Vérifie la session
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) {
        throw new Error('User not authenticated')
      }

      // Persiste le profil dans user_profiles (mode auto par défaut).
      // Les objectifs sont recalculés à la lecture par le moteur pur.
      await upsertProfile({
        gender: gender as Gender,
        age: parseInt(age),
        weight_kg: parseFloat(weight),
        height_cm: parseInt(height),
        activity_level: activityLevel as ActivityLevel,
        goal_mode: 'auto',
      })

      // Redirect to dashboard
      router.push('/dashboard')
    } catch (err) {
      // Les erreurs Supabase ne sont pas des Error : on extrait leur message.
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Une erreur est survenue'
      setError(message)
      setStep('summary')
    }
  }

  const inputClass =
    'h-14 w-full rounded-2xl border border-border bg-input/40 px-4 text-xl font-semibold text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/40'

  // Render steps
  const renderStep = () => {
    switch (step) {
      case 'gender':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Quel est ton genre&nbsp;?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pour calculer ton BMR avec précision.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'male', label: 'Homme' },
                { value: 'female', label: 'Femme' },
              ].map((opt) => {
                const active = gender === opt.value
                return (
                  <button
                    key={opt.value}
                    onClick={() => setGender(opt.value as Gender)}
                    className={cn(
                      'flex flex-col items-center gap-3 rounded-2xl border-2 p-5 transition-all active:scale-[0.98]',
                      active
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-secondary/40 hover:border-muted-foreground/40'
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-12 place-items-center rounded-2xl transition-colors',
                        active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                      )}
                    >
                      <User className="size-6" strokeWidth={2.25} aria-hidden />
                    </span>
                    <span className="font-semibold text-foreground">{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )

      case 'age':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Quel âge as-tu&nbsp;?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Entre 15 et 100 ans</p>
            </div>
            <input
              type="number"
              inputMode="numeric"
              min="15"
              max="100"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="25"
              className={inputClass}
              autoFocus
            />
          </div>
        )

      case 'weight':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Quel est ton poids&nbsp;?</h2>
              <p className="mt-1 text-sm text-muted-foreground">En kilogrammes</p>
            </div>
            <div className="flex gap-2.5">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="75"
                className={inputClass}
                autoFocus
              />
              <div className="grid h-14 shrink-0 place-items-center rounded-2xl bg-secondary px-5 font-semibold text-muted-foreground">
                kg
              </div>
            </div>
          </div>
        )

      case 'height':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Quelle est ta taille&nbsp;?</h2>
              <p className="mt-1 text-sm text-muted-foreground">En centimètres</p>
            </div>
            <div className="flex gap-2.5">
              <input
                type="number"
                inputMode="numeric"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="180"
                className={inputClass}
                autoFocus
              />
              <div className="grid h-14 shrink-0 place-items-center rounded-2xl bg-secondary px-5 font-semibold text-muted-foreground">
                cm
              </div>
            </div>
          </div>
        )

      case 'activity':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Niveau d&apos;activité&nbsp;?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pour les footballeurs, «&nbsp;Modéré&nbsp;» est conseillé</p>
            </div>
            <div className="space-y-2.5">
              {activityOptions.map((opt) => {
                const active = activityLevel === opt.value
                const Icon = opt.icon
                return (
                  <button
                    key={opt.value}
                    onClick={() => setActivityLevel(opt.value)}
                    className={cn(
                      'flex w-full items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.99]',
                      active
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-secondary/40 hover:border-muted-foreground/40'
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-11 shrink-0 place-items-center rounded-xl transition-colors',
                        active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                      )}
                    >
                      <Icon className="size-5" strokeWidth={2.25} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-foreground">{opt.label}</div>
                      <div className="text-sm text-muted-foreground">{opt.desc}</div>
                    </div>
                    {active && <Check className="size-5 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />}
                  </button>
                )
              })}
            </div>
          </div>
        )

      case 'summary':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Résumé</h2>
              <p className="mt-1 text-sm text-muted-foreground">Vérifie tes informations</p>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <div className="divide-y divide-border rounded-2xl border border-border bg-secondary/40 px-4">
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
                <div key={item.label} className="flex items-center justify-between py-3">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  <span className="font-semibold text-foreground">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-primary/25 bg-primary/10 p-4">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <p className="text-sm text-foreground/90">
                Tes objectifs caloriques et macros seront calculés automatiquement selon la
                méthode Mifflin-St Jeor (ISSN/ACSM).
              </p>
            </div>
          </div>
        )

      case 'loading':
        return (
          <div className="flex flex-col items-center justify-center gap-4 py-16">
            <LoaderCircle className="size-10 animate-spin text-primary" aria-hidden />
            <p className="text-center text-muted-foreground">Création de ton profil…</p>
          </div>
        )
    }
  }

  const steps: OnboardingStep[] = ['gender', 'age', 'weight', 'height', 'activity', 'summary']
  const currentStepIndex = steps.indexOf(step) + 1

  return (
    <div>
      {/* Barre de progression */}
      <div className="mb-8">
        <div className="mb-2 flex justify-between text-xs font-medium text-muted-foreground">
          <span>Étape {currentStepIndex}/6</span>
          <span>{Math.round((currentStepIndex / 6) * 100)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${(currentStepIndex / 6) * 100}%` }}
          />
        </div>
      </div>

      {/* Contenu de l'étape */}
      <div className="mb-8 min-h-64">{renderStep()}</div>

      {/* Boutons de navigation */}
      {step !== 'loading' && (
        <div className="flex gap-3">
          <button
            onClick={handlePrev}
            disabled={step === 'gender'}
            className="flex h-12 flex-1 items-center justify-center gap-1 rounded-2xl border border-border font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-4" aria-hidden />
            Précédent
          </button>
          {step !== 'summary' ? (
            <button
              onClick={handleNext}
              disabled={!canContinue[step as Exclude<OnboardingStep, 'summary' | 'loading'>]}
              className="flex h-12 flex-1 items-center justify-center gap-1 rounded-2xl bg-primary font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Suivant
              <ChevronRight className="size-4" aria-hidden />
            </button>
          ) : (
            <button
              onClick={handleCreateProfile}
              className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-primary font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              <Check className="size-4" strokeWidth={2.5} aria-hidden />
              Créer mon compte
            </button>
          )}
        </div>
      )}
    </div>
  )
}
