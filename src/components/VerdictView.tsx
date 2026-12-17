import { useState } from "react";
import { ArrowRight, CheckSquare, Loader2, Send, Square } from "lucide-react";
import type { DecisionRecord, WeightedScoreResult } from "../types";

interface VerdictViewProps {
  record: DecisionRecord;
  weightedScores: WeightedScoreResult[];
  isAskingFollowUp: boolean;
  followUpError: string | null;
  onAskFollowUp: (question: string) => Promise<void>;
}

const QUICK_STRESS_TESTS = [
  "Play devil's advocate against the leading option.",
  "Which choice is easier to reverse if I regret it in 12 months?",
  "What if my timeline or budget is 25% tighter than expected?",
];

export function VerdictView({
  record,
  weightedScores,
  isAskingFollowUp,
  followUpError,
  onAskFollowUp,
}: VerdictViewProps) {
  const [question, setQuestion] = useState("");
  const [checkedSpots, setCheckedSpots] = useState<Record<number, boolean>>({});

  const weightedLeader = weightedScores[0];
  const runnerUp = weightedScores[1];
  const isWeightedTie =
    weightedLeader && runnerUp && weightedLeader.weightedScore === runnerUp.weightedScore;
  const aiRecommendedOption = record.options.find(
    (o) => o.id === record.verdict.recommendedOptionId,
  );
  const weightsDiverged =
    !isWeightedTie &&
    weightedLeader &&
    aiRecommendedOption &&
    weightedLeader.optionId !== aiRecommendedOption.id;

  const handleToggleSpot = (index: number) => {
    setCheckedSpots((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isAskingFollowUp) return;
    setQuestion("");
    await onAskFollowUp(trimmed);
  };

  return (
    <div className="space-y-6">
      {/* Primary Verdict Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-blue-700">
              Tie-Breaker Recommendation
              {aiRecommendedOption ? ` · ${aiRecommendedOption.name}` : ""}
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
              {record.verdict.headline}
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              {record.verdict.rationale}
            </p>
          </div>

          {weightedLeader && (
            <div className="md:w-72 shrink-0 md:pl-6 md:border-l border-slate-200 space-y-3">
              <div className="text-xs font-semibold text-slate-500">
                Your Weighted Standings
              </div>
              <div className="space-y-2.5">
                {weightedScores.map((s, idx) => (
                  <div key={s.optionId}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span
                        className={`truncate ${
                          idx === 0 && !isWeightedTie
                            ? "font-semibold text-slate-900"
                            : "text-slate-700"
                        }`}
                      >
                        {s.optionName}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 shrink-0">
                        {s.normalizedTen.toFixed(1)} / 10
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          idx === 0 && !isWeightedTie ? "bg-blue-600" : "bg-slate-300"
                        }`}
                        style={{ width: `${Math.min(100, s.normalizedTen * 10)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {weightsDiverged && (
                <p className="text-xs text-amber-800 leading-relaxed pt-1">
                  Note: Your custom weights currently put{" "}
                  <span className="font-semibold">{weightedLeader.optionName}</span> ahead of
                  the initial AI pick ({aiRecommendedOption?.name}).
                </p>
              )}
              {isWeightedTie && (
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  Your top options are tied on weighted score — use the rules below or adjust
                  criteria weights to break the tie.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Decision Rules & Blind Spots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Conditional Tie-Breaker Rules
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Clear decision triggers based on which priority matters most to you right now.
          </p>

          <ul className="mt-5 divide-y divide-slate-100" role="list">
            {record.verdict.tieBreakerRules.map((rule, idx) => (
              <li key={idx} className="py-3.5 first:pt-0 last:pb-0">
                <div className="text-sm text-slate-700 leading-relaxed">{rule.condition}</div>
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>Choose {rule.chooseOptionName}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Verify Before Committing
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Key blind spots and questions worth checking before you lock in your answer.
          </p>

          <ul className="mt-5 space-y-3" role="list">
            {record.verdict.blindSpots.map((spot, idx) => {
              const checked = Boolean(checkedSpots[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => handleToggleSpot(idx)}
                    className="w-full text-left flex items-start gap-3 py-1 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-sm leading-relaxed ${
                        checked ? "line-through text-slate-400" : "text-slate-700"
                      }`}
                    >
                      {spot}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Stress-Test / Follow-Up Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Stress-Test This Decision
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Challenge assumptions, run what-if scenarios, or ask a follow-up question grounded in your current weights.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_STRESS_TESTS.map((promptText) => (
            <button
              key={promptText}
              type="button"
              disabled={isAskingFollowUp}
              onClick={() => onAskFollowUp(promptText)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-50 rounded-md transition-colors cursor-pointer text-left"
            >
              {promptText}
            </button>
          ))}
        </div>

        {record.followUps.length > 0 && (
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            {record.followUps.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === "user"
                    ? "py-1"
                    : "bg-slate-50 rounded-lg p-4 border border-slate-200/80"
                }
              >
                <div className="text-xs font-semibold text-slate-500 mb-1">
                  {msg.role === "user" ? "Your Question" : "Advisor Response"}
                </div>
                <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
        )}

        {followUpError && (
          <div
            role="alert"
            className="mt-4 px-3.5 py-2.5 rounded-md border border-red-200 bg-red-50 text-xs text-red-800"
          >
            {followUpError}
          </div>
        )}

        <form onSubmit={handleSubmitQuestion} className="mt-5 flex items-center gap-2.5">
          <input
            type="text"
            value={question}
            disabled={isAskingFollowUp}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a what-if question or push back on a trade-off..."
            aria-label="Ask a follow-up question"
            className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
          <button
            type="submit"
            disabled={isAskingFollowUp || question.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isAskingFollowUp ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Thinking...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Ask</span>
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
