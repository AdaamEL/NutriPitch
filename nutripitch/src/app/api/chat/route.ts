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

    // On récupère les messages envoyés par ton interface front-end
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Format de messages invalide' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log('📨 Messages reçus:', messages.length);

    // On appelle Gemini avec notre System Prompt personnalisé
    const result = streamText({
      model: google('gemini-2.0-flash'),
      system: `Tu es un chef cuisinier et un préparateur physique expert en football. 
             Ton rôle est d'aider l'utilisateur à atteindre ses objectifs nutritionnels 
             avec les ingrédients qu'il possède. Sois direct, professionnel et donne 
             toujours les macros (Kcal, Protéines, Glucides, Lipides).`,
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