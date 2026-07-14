# Guide de Test Complet - NutriPitch

## 📋 Setup Préalable

### 1. Configurer les Variables d'Environnement

Crée ou mets à jour `.env.local` à la racine du projet:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Webhook Secret
WEBHOOK_SECRET=your-super-secret-token-12345
```

**Comment obtenir les credentials Supabase:**
1. Crée un projet sur [supabase.com](https://supabase.com)
2. Va dans Settings → API
3. Copie `Project URL` et `anon public key`

### 2. Créer les Tables Supabase

Va dans Supabase SQL Editor et exécute:

```sql
-- Profils utilisateur
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  age INTEGER NOT NULL,
  weight_kg DECIMAL NOT NULL,
  height_cm INTEGER NOT NULL,
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('male', 'female')),
  activity_level VARCHAR(20) NOT NULL CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'intense')),
  target_daily_calories INTEGER NOT NULL,
  target_weekly_calories INTEGER NOT NULL,
  target_protein_g INTEGER NOT NULL,
  target_carbs_g INTEGER NOT NULL,
  target_fats_g INTEGER NOT NULL,
  bmr INTEGER NOT NULL,
  tdee INTEGER NOT NULL
);

-- Aliments favoris
CREATE TABLE food_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  name VARCHAR(255) NOT NULL,
  calories INTEGER NOT NULL,
  protein_g INTEGER NOT NULL,
  carbs_g INTEGER NOT NULL,
  fats_g INTEGER NOT NULL
);

-- Logs quotidiens
CREATE TABLE daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  food_name VARCHAR(255) NOT NULL,
  calories INTEGER NOT NULL,
  protein_g INTEGER NOT NULL,
  carbs_g INTEGER NOT NULL,
  fats_g INTEGER NOT NULL
);

-- Index pour perfs
CREATE INDEX idx_daily_logs_user_date ON daily_logs(user_id, log_date);
CREATE INDEX idx_food_favorites_user ON food_favorites(user_id);
```

### 3. Activer l'Authentication

1. Va dans Supabase → Authentication → Providers
2. Active "Email" (non-OAuth pour commencer)
3. Configure les templates email (optionnel)

---

## 🧪 Procédure de Test Complète

### Phase 1: Authentification

#### Test Login/Signup

1. Lance l'app: `npm run dev`
2. Ouvre `http://localhost:3000`
3. **S'inscrire:**
   - Email: `testeur@example.com`
   - Mot de passe: `Test123456`
   - Clique "S'inscrire"
   - Attends redirection vers onboarding ✅

4. **Se Connecter:** (après)
   - Utilise les mêmes credentials
   - Clique "Se connecter"
   - Attends redirection vers dashboard ✅

---

### Phase 2: Onboarding

**Données test pour un footballeur:**

| Champ | Valeur |
|-------|--------|
| Genre | Homme |
| Âge | 25 ans |
| Poids | 75 kg |
| Taille | 180 cm |
| Activité | Modéré (Footballeur) |

**Vérifications après création du profil:**

- ✅ Profil créé en BDD (`user_profiles`)
- ✅ Redirection vers `/dashboard`
- ✅ Les calculs sont corrects:

  ```
  BMR = (10 × 75) + (6.25 × 180) - (5 × 25) + 5
      = 750 + 1125 - 125 + 5 = 1755 kcal
  
  TDEE = 1755 × 1.55 = 2720 kcal
  
  Cible quotidienne = 2720 - 400 = 2320 kcal
  
  Protéines = 75 × 2.0 = 150g (600 kcal)
  Lipides = 75 × 1.0 = 75g (675 kcal)
  Glucides = (2320 - 600 - 675) / 4 = 261g
  ```

---

### Phase 3: Dashboard Quotidien

#### Test 1: Ajouter un Aliment aux Favoris

1. Aller à `/favorites`
2. Clique "➕ Ajouter"
3. Remplis le formulaire:
   - Nom: "Poulet Grillé (100g)"
   - Calories: 165
   - Protéines: 31g
   - Glucides: 0g
   - Lipides: 3.6g
4. Clique "Sauvegarder"
5. Vérifie en BDD → `food_favorites` ✅

#### Test 2: Ajouter via Quick Add

1. Va au Dashboard (`/dashboard`)
2. Vois la section "Aliments favoris"
3. Clique sur le favori créé
4. Vérifie dans la Timeline du jour ✅
5. Jauge circulaire met à jour:
   - Calories restantes: 2320 - 165 = 2155 kcal
   - Pourcentage: 7%

#### Test 3: Supprimer un Log

1. Vois le log dans la Timeline
2. Clique le bouton "✕"
3. Le log disparaît ✅
4. Jauge revient à 2320 kcal

---

### Phase 4: Vue Hebdomadaire

#### Test 1: Graphique 7 Jours

1. Va à `/weekly`
2. Ajoute plusieurs logs via dashboard sur plusieurs jours:
   
   ```
   Jour 1 (Lundi):     2000 kcal ✅
   Jour 2 (Mardi):     2400 kcal 🏋️
   Jour 3 (Mercredi):  1800 kcal (repos)
   Jour 4 (Jeudi):     2300 kcal
   ```

3. Vérifie le graphique en barres s'actualise
4. Total semaine calculé correctement
5. Budget hebdomadaire s'affiche

---

### Phase 5: Page Science

1. Va à `/science`
2. Vérifie que toutes les sections chargent
3. Test les liens internes (si dans le CSS)
4. Scrolle jusqu'au bottom
5. Valide que les formules mathématiques s'affichent correctement

---

### Phase 6: Navigation et Logout

1. Va à `/dashboard`
2. Vois la NavBar en bas avec 5 boutons:
   - 📊 Dashboard
   - 📈 Hebdo
   - 🍽️ Favoris
   - 🔬 Science
   - 🚪 Logout

3. Clique sur chaque bouton → redirection OK ✅
4. Clique "🚪" → Logout → Redirection vers "/" ✅
5. Essaie d'accéder à `/dashboard` → Redirection vers "/" ✅ (Middleware fonctionne)

---

### Phase 7: Webhook Siri (Avancé)

#### Test via cURL

```bash
# Ouvre PowerShell et exécute:

$headers = @{
    "x-webhook-token" = "your-super-secret-token-12345"
    "Content-Type" = "application/json"
}

$body = @{
    user_id = "YOUR_USER_UUID"
    food_name = "Barre Énergétique"
    calories = 250
    protein_g = 8
    carbs_g = 45
    fats_g = 5
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/api/webhooks/quick-add" `
    -Method POST `
    -Headers $headers `
    -Body $body
```

**Réponse attendue:**
```json
{
  "success": true,
  "message": "Barre Énergétique ajouté (250 kcal)",
  "data": [...]
}
```

**Vérifications:**
- ✅ Log créé en BDD à la date du jour
- ✅ Dashboard se met à jour
- ✅ Respecte le token secret (sinon 401)

---

### Phase 8: PWA Installation (Optionnel)

1. Ouvre l'app sur mobile (iOS/Android)
2. Clique Menu → "Add to Home Screen"
3. Lance depuis l'écran d'accueil
4. Vérifie `display: standalone` en mode fullscreen
5. Test accès hors ligne (service worker)

---

## 🔍 Checklist de Test

- [ ] Signup fonctionne
- [ ] Login fonctionne
- [ ] Onboarding calcule les bonnes cibles
- [ ] Dashboard affiche jauge circulaire
- [ ] Quick Add fonctionne
- [ ] Suppression de logs OK
- [ ] Vue hebdomadaire 7 jours OK
- [ ] Page Science charge
- [ ] Navigation entre pages OK
- [ ] Logout déconnecte
- [ ] Middleware protège les routes
- [ ] Webhook Siri fonctionne
- [ ] Données en BDD persistant

---

## 🛠️ Commandes Utiles

```bash
# Développement
npm run dev

# Build
npm run build

# Tests TypeScript
npm run lint

# Vérifier erreurs
npm run check

# Supabase CLI (si tu l'utilises)
supabase start
supabase db push
```

---

## 📱 Debug Tips

### Browser DevTools
- F12 → Console pour les erreurs JS
- F12 → Network pour voir les appels API
- F12 → Application → Cookies pour voir Supabase session

### Logs Supabase
1. Va dans le Dashboard Supabase
2. Logs → Query Performance
3. Vois tous les INSERT/SELECT de l'app

### Terminal Next.js
- Regarde les erreurs TypeScript compilations
- Vérifier que `.env.local` est bien loadé

---

## 🚨 Problèmes Courants

### "NEXT_PUBLIC_SUPABASE_URL is undefined"
→ Redémarre `npm run dev` après modification `.env.local`

### "User not found" (Onboarding)
→ Le middleware attend un profil, assure-toi d'atteindre la fin du wizard

### "Unauthorized" (Webhook)
→ Le token secret ne match pas. Vérifie `WEBHOOK_SECRET` dans `.env.local`

### "Insert failed"
→ Regarde les contraintes Supabase (FK, NOT NULL, etc.)

---

Bon test ! 🚀
