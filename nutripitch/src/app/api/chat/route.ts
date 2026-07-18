import { streamText } from 'ai';
import { google } from '@ai-sdk/google';

// Permet à Vercel d'exécuter cette route plus rapidement (Edge Computing)
export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    // Vérifier que la clé API est configurée
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      console.error('❌ GOOGLE_GENERATIVE_AI_API_KEY n\'est pas définie');
      return new Response(
        JSON.stringify({ error: 'Clé API Google Gemini non configurée' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Messages + contexte nutritionnel du jour (calculé côté client)
    const { messages, context } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Format de messages invalide' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log('📨 Messages reçus:', messages.length);

    // Contexte injecté dans le system prompt : ~80% de la valeur du coach.
    // (RAG optionnel, réservé à l'étape 6 si le « prompt seul » montre ses limites.)
    const budget =
      context && typeof context.remainingCalories === 'number'
        ? `\n\nCONTEXTE DU JOUR (à respecter dans tes suggestions) :
- Calories restantes aujourd'hui : ${context.remainingCalories} kcal (objectif ${context.targetCalories ?? '?'} kcal)
- Protéines restantes : ${context.remainingProtein ?? '?'} g
- Glucides restants : ${context.remainingCarbs ?? '?'} g
- Lipides restants : ${context.remainingFats ?? '?'} g
Propose des repas/quantités qui tiennent dans ce budget restant.`
        : '';

    const result = streamText({
      // Alias « latest » = toujours le Flash courant (évite les 404 de modèle déprécié).
      // Surchargeable via GEMINI_MODEL si besoin.
      model: google(process.env.GEMINI_MODEL || 'gemini-flash-latest'),
      system: `Tu es un chef cuisinier et un préparateur physique expert en football amateur.
Ton rôle : aider l'utilisateur à atteindre ses objectifs nutritionnels avec les ingrédients
qu'il possède. Sois direct, concret et donne toujours les macros estimées
(Kcal, Protéines, Glucides, Lipides). Recommandations ancrées sur la nutrition sportive (ISSN/ACSM).${budget}`,
      messages,
    });

    console.log('✅ Streaming de la réponse Gemini...');

    // On renvoie la réponse en "streaming" (mot par mot) au frontend
    return result.toTextStreamResponse();
  } catch (error) {
    console.error('❌ Erreur API:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Erreur du serveur',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}