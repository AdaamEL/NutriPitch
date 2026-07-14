'use client'

import { useState, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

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
    <div className="w-full max-w-md mx-auto">
      {/* Logo */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-slate-900 mb-2">🏈</h1>
        <h2 className="text-3xl font-semibold text-slate-900 mb-1">NutriPitch</h2>
        <p className="text-slate-600">Suivi nutritionnel scientifique</p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm">
          ✓ {successMessage}
        </div>
      )}

      {/* Auth Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 mb-6">
        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          <button
            onClick={() => {
              setMode('login')
              setForm(prev => ({ ...prev, errors: {}, confirmPassword: '', agreeTerms: false }))
              setSuccessMessage('')
            }}
            className={`py-3 px-4 rounded-lg font-medium transition-all ${
              mode === 'login'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Connexion
          </button>
          <button
            onClick={() => {
              setMode('signup')
              setForm(prev => ({ ...prev, errors: {}, confirmPassword: '', agreeTerms: false }))
              setSuccessMessage('')
            }}
            className={`py-3 px-4 rounded-lg font-medium transition-all ${
              mode === 'signup'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Inscription
          </button>
        </div>

        {/* Error Alert */}
        {form.errors.submit && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm">
            ⚠ {form.errors.submit}
          </div>
        )}
        {cooldownUntil && Date.now() < cooldownUntil && (
          <div className="mb-4 text-xs text-slate-600">
            Réessaie dans {Math.ceil((cooldownUntil - Date.now()) / 1000)} seconde(s)...
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleAuth} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm(prev => ({
                  ...prev,
                  email: e.target.value,
                  errors: { ...prev.errors, email: '' },
                }))
              }
              placeholder="vous@example.com"
              className={`w-full px-4 py-3 rounded-lg border-2 transition-colors outline-none ${
                form.errors.email
                  ? 'border-red-300 bg-red-50 focus:border-red-500'
                  : 'border-slate-200 bg-white focus:border-blue-500'
              }`}
              disabled={loading}
            />
            {form.errors.email && (
              <p className="mt-1 text-xs text-red-600">{form.errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm(prev => ({
                  ...prev,
                  password: e.target.value,
                  errors: { ...prev.errors, password: '' },
                }))
              }
              placeholder="••••••••••••"
              className={`w-full px-4 py-3 rounded-lg border-2 transition-colors outline-none ${
                form.errors.password
                  ? 'border-red-300 bg-red-50 focus:border-red-500'
                  : 'border-slate-200 bg-white focus:border-blue-500'
              }`}
              disabled={loading}
            />
            {form.errors.password && (
              <p className="mt-1 text-xs text-red-600">{form.errors.password}</p>
            )}

            {/* Password Requirements (Signup only) */}
            {mode === 'signup' && form.password && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-xs font-medium text-slate-700 mb-2">Force du mot de passe:</p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordReqs.length ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className={passwordReqs.length ? 'text-slate-700' : 'text-slate-600'}>
                      12+ caractères
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordReqs.uppercase ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className={passwordReqs.uppercase ? 'text-slate-700' : 'text-slate-600'}>
                      Majuscule
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordReqs.lowercase ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className={passwordReqs.lowercase ? 'text-slate-700' : 'text-slate-600'}>
                      Minuscule
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordReqs.number ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className={passwordReqs.number ? 'text-slate-700' : 'text-slate-600'}>
                      Chiffre
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordReqs.special ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className={passwordReqs.special ? 'text-slate-700' : 'text-slate-600'}>
                      Caractère spécial (!@#$%...)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password (Signup only) */}
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-2">
                Confirmer le mot de passe
              </label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm(prev => ({
                    ...prev,
                    confirmPassword: e.target.value,
                    errors: { ...prev.errors, confirmPassword: '' },
                  }))
                }
                placeholder="••••••••••••"
                className={`w-full px-4 py-3 rounded-lg border-2 transition-colors outline-none ${
                  form.errors.confirmPassword
                    ? 'border-red-300 bg-red-50 focus:border-red-500'
                    : 'border-slate-200 bg-white focus:border-blue-500'
                }`}
                disabled={loading}
              />
              {form.errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{form.errors.confirmPassword}</p>
              )}
            </div>
          )}

          {/* Terms & Conditions (Signup only) */}
          {mode === 'signup' && (
            <div>
              <label className="flex items-start gap-3 cursor-pointer">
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
                  className="mt-1 w-4 h-4 rounded border-slate-300"
                  disabled={loading}
                />
                <span className="text-xs text-slate-600">
                  J'accepte les{' '}
                  <a href="#" className="text-blue-600 hover:underline font-medium">
                    conditions d'utilisation
                  </a>
                  {' '}et la{' '}
                  <a href="#" className="text-blue-600 hover:underline font-medium">
                    politique de confidentialité
                  </a>
                </span>
              </label>
              {form.errors.terms && (
                <p className="mt-1 text-xs text-red-600">{form.errors.terms}</p>
              )}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={
              loading || (mode === 'signup' && !isPasswordStrengthValid) || (cooldownUntil !== null && Date.now() < cooldownUntil)
            }
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-6"
          >
            {loading
              ? mode === 'login'
                ? 'Connexion en cours...'
                : 'Inscription en cours...'
              : mode === 'login'
              ? 'Se connecter'
              : 'Créer mon compte'}
          </button>
        </form>
      </div>

      {/* Security Notice */}
      <div className="text-center text-xs text-slate-600 space-y-1">
        <p>🔒 Données chiffrées bout-en-bout</p>
        <p>✓ Aucun partage de données</p>
      </div>
    </div>
  )
}
