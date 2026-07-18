'use client'

import { useState, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import {
  Activity,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  TriangleAlert,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface AuthFormState {
  email: string
  password: string
  confirmPassword: string
  agreeTerms: boolean
  errors: Record<string, string>
}

interface PasswordRequirements {
  length: boolean
  uppercase: boolean
  lowercase: boolean
  number: boolean
  special: boolean
}

export function AuthForm() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null)
  const [form, setForm] = useState<AuthFormState>({
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
    errors: {},
  })

  // Validation email
  const validateEmail = (email: string): boolean => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return regex.test(email) && email.length <= 254
  }

  // Vérifier force du mot de passe
  const checkPasswordStrength = (password: string): PasswordRequirements => {
    return {
      length: password.length >= 12,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*()_+\-=\[\]{};:'",.<>?/\\|`~]/.test(password),
    }
  }

  const isPasswordStrong = (password: string): boolean => {
    const req = checkPasswordStrength(password)
    return req.length && req.uppercase && req.lowercase && req.number && req.special
  }

  // Validation formulaire
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!form.email.trim()) {
      newErrors.email = 'Email requis'
    } else if (!validateEmail(form.email)) {
      newErrors.email = 'Email invalide'
    }

    if (!form.password) {
      newErrors.password = 'Mot de passe requis'
    } else if (mode === 'signup' && !isPasswordStrong(form.password)) {
      newErrors.password = 'Mot de passe trop faible'
    }

    if (mode === 'signup') {
      if (form.password !== form.confirmPassword) {
        newErrors.confirmPassword = 'Les mots de passe ne correspondent pas'
      }
      if (!form.agreeTerms) {
        newErrors.terms = 'Vous devez accepter les conditions'
      }
    }

    setForm(prev => ({ ...prev, errors: newErrors }))
    return Object.keys(newErrors).length === 0
  }

  const handleAuth = useCallback(async (e: React.FormEvent) => {
    console.log('🎯 handleAuth called, mode:', mode)
    e.preventDefault()
    if (!validateForm()) {
      console.log('❌ Form validation failed')
      return
    }

    try {
      setLoading(true)
      setSuccessMessage('')
      console.log('📝 Starting auth attempt:', { mode, email: form.email })

      if (mode === 'login') {
        console.log('🔍 Login attempt:', { email: form.email.toLowerCase().trim() })
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: form.email.toLowerCase().trim(),
          password: form.password,
        })
        console.log('✅ Login response:', { error })

        if (error) {
          console.error('❌ Login error:', error)
          // Handle rate limit (Too Many Requests)
          if ((error as any)?.status === 429 || /rate limit|too many requests/i.test(error.message || '')) {
            const cooldownMs = 5 * 60_000 // 5 minutes cooldown
            const until = Date.now() + cooldownMs
            setCooldownUntil(until)
            try { localStorage.setItem('np_cooldown_until', String(until)) } catch (e) {}
            setForm(prev => ({
              ...prev,
              errors: { submit: 'Trop de tentatives. Réessaie dans une minute.' },
            }))
            return
          }

          setForm(prev => ({
            ...prev,
            errors: { submit: error.message || 'Erreur de connexion' },
          }))
          return
        }

        console.log('🚀 Login successful')
        // Force hard redirect with reload to bypass Next.js router issues
        window.location.href = '/dashboard'
      } else {
        // Signup
        const { data, error } = await supabase.auth.signUp({
          email: form.email.toLowerCase().trim(),
          password: form.password,
        })

        if (error) {
          // Rate limit handling
          if ((error as any)?.status === 429 || /rate limit|too many requests/i.test(error.message || '')) {
            const cooldownMs = 5 * 60_000 // 5 minutes
            const until = Date.now() + cooldownMs
            setCooldownUntil(until)
            try { localStorage.setItem('np_cooldown_until', String(until)) } catch (e) {}
            setForm(prev => ({
              ...prev,
              errors: { submit: 'Trop de tentatives d\'inscription pour cet email. Réessaie dans quelques minutes.' },
            }))
            return
          }

          const isAlreadyRegistered = /already registered|user already exists|email.*exists/i.test(
            error.message || ''
          )
          setForm(prev => ({
            ...prev,
            errors: {
              submit: isAlreadyRegistered
                ? 'Cet email existe déjà dans Supabase Auth. Supprimer la ligne dans `user_profiles` ne suffit pas : il faut supprimer le compte dans Auth, ou utiliser un autre email / la réinitialisation de mot de passe.'
                : error.message || 'Erreur d\'inscription',
            },
          }))
          return
        }

        if (data?.user?.identities?.length === 0) {
          setForm(prev => ({
            ...prev,
            errors: {
              submit:
                'Cet email est déjà utilisé dans Supabase Auth. Il faut supprimer le compte dans Auth, pas seulement la ligne de profil.',
            },
          }))
          return
        }

        if (data.session && data.user) {
          console.log('✅ Account created, redirecting to dashboard')
          router.push('/dashboard')
          return
        }

        setSuccessMessage('Compte créé. Tu peux te connecter maintenant.')
        setForm({
          email: '',
          password: '',
          confirmPassword: '',
          agreeTerms: false,
          errors: {},
        })
      }
    } catch (err) {
      console.error('💥 Catch block error:', err)
      setForm(prev => ({
        ...prev,
        errors: { submit: 'Une erreur est survenue. Réessaie.' },
      }))
    } finally {
      setLoading(false)
      console.log('✔️ Auth attempt completed')
    }
  }, [form, mode, router])

  // Load persisted cooldown from localStorage (survives reload)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('np_cooldown_until')
      if (saved) {
        const n = Number(saved)
        if (!Number.isNaN(n) && Date.now() < n) {
          setCooldownUntil(n)
        } else {
          localStorage.removeItem('np_cooldown_until')
        }
      }
    } catch (e) {}
  }, [])

  // Clear cooldown when expired and remove persistence
  useEffect(() => {
    if (!cooldownUntil) return
    const timer = setInterval(() => {
      if (Date.now() > (cooldownUntil || 0)) {
        setCooldownUntil(null)
        try { localStorage.removeItem('np_cooldown_until') } catch (e) {}
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownUntil])

  const passwordReqs = checkPasswordStrength(form.password)
  const isPasswordStrengthValid = isPasswordStrong(form.password)

  return (
    <div className="mx-auto w-full max-w-md">
      {/* Marque */}
      <div className="mb-10 flex flex-col items-center text-center">
        <span className="mb-4 grid size-16 place-items-center rounded-3xl bg-primary/15 text-primary">
          <Activity className="size-8" strokeWidth={2.5} aria-hidden />
        </span>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">NutriPitch</h2>
        <p className="mt-1 text-sm text-muted-foreground">Suivi nutritionnel scientifique</p>
      </div>

      {/* Message de succès */}
      {successMessage && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm text-foreground">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Carte auth */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        {/* Bascule mode */}
        <div className="mb-7 grid grid-cols-2 gap-1.5 rounded-2xl bg-secondary p-1.5">
          <button
            onClick={() => {
              setMode('login')
              setForm(prev => ({ ...prev, errors: {}, confirmPassword: '', agreeTerms: false }))
              setSuccessMessage('')
            }}
            className={cn(
              'rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]',
              mode === 'login'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Connexion
          </button>
          <button
            onClick={() => {
              setMode('signup')
              setForm(prev => ({ ...prev, errors: {}, confirmPassword: '', agreeTerms: false }))
              setSuccessMessage('')
            }}
            className={cn(
              'rounded-xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]',
              mode === 'signup'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Inscription
          </button>
        </div>

        {/* Alerte erreur */}
        {form.errors.submit && (
          <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{form.errors.submit}</span>
          </div>
        )}
        {cooldownUntil && Date.now() < cooldownUntil && (
          <div className="mb-4 text-xs text-muted-foreground">
            Réessaie dans {Math.ceil((cooldownUntil - Date.now()) / 1000)} seconde(s)...
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleAuth} className="space-y-5">
          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-foreground">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) =>
                  setForm(prev => ({
                    ...prev,
                    email: e.target.value,
                    errors: { ...prev.errors, email: '' },
                  }))
                }
                placeholder="vous@example.com"
                aria-invalid={!!form.errors.email}
                className={cn(
                  'h-12 w-full rounded-2xl border bg-input/40 pl-11 pr-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-ring/40',
                  form.errors.email
                    ? 'border-destructive focus:border-destructive'
                    : 'border-border focus:border-ring'
                )}
                disabled={loading}
              />
            </div>
            {form.errors.email && (
              <p className="mt-1.5 text-xs text-destructive">{form.errors.email}</p>
            )}
          </div>

          {/* Mot de passe */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-foreground">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={(e) =>
                  setForm(prev => ({
                    ...prev,
                    password: e.target.value,
                    errors: { ...prev.errors, password: '' },
                  }))
                }
                placeholder="••••••••••••"
                aria-invalid={!!form.errors.password}
                className={cn(
                  'h-12 w-full rounded-2xl border bg-input/40 pl-11 pr-11 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-ring/40',
                  form.errors.password
                    ? 'border-destructive focus:border-destructive'
                    : 'border-border focus:border-ring'
                )}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
              </button>
            </div>
            {form.errors.password && (
              <p className="mt-1.5 text-xs text-destructive">{form.errors.password}</p>
            )}

            {/* Exigences mot de passe (inscription) */}
            {mode === 'signup' && form.password && (
              <div className="mt-3 rounded-2xl border border-border bg-secondary/60 p-3.5">
                <p className="mb-2.5 text-xs font-semibold text-muted-foreground">
                  Force du mot de passe
                </p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  {[
                    { ok: passwordReqs.length, label: '12+ caractères' },
                    { ok: passwordReqs.uppercase, label: 'Majuscule' },
                    { ok: passwordReqs.lowercase, label: 'Minuscule' },
                    { ok: passwordReqs.number, label: 'Chiffre' },
                    { ok: passwordReqs.special, label: 'Caractère spécial' },
                  ].map((req) => (
                    <div key={req.label} className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'grid size-4 shrink-0 place-items-center rounded-full transition-colors',
                          req.ok ? 'bg-primary text-primary-foreground' : 'bg-muted text-transparent'
                        )}
                      >
                        <Check className="size-2.5" strokeWidth={3} aria-hidden />
                      </span>
                      <span className={req.ok ? 'text-foreground' : 'text-muted-foreground'}>
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Confirmation mot de passe (inscription) */}
          {mode === 'signup' && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">
                Confirmer le mot de passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      confirmPassword: e.target.value,
                      errors: { ...prev.errors, confirmPassword: '' },
                    }))
                  }
                  placeholder="••••••••••••"
                  aria-invalid={!!form.errors.confirmPassword}
                  className={cn(
                    'h-12 w-full rounded-2xl border bg-input/40 pl-11 pr-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-ring/40',
                    form.errors.confirmPassword
                      ? 'border-destructive focus:border-destructive'
                      : 'border-border focus:border-ring'
                  )}
                  disabled={loading}
                />
              </div>
              {form.errors.confirmPassword && (
                <p className="mt-1.5 text-xs text-destructive">{form.errors.confirmPassword}</p>
              )}
            </div>
          )}

          {/* CGU (inscription) */}
          {mode === 'signup' && (
            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={form.agreeTerms}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      agreeTerms: e.target.checked,
                      errors: { ...prev.errors, terms: '' },
                    }))
                  }
                  className="mt-0.5 size-4.5 shrink-0 accent-primary"
                  disabled={loading}
                />
                <span className="text-xs leading-relaxed text-muted-foreground">
                  J&apos;accepte les{' '}
                  <a href="#" className="font-medium text-primary hover:underline">
                    conditions d&apos;utilisation
                  </a>{' '}
                  et la{' '}
                  <a href="#" className="font-medium text-primary hover:underline">
                    politique de confidentialité
                  </a>
                </span>
              </label>
              {form.errors.terms && (
                <p className="mt-1.5 text-xs text-destructive">{form.errors.terms}</p>
              )}
            </div>
          )}

          {/* Bouton de soumission */}
          <button
            type="submit"
            disabled={
              loading || (mode === 'signup' && !isPasswordStrengthValid) || (cooldownUntil !== null && Date.now() < cooldownUntil)
            }
            className="mt-6 flex h-12 w-full items-center justify-center rounded-2xl bg-primary text-[15px] font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? mode === 'login'
                ? 'Connexion en cours…'
                : 'Inscription en cours…'
              : mode === 'login'
              ? 'Se connecter'
              : 'Créer mon compte'}
          </button>
        </form>
      </div>

      {/* Note de sécurité */}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        <span>Données chiffrées bout-en-bout · aucun partage</span>
      </div>
    </div>
  )
}
