import { streamText } from 'ai';
import { google } from '@ai-sdk/google';

// Permet à Vercel d'exécuter cette route plus rapidement (Edge Computing)
export const runtime = 'edge';

// Séparateur (U+001E, record separator) : marqueur de fin de flux derrière
// lequel on glisse les vrais compteurs de tokens Gemini. Jamais produit dans
// du texte normal → le client peut le stripper sans risque.
const USAGE_SEPARATOR = String.fromCharCode(30);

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

    // En v6, textStream N'ÉMET PAS l'erreur : elle part dans onError et le flux
    // se termine juste sans texte. On la capture ici pour pouvoir la renvoyer.
    let streamError: unknown = null;

    const result = streamText({
      // Alias « latest » = toujours le Flash courant (évite les 404 de modèle déprécié).
      // Surchargeable via GEMINI_MODEL si besoin.
      model: google(process.env.GEMINI_MODEL || 'gemini-flash-latest'),
      system: `Tu es un chef cuisinier et un préparateur physique expert en football amateur.
Ton rôle : aider l'utilisateur à atteindre ses objectifs nutritionnels avec les ingrédients
qu'il possède. Sois direct, concret et donne toujours les macros estimées
(Kcal, Protéines, Glucides, Lipides). Recommandations ancrées sur la nutrition sportive (ISSN/ACSM).${budget}`,
      messages,
      // 2 retries : réessaie les erreurs transitoires (503 « surchargé », 429)
      // avec backoff. Les erreurs non-retryables (400 clé invalide, 404 modèle)
      // échouent tout de suite — le SDK ne les réessaie pas.
      maxRetries: 2,
      // Si le client se déconnecte, on arrête Gemini au lieu de laisser tourner.
      abortSignal: req.signal,
      onError: ({ error }) => {
        streamError = error;
      },
    });

    console.log('✅ Streaming de la réponse Gemini...');

    // Pré-vol : on tire le 1er token AVANT de renvoyer une réponse en streaming.
    // Ainsi une erreur Gemini (clé invalide, quota, modèle) devient un JSON 502
    // lisible côté client, au lieu d'un ERR_EMPTY_RESPONSE opaque + crash serveur.
    const iterator = result.textStream[Symbol.asyncIterator]();
    let firstChunk: IteratorResult<string>;
    try {
      firstChunk = await iterator.next();
    } catch (err) {
      streamError = err;
      firstChunk = { done: true, value: undefined };
    }

    // Flux terminé sans aucun texte + une erreur captée → la requête a échoué.
    if (firstChunk.done && streamError) {
      const message =
        streamError instanceof Error ? streamError.message : 'Erreur du modèle Gemini';
      console.error('❌ Gemini a refusé la requête:', message);
      return new Response(JSON.stringify({ error: message }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Le 1er token est passé → la connexion Gemini est bonne, on peut streamer.
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          if (!firstChunk.done) controller.enqueue(encoder.encode(firstChunk.value));
          while (true) {
            const { done, value } = await iterator.next();
            if (done) break;
            controller.enqueue(encoder.encode(value));
          }
          const usage = await result.usage;
          const meta = {
            inputTokens: usage.inputTokens ?? 0,
            outputTokens: usage.outputTokens ?? 0,
            totalTokens: usage.totalTokens ?? 0,
          };
          controller.enqueue(encoder.encode(USAGE_SEPARATOR + JSON.stringify(meta)));
          controller.close();
        } catch (err) {
          // Déconnexion client (ECONNRESET) ou erreur tardive : on ferme
          // proprement pour ne pas remonter une uncaughtException côté serveur.
          console.error('⚠️ Flux interrompu:', err instanceof Error ? err.message : err);
          try {
            controller.close();
          } catch {
            // déjà fermé : rien à faire.
          }
        }
      },
      cancel() {
        // Le client a coupé : on relâche l'itérateur Gemini.
        void iterator.return?.(undefined);
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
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
