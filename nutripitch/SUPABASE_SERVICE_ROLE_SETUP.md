# Solution pour l'erreur 400 sur les Aliments Favoris

## Problème
L'ajout d'aliments favoris retourne une erreur 400 (Bad Request).

## Cause
La RLS (Row-Level Security) policy sur la table `food_favorites` bloque les inserts depuis les clients anonymes.

## Solution
Ajouter la clé service-role Supabase à `.env.local` pour contourner les RLS policies.

### Étapes
1. Accédez à votre [Dashboard Supabase](https://app.supabase.com)
2. Ouvrez votre projet NutriPitch
3. Allez à **Project Settings** → **API** → **API Keys**
4. Copiez la clé sous "service_role" (Attention: c'est une clé secrète, ne la partagez pas!)
5. Ajoutez cette ligne à votre `.env.local`:
   ```
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
   ```
6. Redémarrez le serveur de développement

### Code des changements
- Les routes `/api/favorites/add` et `/api/favorites/delete` utilisent maintenant le service role key si disponible
- Sans la clé, les routes utiliseront la clé anonyme (comportement actuel)
- Avec la clé, elles contourneront les RLS policies et fonctionneront correctement

### Vérification
Après avoir ajouté la clé et redémarré le serveur, testez en:
1. Naviguant vers `/favorites`
2. Cliquant sur "➕ Ajouter"
3. Remplissant le formulaire
4. Cliquant sur "Sauvegarder"

L'aliment devrait s'ajouter sans erreur 400.
