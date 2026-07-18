'use client';

import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, Bot, User, LoaderCircle, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { fetchProfile, getEffectiveTargets } from '@/lib/profile';
import { calculateCaloriesRemaining, calculateMacrosRemaining } from '@/utils/nutritionCalculations';
import type { DailyLog } from '@/types/database';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface DailyContext {
  remainingCalories: number;
  targetCalories: number;
  remainingProtein: number;
  remainingCarbs: number;
  remainingFats: number;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [localInput, setLocalInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [context, setContext] = useState<DailyContext | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Charge le budget nutritionnel restant du jour pour contextualiser le coach.
  useEffect(() => {
    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const profile = await fetchProfile();
        if (!profile) return;

        const targets = getEffectiveTargets(profile);
        const today = new Date().toISOString().split('T')[0];
        const { data: logs } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', user.id)
          .eq('log_date', today);

        type Totals = { calories: number; protein_g: number; carbs_g: number; fats_g: number };
        const consumed = ((logs ?? []) as DailyLog[]).reduce<Totals>(
          (acc, l: DailyLog) => ({
            calories: acc.calories + l.calories,
            protein_g: acc.protein_g + l.protein_g,
            carbs_g: acc.carbs_g + l.carbs_g,
            fats_g: acc.fats_g + l.fats_g,
          }),
          { calories: 0, protein_g: 0, carbs_g: 0, fats_g: 0 }
        );

        const cal = calculateCaloriesRemaining(targets.target_daily_calories, consumed.calories);
        const macros = calculateMacrosRemaining(
          {
            protein_g: targets.target_protein_g,
            carbs_g: targets.target_carbs_g,
            fats_g: targets.target_fats_g,
          },
          consumed
        );
        setContext({
          remainingCalories: cal.remaining,
          targetCalories: targets.target_daily_calories,
          remainingProtein: macros.protein_g,
          remainingCarbs: macros.carbs_g,
          remainingFats: macros.fats_g,
        });
      } catch {
        // Contexte optionnel : on ignore silencieusement si indisponible.
      }
    })();
  }, []);

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!localInput.trim()) return;

    const userMessage = localInput.trim();
    setLocalInput('');
    setError(null);

    // Ajouter le message de l'utilisateur
    const newUserMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
    };
    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...messages.map((m) => ({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: m.content,
            })),
            { role: 'user', content: userMessage },
          ],
          context,
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur API: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Pas de réponse du serveur');

      const decoder = new TextDecoder();
      let assistantMessage = '';

      const assistantId = (Date.now() + 1).toString();
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
        },
      ]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        assistantMessage += chunk;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: assistantMessage } : m
          )
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      console.error('❌ Erreur:', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-dvh w-full max-w-2xl flex-col">
      {/* En-tête */}
      <header className="sticky top-0 z-30 flex shrink-0 items-center gap-3 border-b border-border bg-background/85 px-4 py-3.5 pt-safe backdrop-blur-lg">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
          <MessageCircle className="size-5" strokeWidth={2.25} aria-hidden />
        </span>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">Coach NutriPitch</h1>
          <p className="text-xs text-muted-foreground">Ton assistant nutrition IA</p>
        </div>
      </header>

      {/* Messages */}
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <span className="grid size-14 place-items-center rounded-3xl bg-secondary text-muted-foreground">
              <Bot className="size-7" aria-hidden />
            </span>
            <p className="text-sm font-medium text-foreground">Commence une conversation</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Pose une question sur ta nutrition, tes repas ou tes objectifs.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} className={cn('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}>
                {!isUser && (
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                    <Bot className="size-4" aria-hidden />
                  </span>
                )}
                <div
                  className={cn(
                    'max-w-[80%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-sm',
                    isUser
                      ? 'rounded-br-lg bg-primary text-primary-foreground'
                      : 'rounded-bl-lg bg-secondary text-foreground'
                  )}
                >
                  {m.content}
                </div>
                {isUser && (
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                    <User className="size-4" aria-hidden />
                  </span>
                )}
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex justify-start gap-2.5">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <Bot className="size-4" aria-hidden />
            </span>
            <div className="flex gap-1 rounded-3xl rounded-bl-lg bg-secondary px-4 py-3.5">
              <span className="size-2 animate-bounce rounded-full bg-muted-foreground" />
              <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0.2s]" />
              <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0.4s]" />
            </div>
          </div>
        )}

        {error && (
          <div className="mx-auto flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-foreground">
            <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
            <span>Erreur : {error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Saisie (au-dessus de la nav) */}
      <form
        onSubmit={handleFormSubmit}
        className="sticky bottom-0 flex shrink-0 items-center gap-2 border-t border-border bg-background/90 px-4 pt-3 pb-safe-nav backdrop-blur-lg"
      >
        <input
          className="h-12 flex-1 rounded-2xl border border-border bg-input/40 px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/40 disabled:opacity-60"
          value={localInput}
          placeholder="Qu'est-ce qu'on mange ?"
          onChange={(e) => setLocalInput(e.target.value)}
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !localInput.trim()}
          aria-label="Envoyer"
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-40"
        >
          {isLoading ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <Send className="size-5" aria-hidden />
          )}
        </button>
      </form>
    </div>
  );
}