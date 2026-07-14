# ✅ NutriPitch - Phase 1 Complétée

## 📦 Ce qui a été implémenté

### 🧮 Moteur Mathématique
- `src/utils/nutritionCalculations.ts` - Tous les calculs:
  - ✅ BMR (Mifflin-St Jeor)
  - ✅ TDEE + facteurs d'activité
  - ✅ Déficit calorique -400 kcal
  - ✅ Macros UEFA (2.0g/kg protéines)
  - ✅ Calculs résiduels quotidiens & hebdomadaires

### 🔐 Backend & Database
- `src/types/database.ts` - Schéma TypeScript Supabase
- `src/lib/supabase.ts` - Client Supabase initialisé
- `src/middleware.ts` - Protection des routes (auth required)
- `src/app/api/webhooks/quick-add/route.ts` - Webhook Siri

### 🎨 Interfaces Utilisateur
1. **`/` - Page d'Accueil**
   - Login/Signup avec Supabase Auth
   - Deux modes: Connexion & Inscription
   - Design attrayant avec cards info

2. **`/onboarding` - Wizard 6 étapes**
   - Genre → Âge → Poids → Taille → Activité → Résumé
   - Validation en temps réel
   - Calculs automatiques au submit
   - Redirection Dashboard après

3. **`/dashboard` - Suivi Quotidien**
   - 🎯 Jauge circulaire des calories
   - ⚡ Section "Quick Add" (aliments favoris)
   - 📝 Timeline des repas du jour
   - 🗑️ Suppression de logs

4. **`/weekly` - Vue Hebdomadaire**
   - 📊 Graphique 7 jours
   - 📈 Budget hebdomadaire
   - 📉 Statut (on-track/under/over)
   - 🎯 Cible quotidienne référence

5. **`/favorites` - Gestion Aliments**
   - ➕ Ajouter favoris
   - ✕ Supprimer favoris
   - 📋 Liste avec macros

6. **`/science` - Explications**
   - 📐 Formule Mifflin-St Jeor
   - ⚡ Calcul TDEE
   - 🔄 Calorie Cycling expliqué
   - 🥇 Distribution Macros UEFA
   - 💪 Protection musculaire
   - 📅 Suivi hebdomadaire
   - ❓ FAQ

### 📱 Navigation
- NavBar fixe en bas (visible sauf accueil/onboarding)
- 5 boutons: Dashboard, Hebdo, Favoris, Science, Logout
- Highlight de la page active

---

## 🚀 Avant de Tester

### 1. Setup `.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
WEBHOOK_SECRET=your-secret-token
```

### 2. Créer les Tables Supabase

Voir [TESTING.md](./TESTING.md) pour les scripts SQL

### 3. Lancer l'app

```bash
npm run dev
```

---

## 📚 Documentation

- **[TESTING.md](./TESTING.md)** - Guide complet de test (8 phases)
- **[CLAUDE.md](./CLAUDE.md)** - Aide à l'IA (à jour)
- **[AGENTS.md](./AGENTS.md)** - Agents personnalisés

---

## 📋 Fichiers Créés

```
src/
├── utils/
│   └── nutritionCalculations.ts        ✅ Moteur complet
├── types/
│   └── database.ts                      ✅ Schéma Supabase
├── lib/
│   └── supabase.ts                      ✅ Client Supabase
├── components/
│   └── navigation.tsx                   ✅ NavBar
├── middleware.ts                        ✅ Auth middleware
├── app/
│   ├── page.tsx                         ✅ Login/Signup
│   ├── layout.tsx                       ✅ Layout principal
│   ├── onboarding/
│   │   ├── page.tsx                     ✅ Page onboarding
│   │   └── onboarding-wizard.tsx        ✅ Composant wizard
│   ├── dashboard/
│   │   ├── page.tsx                     ✅ Page dashboard
│   │   └── dashboard-client.tsx         ✅ Composant client
│   ├── weekly/
│   │   ├── page.tsx                     ✅ Page hebdo
│   │   └── weekly-client.tsx            ✅ Composant client
│   ├── favorites/
│   │   ├── page.tsx                     ✅ Page favoris
│   │   └── favorites-client.tsx         ✅ Composant client
│   ├── science/
│   │   └── page.tsx                     ✅ Page science
│   └── api/
│       └── webhooks/
│           └── quick-add/
│               └── route.ts             ✅ API webhook

📄 TESTING.md                            ✅ Guide de test
```

---

## ✨ Prochaines Étapes Possibles

### Phase 2 (Optionnel):
- [ ] PWA Manifest.json complet
- [ ] Service Worker pour offline
- [ ] Dark mode toggle
- [ ] Export données (PDF/CSV)
- [ ] Notifications push

### Phase 3 (Chatbot):
- [ ] Intégration IA personnalisée (mise de côté pour Phase 2)

---

## 📞 Support

Si erreur:

1. **"NEXT_PUBLIC_SUPABASE_URL undefined"**
   → Redémarre: `npm run dev`

2. **"Middleware error"**
   → Vérifie les tables Supabase existent

3. **"Insert failed"**
   → Regarde les contraintes SQL (FK, NOT NULL)

---

## 🎯 Architecture Résumée

```
┌─────────────────────────────────────────┐
│         NEXTJS 15 FRONTEND              │
│  (Tailwind + TypeScript React)          │
└──────────┬──────────────────────────────┘
           │
           ├─→ /                    (Auth: Login/Signup)
           ├─→ /onboarding         (Wizard 6 steps)
           ├─→ /dashboard          (Daily tracking)
           ├─→ /weekly             (7-day overview)
           ├─→ /favorites          (CRUD aliments)
           ├─→ /science            (Educational)
           └─→ /api/webhooks/quick-add  (Siri hook)
                       │
                       ↓
┌─────────────────────────────────────────┐
│      SUPABASE (PostgreSQL + Auth)       │
│                                         │
│  ├─ user_profiles   (calculs)          │
│  ├─ food_favorites  (aliments)         │
│  └─ daily_logs      (logs)             │
└─────────────────────────────────────────┘
           │
           ↓
   Formules mathématiques
   (Mifflin-St Jeor, TDEE, Macros)
```

---

**C'est bon pour tester ! 🏈**

Lance `npm run dev` et ouvre http://localhost:3000
Puis consulte [TESTING.md](./TESTING.md) pour la procédure complète.
