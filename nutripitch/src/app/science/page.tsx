export const metadata = {
  title: 'Science - NutriPitch',
  description: 'Comprendre la méthode NutriPitch',
}

export default function SciencePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 p-4">
        <h1 className="text-2xl font-bold text-gray-900">🔬 La Méthode NutriPitch</h1>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8 pb-20">
        {/* Section 1: Mifflin-St Jeor */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-blue-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📐 Formule Mifflin-St Jeor</h2>
          <p className="text-gray-700 mb-4">
            Le BMR (Basal Metabolic Rate) est le nombre de calories que ton corps brûle au repos. 
            C'est la base de tous nos calculs.
          </p>

          <div className="bg-blue-50 p-4 rounded-lg mb-4 font-mono text-sm">
            <p className="mb-3">
              <strong>Hommes:</strong><br />
              BMR = (10 × poids_kg) + (6.25 × taille_cm) - (5 × âge) + 5
            </p>
            <p>
              <strong>Femmes:</strong><br />
              BMR = (10 × poids_kg) + (6.25 × taille_cm) - (5 × âge) - 161
            </p>
          </div>

          <p className="text-sm text-gray-600">
            ✓ Méthode scientifique validée cliniquement depuis 1990<br />
            ✓ Plus précise que les autres formules (Harris-Benedict, Katch-McArdle)<br />
            ✓ Tient compte du sexe et de l'âge
          </p>
        </section>

        {/* Section 2: TDEE */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-green-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">⚡ TDEE (Dépense Énergétique Totale)</h2>
          <p className="text-gray-700 mb-4">
            Le TDEE est ton BMR multiplié par un facteur d'activité qui représente ton style de vie.
          </p>

          <div className="bg-green-50 p-4 rounded-lg mb-4 font-mono text-sm space-y-2">
            <p>TDEE = BMR × Facteur d'activité</p>
            <hr className="my-2" />
            <p>🪑 Sédentaire: × 1.2 (bureau, peu de sport)</p>
            <p>🚶 Léger: × 1.375 (1-3h activité/jour)</p>
            <p>🏃 Modéré: × 1.55 <strong>← Footballeurs</strong></p>
            <p>💪 Intense: × 1.725 ({'>'} 5h/jour, entraînement intensif)</p>
          </div>

          <p className="text-sm text-gray-600">
            Pour un footballeur, on préréglage 1.55 car les entraînements + matchs = 3-5h d'activité.
          </p>
        </section>

        {/* Section 3: Calorie Cycling */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-orange-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">🔄 Calorie Cycling (Perte de Poids)</h2>
          <p className="text-gray-700 mb-4">
            NutriPitch applique un déficit calorique de <strong>400 kcal/jour</strong> pour perdre du poids 
            sans perdre du muscle.
          </p>

          <div className="bg-orange-50 p-4 rounded-lg mb-4">
            <p className="font-semibold text-gray-900 mb-2">Calcul:</p>
            <p className="font-mono text-sm mb-3">
              Cible Quotidienne = TDEE - 400 kcal<br />
              Cible Hebdomadaire = Cible Quotidienne × 7
            </p>
            <p className="text-sm text-gray-600">
              <strong>Exemple:</strong> Si ton TDEE = 2400 kcal<br />
              → Cible quotidienne = 2000 kcal<br />
              → Cible hebdomadaire = 14,000 kcal
            </p>
          </div>

          <div className="text-sm text-gray-600 space-y-2">
            <div>📊 <strong>Objectif perte:</strong> ~1 livre (0.45 kg) par semaine</div>
            <div>🎯 <strong>Déficit choisi:</strong> 400 kcal = déficit sain validé scientifiquement</div>
            <div>⚠️ <strong>Attention:</strong> Un déficit {'>'} 500 kcal risque la perte musculaire</div>
          </div>
        </section>

        {/* Section 4: Macros UEFA */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-purple-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">🥇 Distribution Macros (Standard UEFA)</h2>
          <p className="text-gray-700 mb-4">
            Pour un déficit calorique en football, la répartition des macronutriments est critique 
            pour conserver la masse musculaire.
          </p>

          <div className="bg-purple-50 p-4 rounded-lg mb-4 space-y-3">
            <div>
              <p className="font-semibold text-gray-900">🥚 Protéines: 2.0g / kg de poids</p>
              <p className="text-sm text-gray-600 font-mono">
                × 4 kcal/g = Calories protéines<br />
                Exemple: 75 kg → 150g protéines/jour = 600 kcal
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">🌰 Lipides: 1.0g / kg de poids</p>
              <p className="text-sm text-gray-600 font-mono">
                × 9 kcal/g = Calories lipides<br />
                Exemple: 75 kg → 75g lipides/jour = 675 kcal
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">🍞 Glucides: Reste des calories</p>
              <p className="text-sm text-gray-600 font-mono">
                (Cible quotidienne - Protéines kcal - Lipides kcal) / 4 = Glucides g<br />
                Exemple: (2000 - 600 - 675) / 4 = 181g glucides/jour
              </p>
            </div>
          </div>

          <div className="text-sm text-gray-600 space-y-2">
            <div>✓ <strong>Protéines élevées (2.0g/kg):</strong> Préserve le muscle en déficit</div>
            <div>✓ <strong>Lipides modérés (1.0g/kg):</strong> Production hormonale normale</div>
            <div>✓ <strong>Glucides souples:</strong> Adapté à l'intensité entraînement</div>
          </div>
        </section>

        {/* Section 5: Protection musculaire */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-red-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">💪 Protection Musculaire</h2>
          <p className="text-gray-700 mb-4">
            Pourquoi 2.0g de protéines/kg? Parce qu'en déficit, tu risques la perte musculaire 
            sans apport protéique suffisant.
          </p>

          <div className="bg-red-50 p-4 rounded-lg mb-4 space-y-3">
            <div>
              <p className="font-semibold text-gray-900">Sans déficit (maintenance):</p>
              <p className="text-sm text-gray-600">1.6-1.8g protéines/kg suffit</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Avec déficit calorique:</p>
              <p className="text-sm text-gray-600">2.0g protéines/kg = standard clinique</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">En déficit intense ({'>'} 500 kcal):</p>
              <p className="text-sm text-gray-600">Jusqu'à 2.4g/kg pour athlètes</p>
            </div>
          </div>

          <p className="text-sm text-gray-600">
            📚 Source: Academy of Nutrition and Dietetics, International Society of Sports Nutrition
          </p>
        </section>

        {/* Section 6: Suivi hebdomadaire */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-cyan-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📅 Suivi Hebdomadaire</h2>
          <p className="text-gray-700 mb-4">
            Au lieu de gérer chaque jour individuellement, NutriPitch te donne une vue hebdomadaire.
            Cela te permet plus de flexibilité.
          </p>

          <div className="bg-cyan-50 p-4 rounded-lg mb-4 space-y-3">
            <div>
              <p className="font-semibold text-gray-900">Dimanche: 1800 kcal</p>
              <p className="text-sm text-gray-600">Repos, journée moins active</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Jeudi: 2400 kcal</p>
              <p className="text-sm text-gray-600">Jour de match ou entraînement intense</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">→ Total semaine: 14,000 kcal (cible)</p>
              <p className="text-sm text-gray-600">✓ La flexibilité quotidienne + respect du déficit</p>
            </div>
          </div>

          <p className="text-sm text-gray-600">
            Ce système s'appelle <strong>"Calorie Cycling"</strong> et est préféré par les athlètes 
            car il s'adapte aux variations d'entraînement.
          </p>
        </section>

        {/* Section 7: FAQ */}
        <section className="bg-white rounded-lg p-6 border-l-4 border-gray-500">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">❓ Questions Fréquentes</h2>

          <div className="space-y-4">
            <div>
              <p className="font-semibold text-gray-900">Q: Combien de temps pour voir des résultats?</p>
              <p className="text-sm text-gray-700 mt-1">
                R: 2-3 semaines minimum pour voir des changements. Les chiffres peuvent fluctuer avec 
                la rétention d'eau et les cycles hormonaux.
              </p>
            </div>

            <div>
              <p className="font-semibold text-gray-900">Q: Je dois adapter si je suis femme?</p>
              <p className="text-sm text-gray-700 mt-1">
                R: Oui, la formule Mifflin-St Jeor l'ajuste automatiquement. Les macros (protéines/lipides) 
                restent par kg de poids.
              </p>
            </div>

            <div>
              <p className="font-semibold text-gray-900">Q: Et si j'ai un jour très actif?</p>
              <p className="text-sm text-gray-700 mt-1">
                R: Tu peux manger plus ce jour-là! Le système hebdomadaire permet cette flexibilité. 
                Veille juste à rester dans le budget total.
              </p>
            </div>

            <div>
              <p className="font-semibold text-gray-900">Q: Les supplements protéine comptent?</p>
              <p className="text-sm text-gray-700 mt-1">
                R: Absolument. 30g de whey = 120 kcal + 25g protéines, à compter dans ton suivi.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <div className="bg-linear-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white text-center">
          <p className="mb-4">
            Tu as maintenant tous les outils pour gérer ton poids de façon scientifique, 
            sans perte musculaire.
          </p>
          <p className="text-sm opacity-90">
            📊 Suivi quotidien + flexibilité hebdomadaire = succès à long terme
          </p>
        </div>
      </div>
    </div>
  )
}
