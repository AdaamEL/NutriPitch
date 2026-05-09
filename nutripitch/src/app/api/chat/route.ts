import { streamText } from 'ai';
import { google } from '@ai-sdk/google';

// Permet à Vercel d'exécuter cette route plus rapidement (Edge Computing)
export const runtime = 'edge';

export async function POST(req: Request) {
  // On récupère les messages envoyés par ton interface front-end
  const { messages } = await req.json();

  // On appelle Gemini avec notre System Prompt personnalisé
  const result = streamText({
    model: google('gemini-1.5-pro-latest'), // Le modèle surpuissant de Gemini
    system: `Tu es un chef cuisinier et un préparateur physique expert en football. 
             Ton rôle est d'aider l'utilisateur à atteindre ses objectifs nutritionnels 
             avec les ingrédients qu'il possède. Sois direct, professionnel et donne 
             toujours les macros (Kcal, Protéines, Glucides, Lipides).`,
    messages,
  });

  // On renvoie la réponse en "streaming" (mot par mot) au frontend
  return result.toTextStreamResponse();
}