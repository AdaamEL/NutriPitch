'use client'

import { AuthForm } from '@/components/auth-form'
import { Activity, RefreshCw, Dumbbell, TrendingDown, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react'

const features: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: Activity, title: 'Suivi Scientifique', desc: 'Calculs basés sur Mifflin-St Jeor et recommandations ISSN/ACSM' },
  { icon: RefreshCw, title: 'Calorie Cycling', desc: 'Flexibilité hebdomadaire adaptée à tes entraînements' },
  { icon: Dumbbell, title: 'Muscle Préservé', desc: '2.0g de protéines/kg = protection maximale' },
  { icon: TrendingDown, title: 'Déficit Sain', desc: '-400 kcal/jour = perte de 0.5kg/semaine' },
  { icon: ShieldCheck, title: 'Données Sécurisées', desc: 'Chiffrement bout-en-bout avec Supabase' },
  { icon: Smartphone, title: 'PWA', desc: "Installe l'app sur ton téléphone" },
]

export default function Home() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 pt-safe pb-safe">
      {/* Halos d'ambiance sobres */}
      <div className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-96 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-2">
        {/* Formulaire */}
        <div>
          <AuthForm />
        </div>

        {/* Features (desktop) */}
        <div className="hidden space-y-8 lg:block">
          <div>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              Pourquoi NutriPitch&nbsp;?
            </h3>
            <p className="mt-1 text-muted-foreground">
              Gère ton poids sainement, sans perdre de muscle
            </p>
          </div>

          <div className="grid gap-3">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-border bg-card/60 p-4"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Icon className="size-5" strokeWidth={2.25} aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
