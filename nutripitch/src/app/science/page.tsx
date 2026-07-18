import {
  FlaskConical,
  Calculator,
  Zap,
  RefreshCw,
  Award,
  Dumbbell,
  CalendarDays,
  Info,
  Check,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { AppHeader } from '@/components/app-header'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const metadata = {
  title: 'Science - NutriPitch',
  description: 'Comprendre la méthode NutriPitch',
}

function Section({
  icon: Icon,
  title,
  accent,
  children,
}: {
  icon: LucideIcon
  title: string
  accent: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <span className={cn('grid size-10 shrink-0 place-items-center rounded-2xl', accent)}>
            <Icon className="size-5" strokeWidth={2.25} aria-hidden />
          </span>
          <h2 className="text-lg font-bold tracking-tight text-foreground">{title}</h2>
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-secondary/50 p-4 font-mono text-sm text-foreground/90">
      {children}
    </div>
  )
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-sm text-muted-foreground">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2">
          <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export default function SciencePage() {
  return (
    <div className="min-h-screen pb-safe-nav">
      <AppHeader icon={FlaskConical} title="La Méthode NutriPitch" subtitle="La science derrière tes objectifs" />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {/* Mifflin-St Jeor */}
        <Section icon={Calculator} title="Formule Mifflin-St Jeor" accent="bg-primary/15 text-primary">
          <p className="text-sm text-muted-foreground">
            Le BMR (Basal Metabolic Rate) est le nombre de calories que ton corps brûle au repos.
            C&apos;est la base de tous nos calculs.
          </p>
          <Formula>
            <p className="mb-3">
              <strong className="text-foreground">Hommes&nbsp;:</strong>
              <br />
              BMR = (10 × poids_kg) + (6.25 × taille_cm) − (5 × âge) + 5
            </p>
            <p>
              <strong className="text-foreground">Femmes&nbsp;:</strong>
              <br />
              BMR = (10 × poids_kg) + (6.25 × taille_cm) − (5 × âge) − 161
            </p>
          </Formula>
          <CheckList
            items={[
              'Méthode scientifique validée cliniquement depuis 1990',
              'Plus précise que Harris-Benedict ou Katch-McArdle',
              'Tient compte du sexe et de l’âge',
            ]}
          />
        </Section>

        {/* TDEE */}
        <Section icon={Zap} title="TDEE (Dépense Énergétique Totale)" accent="bg-accent/15 text-accent">
          <p className="text-sm text-muted-foreground">
            Le TDEE est ton BMR multiplié par un facteur d&apos;activité qui représente ton style de vie.
          </p>
          <Formula>
            <p className="mb-2">TDEE = BMR × Facteur d&apos;activité</p>
            <div className="my-2 border-t border-border" />
            <p>Sédentaire&nbsp;: × 1.2</p>
            <p>Léger&nbsp;: × 1.375</p>
            <p className="text-primary">Modéré&nbsp;: × 1.55 ← Footballeurs</p>
            <p>Intense&nbsp;: × 1.725</p>
          </Formula>
          <p className="text-sm text-muted-foreground">
            Pour un footballeur, on prérègle 1.55 car entraînements + matchs = 3-5h d&apos;activité.
          </p>
        </Section>

        {/* Calorie Cycling */}
        <Section icon={RefreshCw} title="Calorie Cycling (Perte de poids)" accent="bg-warning/15 text-warning">
          <p className="text-sm text-muted-foreground">
            NutriPitch applique un déficit calorique de{' '}
            <strong className="text-foreground">400 kcal/jour</strong> pour perdre du poids sans perdre de muscle.
          </p>
          <Formula>
            <p className="mb-2 font-sans font-semibold text-foreground">Calcul</p>
            <p className="mb-3">
              Cible Quotidienne = TDEE − 400 kcal
              <br />
              Cible Hebdomadaire = Cible Quotidienne × 7
            </p>
            <p className="font-sans text-xs text-muted-foreground">
              Ex : TDEE 2400 → quotidien 2000 → hebdo 14 000 kcal
            </p>
          </Formula>
          <CheckList
            items={[
              'Objectif : ~0.45 kg par semaine',
              'Déficit 400 kcal = sain et validé scientifiquement',
            ]}
          />
          <div className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning/10 p-3.5 text-sm text-foreground/90">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <span>Un déficit &gt; 500 kcal risque la perte musculaire.</span>
          </div>
        </Section>

        {/* Macros ISSN / ACSM */}
        <Section icon={Award} title="Distribution Macros (ISSN / ACSM)" accent="bg-fats/15 text-fats">
          <p className="text-sm text-muted-foreground">
            En déficit, la répartition des macronutriments est critique pour conserver la masse musculaire.
          </p>
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-secondary/50 p-3.5">
              <p className="font-semibold text-protein">Protéines : 2.0g / kg</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                × 4 kcal/g · Ex : 75 kg → 150g = 600 kcal
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-secondary/50 p-3.5">
              <p className="font-semibold text-fats">Lipides : 1.0g / kg</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                × 9 kcal/g · Ex : 75 kg → 75g = 675 kcal
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-secondary/50 p-3.5">
              <p className="font-semibold text-carbs">Glucides : le reste</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                (Cible − Prot − Lip) / 4 · Ex : (2000−600−675)/4 = 181g
              </p>
            </div>
          </div>
        </Section>

        {/* Protection musculaire */}
        <Section icon={Dumbbell} title="Protection Musculaire" accent="bg-protein/15 text-protein">
          <p className="text-sm text-muted-foreground">
            Pourquoi 2.0g de protéines/kg&nbsp;? En déficit, tu risques la perte musculaire sans apport suffisant.
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
              <span className="text-muted-foreground">Maintenance</span>
              <span className="font-semibold text-foreground">1.6–1.8 g/kg</span>
            </div>
            <div className="flex justify-between rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2.5">
              <span className="text-muted-foreground">Avec déficit</span>
              <span className="font-semibold text-primary">2.0 g/kg</span>
            </div>
            <div className="flex justify-between rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
              <span className="text-muted-foreground">Déficit intense</span>
              <span className="font-semibold text-foreground">jusqu&apos;à 2.4 g/kg</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Source : Academy of Nutrition and Dietetics, International Society of Sports Nutrition
          </p>
        </Section>

        {/* Suivi hebdomadaire */}
        <Section icon={CalendarDays} title="Suivi Hebdomadaire" accent="bg-accent/15 text-accent">
          <p className="text-sm text-muted-foreground">
            Au lieu de gérer chaque jour isolément, NutriPitch raisonne à la semaine — plus de flexibilité.
          </p>
          <div className="space-y-2">
            <div className="rounded-2xl border border-border bg-secondary/50 p-3.5">
              <p className="font-semibold text-foreground">Dimanche : 1800 kcal</p>
              <p className="text-xs text-muted-foreground">Repos, journée moins active</p>
            </div>
            <div className="rounded-2xl border border-border bg-secondary/50 p-3.5">
              <p className="font-semibold text-foreground">Jeudi : 2400 kcal</p>
              <p className="text-xs text-muted-foreground">Jour de match ou entraînement intense</p>
            </div>
            <div className="rounded-2xl border border-primary/25 bg-primary/10 p-3.5">
              <p className="font-semibold text-primary">Total semaine : 14 000 kcal</p>
              <p className="text-xs text-muted-foreground">Flexibilité quotidienne + respect du déficit</p>
            </div>
          </div>
        </Section>

        {/* FAQ */}
        <Section icon={Info} title="Questions Fréquentes" accent="bg-muted text-muted-foreground">
          <div className="space-y-4 text-sm">
            {[
              {
                q: 'Combien de temps pour voir des résultats ?',
                a: '2-3 semaines minimum. Les chiffres fluctuent avec la rétention d’eau et les cycles hormonaux.',
              },
              {
                q: 'Faut-il adapter si je suis une femme ?',
                a: 'La formule Mifflin-St Jeor l’ajuste automatiquement. Les macros restent par kg de poids.',
              },
              {
                q: 'Et si j’ai un jour très actif ?',
                a: 'Tu peux manger plus ce jour-là ! Le système hebdomadaire le permet, tant que le budget total est respecté.',
              },
              {
                q: 'Les suppléments protéinés comptent ?',
                a: 'Absolument. 30g de whey = 120 kcal + 25g protéines, à compter dans ton suivi.',
              },
            ].map((item) => (
              <div key={item.q}>
                <p className="font-semibold text-foreground">{item.q}</p>
                <p className="mt-1 text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* CTA */}
        <Card className="border-primary/25 bg-primary/10">
          <CardContent className="space-y-2 text-center">
            <p className="text-sm text-foreground/90">
              Tu as maintenant tous les outils pour gérer ton poids scientifiquement, sans perte musculaire.
            </p>
            <p className="text-xs font-medium text-primary">
              Suivi quotidien + flexibilité hebdomadaire = succès à long terme
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
