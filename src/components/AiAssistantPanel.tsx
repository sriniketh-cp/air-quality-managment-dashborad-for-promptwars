'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { AiStructuredAnswer, AqiSnapshot, HouseholdProfile } from '@/types/breathewise';

interface ChatExchange {
  id: string;
  question: string;
  answer?: AiStructuredAnswer;
  error?: string;
}

const SUGGESTED_PROMPTS = [
  'Is it safe to go jogging outside today?',
  'How can I protect my family during severe winter smog?',
  'What can I do to improve indoor air quality without buying an air purifier?',
  'How can I reduce pollution during my daily commute?',
  'What should my family change in our daily routine?',
  'How can our apartment community reduce air pollution?',
];

export function AiAssistantPanel({
  profile,
  aqi,
}: {
  profile: HouseholdProfile | null;
  aqi: AqiSnapshot | null;
}) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [exchanges, setExchanges] = useState<ChatExchange[]>([]);
  const nextIdRef = useRef(0);

  async function askQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (trimmed.length < 3 || loading) return;

    nextIdRef.current += 1;
    const id = `exchange-${nextIdRef.current}`;
    setLoading(true);
    setQuestion('');
    setExchanges((prev) => [...prev, { id, question: trimmed }]);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          aqi,
          profileOverride: profile,
        }),
      });
      const data = (await res.json()) as {
        answer?: AiStructuredAnswer;
        error?: string;
      };

      if (!res.ok || !data.answer) {
        setExchanges((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, error: data.error ?? 'BreatheWise AI is currently unavailable.' }
              : item
          )
        );
      } else {
        setExchanges((prev) =>
          prev.map((item) => (item.id === id ? { ...item, answer: data.answer } : item))
        );
      }
    } catch {
      setExchanges((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, error: 'Network error contacting BreatheWise AI.' }
            : item
        )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="ai-heading" className="space-y-6">
      <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="ai-heading" className="text-lg font-bold text-slate-900">
                BreatheWise AI Assistant
              </h2>
              <p className="text-xs text-slate-600">
                Powered by Google Gemini • Personalized to{' '}
                {profile?.city ? `${profile.city}` : 'your session'} &amp;{' '}
                {aqi ? `current AQI (${aqi.indexValue ?? 'N/A'})` : 'available air data'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            5-Part Structured Guidance
          </span>
        </div>

        {/* Suggested Prompts */}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Common Family Questions
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => askQuestion(p)}
                className="rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-1.5 text-left text-xs font-medium text-teal-950 hover:bg-teal-100/70 disabled:opacity-60 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="mt-5 flex gap-2"
        >
          <label htmlFor="ai-question-input" className="sr-only">
            Ask BreatheWise AI a question
          </label>
          <input
            id="ai-question-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about jogging today, indoor air without a purifier, commute swaps..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900"
          />
          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            Ask AI
          </button>
        </form>
      </div>

      {/* Responses */}
      <div className="space-y-4" aria-live="polite">
        {exchanges.map((ex) => (
          <article
            key={ex.id}
            className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Your Question
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">{ex.question}</h3>
            </div>

            {!ex.answer && !ex.error && (
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
                Analyzing your household profile and air quality context...
              </div>
            )}

            {ex.error && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-800 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Gemini AI Unavailable</p>
                  <p className="mt-1 text-xs leading-relaxed">{ex.error}</p>
                </div>
              </div>
            )}

            {ex.answer && (
              <div className="space-y-4 text-sm text-slate-800">
                <div className="rounded-xl bg-[#f4fbf7] p-4 border border-emerald-100">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    1. Situation Assessment
                  </p>
                  <p className="mt-1 leading-relaxed">{ex.answer.situationAssessment}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                      2. Recommended Actions
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {ex.answer.recommendedActions.map((act, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-sky-800">
                      3. Practical Implementation Steps
                    </p>
                    <ol className="mt-2 list-decimal list-inside space-y-1.5">
                      {ex.answer.implementationSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-sky-50/60 p-4 border border-sky-100">
                    <p className="text-xs font-bold uppercase tracking-wider text-sky-900">
                      4. Estimated Exposure / Environmental Impact
                    </p>
                    <p className="mt-1 leading-relaxed">{ex.answer.estimatedImpact}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      5. Reasoning
                    </p>
                    <p className="mt-1 leading-relaxed">{ex.answer.reasoning}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
                  <span>
                    {ex.answer.medicalDisclaimer} (Model: {ex.answer.modelUsed}
                    {ex.answer.cached ? ' • Cached' : ''})
                  </span>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
