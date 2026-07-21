'use client';

import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, Bot, User, LoaderCircle, TriangleAlert, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { fetchProfile, getEffectiveTargets } from '@/lib/profile';
import { calculateCaloriesRemaining, calculateMacrosRemaining, applyDayCalories } from '@/utils/nutritionCalculations';
import { fetchDayTarget } from '@/lib/day-target';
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

// Mémoire éphémère : la conversation survit à un refresh mais pas à la
// fermeture de l'onglet (sessionStorage, pas localStorage).
const STORAGE_KEY = 'nutripitch:coach:messages';

// Compteur de tokens (estimé) : conso mensuelle vs plafond auto-défini.
// Persisté par mois dans localStorage → reset automatique le mois suivant.
const USAGE_KEY = 'nutripitch:coach:usage';
const MONTHLY_TOKEN_BUDGET = 500_000;
// Estimation de secours : ~4 caractères par token (utilisée seulement si les
// vrais compteurs Gemini sont absents de la réponse).
const estimateTokens = (chars: number) => Math.ceil(chars / 4);
// Doit correspondre à USAGE_SEPARATOR côté route API (U+001E).
const USAGE_SEP = String.fromCharCode(30);

// Traduit les erreurs techniques en message clair pour l'utilisateur.
const friendlyError = (message: string): string => {
  if (/high demand|overloaded|try again later|surchargé|unavailable|503/i.test(message))
    return 'Le coach est momentanément surchargé. Réessaie dans quelques secondes.';
  if (/api key not valid|api_key_invalid|401|403/i.test(message))
    return 'Clé API Gemini invalide. Vérifie GOOGLE_GENERATIVE_AI_API_KEY.';
  if (/quota|rate limit|429/i.test(message))
    return 'Quota Gemini atteint. Réessaie plus tard.';
  if (/failed to fetch|networkerror|load failed/i.test(message))
    return 'Connexion au serveur impossible. Vérifie ta connexion.';
  return message;
};
const currentMonth = () => new Date().toISOString().slice(0, 7); // 'YYYY-MM'
const formatTokens = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n);

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [localInput, setLocalInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [context, setContext] = useState<DailyContext | null>(null);
  const [usageTokens, setUsageTokens] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);
  const usageLoadedRef = useRef(false);

  // Restaure la conversation au montage (une seule fois).
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw) as Message[]);
    } catch {
      // storage indisponible / JSON corrompu : on repart d'une conversation vierge.
    }
  }, []);

  // Persiste à chaque changement. On SAUTE le 1er run (montage) : à ce moment
  // `messages` vaut encore [] (le setState de restauration n'a pas commité), et
  // écrire écraserait le storage avec [] → conversation perdue au retour.
  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // quota / mode privé : la persistance est best-effort.
    }
  }, [messages]);

  // Restaure la conso du mois courant (reset si on a changé de mois).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(USAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { month: string; tokens: number };
        setUsageTokens(saved.month === currentMonth() ? saved.tokens : 0);
      }
    } catch {
      // storage indisponible : compteur repart de zéro.
    }
  }, []);

  // Persiste la conso, taguée par mois. Même garde « saute le 1er run ».
  useEffect(() => {
    if (!usageLoadedRef.current) {
      usageLoadedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(USAGE_KEY, JSON.stringify({ month: currentMonth(), tokens: usageTokens }));
    } catch {
      // best-effort.
    }
  }, [usageTokens]);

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

        // Objectif effectif du jour : base profil, ou surcharge « calorie
        // cycling » si l'utilisateur a ajusté la journée (repos/match…).
        const today = new Date().toISOString().split('T')[0];
        const baseTargets = getEffectiveTargets(profile);
        const dayOverride = await fetchDayTarget(today);
        const targets = dayOverride != null ? applyDayCalories(baseTargets, dayOverride) : baseTargets;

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

  // Cœur d'envoi : interroge le coach avec l'historique déjà construit.
  // (Le dernier message de `apiMessages` doit être la question de l'utilisateur.)
  const streamCoach = async (apiMessages: { role: string; content: string }[]) => {
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, context }),
      });

      if (!response.ok) {
        // La route renvoie { error } en JSON : on montre le vrai message
        // (ex. « API key not valid ») plutôt qu'un code opaque.
        const detail = await response
          .json()
          .then((body) => (body && typeof body.error === 'string' ? body.error : null))
          .catch(() => null);
        throw new Error(detail ?? `Erreur API: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Pas de réponse du serveur');

      const decoder = new TextDecoder();
      let raw = '';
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

        raw += decoder.decode(value, { stream: true });

        // Le texte affiché s'arrête au séparateur (les compteurs de tokens
        // arrivent après, on ne les montre pas dans la bulle).
        const sep = raw.indexOf(USAGE_SEP);
        assistantMessage = sep === -1 ? raw : raw.slice(0, sep);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: assistantMessage } : m
          )
        );
      }

      // Vrais compteurs Gemini (après le séparateur) ; sinon fallback estimé.
      let exchangeTokens = 0;
      const sep = raw.indexOf(USAGE_SEP);
      if (sep !== -1) {
        try {
          const meta = JSON.parse(raw.slice(sep + 1)) as { totalTokens?: number };
          if (typeof meta.totalTokens === 'number') exchangeTokens = meta.totalTokens;
        } catch {
          // Fin de flux illisible : on retombe sur l'estimation.
        }
      }
      if (exchangeTokens === 0) {
        const inputChars = apiMessages.reduce((n, m) => n + m.content.length, 0);
        exchangeTokens = estimateTokens(inputChars + assistantMessage.length);
      }
      setUsageTokens((t) => t + exchangeTokens);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(friendlyError(rawMessage));
      console.error('❌ Erreur:', rawMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!localInput.trim() || isLoading) return;

    const userMessage = localInput.trim();
    setLocalInput('');

    const newUserMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
    };
    // On construit l'historique API AVANT le setState (closure encore à jour).
    const apiMessages = [
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage },
    ];
    setMessages((prev) => [...prev, newUserMessage]);
    await streamCoach(apiMessages);
  };

  // Réessaie la dernière question sans la retaper (surcharge Gemini, réseau…).
  // Aucune bulle assistant n'est ajoutée en cas d'erreur → le dernier message
  // est déjà la question ; on renvoie tel quel l'historique courant.
  const handleRetry = () => {
    if (isLoading || messages.length === 0) return;
    const apiMessages = messages.map((m) => ({ role: m.role, content: m.content }));
    if (apiMessages[apiMessages.length - 1]?.role !== 'user') return;
    void streamCoach(apiMessages);
  };

  // « Réfléchit » : points animés seulement tant qu'aucun token n'est arrivé.
  const lastMessage = messages[messages.length - 1];
  const isThinking =
    isLoading && (!lastMessage || lastMessage.role === 'user' || lastMessage.content === '');

  // Conso tokens (vrais compteurs Gemini) vs plafond mensuel.
  const remainingTokens = Math.max(0, MONTHLY_TOKEN_BUDGET - usageTokens);
  const usagePct = Math.min(100, (usageTokens / MONTHLY_TOKEN_BUDGET) * 100);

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

        {/* Conso tokens du mois (compteurs Gemini réels, auto-reset le mois suivant) */}
        <div
          className="ml-auto flex w-24 shrink-0 flex-col items-end gap-1"
          title={`${usageTokens.toLocaleString('fr-FR')} tokens utilisés ce mois-ci · ${remainingTokens.toLocaleString('fr-FR')} restants sur ${MONTHLY_TOKEN_BUDGET.toLocaleString('fr-FR')}`}
        >
          <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
            {formatTokens(remainingTokens)} <span className="text-muted-foreground/60">restants</span>
          </span>
          <span className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <span
              className={cn(
                'block h-full rounded-full transition-all duration-500',
                usagePct >= 90 ? 'bg-destructive' : usagePct >= 70 ? 'bg-warning' : 'bg-primary'
              )}
              style={{ width: `${usagePct}%` }}
            />
          </span>
          <span className="text-[9px] tabular-nums text-muted-foreground/60">
            {formatTokens(usageTokens)}/{formatTokens(MONTHLY_TOKEN_BUDGET)}
          </span>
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

        {isThinking && (
          <div className="flex justify-start gap-2.5">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <Bot className="size-4" aria-hidden />
            </span>
            <div className="flex min-w-36 flex-col gap-2 rounded-3xl rounded-bl-lg bg-secondary px-4 py-3">
              <span className="text-xs font-medium text-muted-foreground">Le coach réfléchit…</span>
              <span className="progress-indeterminate h-1.5 w-full rounded-full bg-muted" />
            </div>
          </div>
        )}

        {error && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-foreground">
            <div className="flex items-center gap-2">
              <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
              <span className="text-center">{error}</span>
            </div>
            {messages[messages.length - 1]?.role === 'user' && (
              <button
                onClick={handleRetry}
                disabled={isLoading}
                className="flex h-9 items-center gap-1.5 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-40"
              >
                <RotateCcw className="size-4" aria-hidden />
                Réessayer
              </button>
            )}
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