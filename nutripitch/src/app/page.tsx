'use client'

import { AuthForm } from '@/components/auth-form'

export default function Home() {
  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left: Auth Form */}
        <div>
          <AuthForm />
        </div>

        {/* Right: Features (Desktop only) */}
        <div className="hidden lg:block space-y-8">
          <div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Pourquoi NutriPitch ?</h3>
            <p className="text-slate-600">Gère ton poids sainement, sans perdre de muscle</p>
          </div>

          <div className="space-y-4">
            {[
              {
                icon: '📊',
                title: 'Suivi Scientifique',
                desc: 'Calculs basés sur Mifflin-St Jeor et standards UEFA',
              },
              {
                icon: '🎯',
                title: 'Calorie Cycling',
                desc: 'Flexibilité hebdomadaire adaptée à tes entraînements',
              },
              {
                icon: '💪',
                title: 'Muscle Préservé',
                desc: '2.0g de protéines/kg = protection maximale',
              },
              {
                icon: '⚡',
                title: 'Déficit Sain',
                desc: '-400 kcal/jour = perte de 0.5kg/semaine',
              },
              {
                icon: '🔒',
                title: 'Données Sécurisées',
                desc: 'Chiffrement bout-en-bout avec Supabase',
              },
              {
                icon: '📱',
                title: 'PWA',
                desc: 'Installe l\'app sur ton téléphone',
              },
            ].map((feature, idx) => (
              <div key={idx} className="flex gap-4">
                <div className="text-2xl shrink-0">{feature.icon}</div>
                <div>
                  <p className="font-semibold text-slate-900">{feature.title}</p>
                  <p className="text-sm text-slate-600">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
