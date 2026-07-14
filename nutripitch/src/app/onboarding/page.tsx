import { OnboardingWizard } from './onboarding-wizard'
import { WavyBackground } from '@/components/ui/wavy-background'

export const metadata = {
  title: 'Onboarding - NutriPitch',
  description: 'Créer ton profil nutritionnel personnalisé',
}

export default function OnboardingPage() {
  return (
    <WavyBackground
      colors={['#2563eb', '#1e40af', '#0c4a6e']}
      backgroundFill="#0f172a"
      waveOpacity={0.3}
      blur={8}
      speed="slow"
      containerClassName="w-full h-screen"
      className="absolute inset-0"
    >
      <main className="relative min-h-screen flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">🏈</h1>
            <h2 className="text-2xl font-bold text-white mb-1">Bienvenue</h2>
            <p className="text-blue-100">Crée ton profil en 2 minutes</p>
          </div>

          {/* Wizard Card */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
            <OnboardingWizard />
          </div>

          {/* Security Notice */}
          <div className="mt-8 text-center text-xs text-blue-100 space-y-1">
            <p>🔒 Tes données sont sécurisées</p>
            <p>✓ Chiffrage bout-en-bout</p>
          </div>
        </div>
      </main>
    </WavyBackground>
  )
}
