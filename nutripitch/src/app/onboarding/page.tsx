import { OnboardingWizard } from './onboarding-wizard'
import { WavyBackground } from '@/components/ui/wavy-background'
import { ShieldCheck } from 'lucide-react'

export const metadata = {
  title: 'Onboarding - NutriPitch',
  description: 'Créer ton profil nutritionnel personnalisé',
}

export default function OnboardingPage() {
  return (
    <WavyBackground
      colors={['#10b981', '#0891b2', '#0d9488', '#134e4a']}
      backgroundFill="#0d1210"
      waveOpacity={0.35}
      blur={9}
      speed="slow"
      containerClassName="w-full h-screen"
      className="absolute inset-0"
    >
      <main className="relative z-10 flex min-h-screen items-center justify-center p-4 pt-safe pb-safe">
        <div className="w-full max-w-md">
          {/* En-tête */}
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white">Bienvenue</h2>
            <p className="mt-1 text-sm text-white/70">Crée ton profil en 2 minutes</p>
          </div>

          {/* Carte wizard */}
          <div className="rounded-3xl border border-white/10 bg-card/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
            <OnboardingWizard />
          </div>

          {/* Note de sécurité */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-white/70">
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            <span>Données sécurisées · chiffrage bout-en-bout</span>
          </div>
        </div>
      </main>
    </WavyBackground>
  )
}
