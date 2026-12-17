import { useMemo } from "react";
import type { AnalysisView, DecisionRecord, ImpactLevel, SwotMatrix } from "../types";
import { computeWeightedScores, formatRelativeDate } from "../utils/scoring";
import { ComparisonTableView } from "./ComparisonTableView";
import { ProsConsView } from "./ProsConsView";
import { SwotAnalysisView } from "./SwotAnalysisView";
import { VerdictView } from "./VerdictView";

interface DecisionWorkspaceProps {
  record: DecisionRecord;
  activeView: AnalysisView;
  onChangeView: (view: AnalysisView) => void;
  onToggleDismissItem: (optionId: string, kind: "pros" | "cons", itemId: string) => void;
  onAddCustomProCon: (
    optionId: string,
    kind: "pros" | "cons",
    title: string,
    detail: string,
    impact: ImpactLevel,
  ) => void;
  onChangeWeight: (criterionId: string, weight: number) => void;
  onChangeScore: (criterionId: string, optionId: string, score: number) => void;
  onAddSwotItem: (
    optionId: string,
    quadrant: keyof SwotMatrix,
    title: string,
    detail: string,
  ) => void;
  isAskingFollowUp: boolean;
  followUpError: string | null;
  onAskFollowUp: (question: string) => Promise<void>;
}

const TABS: { id: AnalysisView; label: string }[] = [
  { id: "pros-cons", label: "Pros & Cons" },
  { id: "comparison", label: "Comparison Table" },
  { id: "swot", label: "SWOT Analysis" },
  { id: "verdict", label: "Verdict & Stress-Test" },
];

export function DecisionWorkspace({
  record,
  activeView,
  onChangeView,
  onToggleDismissItem,
  onAddCustomProCon,
  onChangeWeight,
  onChangeScore,
  onAddSwotItem,
  isAskingFollowUp,
  followUpError,
  onAskFollowUp,
}: DecisionWorkspaceProps) {
  const weightedScores = useMemo(() => computeWeightedScores(record), [record]);

  const leader = weightedScores[0];
  const runnerUp = weightedScores[1];
  const isTied =
    Boolean(leader && runnerUp && leader.weightedScore === runnerUp.weightedScore);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 sm:py-9 space-y-7">
      {/* Decision Title & Framing */}
      <header className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
          <span>{record.options.length} options</span>
          <span aria-hidden="true">·</span>
          <span>{record.criteria.length} criteria</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">Updated {formatRelativeDate(record.updatedAt)}</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
          {record.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 max-w-3xl leading-relaxed">
          {record.framing}
        </p>
      </header>

      {/* Live Weighted Standings Strip */}
      <section
        aria-label="Live weighted option standings"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div
          className={`grid grid-cols-1 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 ${
            weightedScores.length === 2
              ? "sm:grid-cols-2"
              : weightedScores.length === 3
                ? "sm:grid-cols-3"
                : "sm:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {weightedScores.map((item, idx) => {
            const isTop = !isTied && idx === 0;
            return (
              <div key={item.optionId} className="px-5 py-4 flex flex-col justify-between">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {item.optionName}
                  </span>
                  {isTop ? (
                    <span className="text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
                      Leading
                    </span>
                  ) : isTied && idx <= 1 ? (
                    <span className="text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
                      Tied
                    </span>
                  ) : null}
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-3">
                  <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {item.normalizedTen.toFixed(1)}
                    <span className="text-xs font-normal text-slate-400"> / 10</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                    <span className="text-emerald-700">{item.activeProsCount}P</span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span className="text-red-700">{item.activeConsCount}C</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Framework Tab Bar */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav
          role="tablist"
          aria-label="Decision analysis frameworks"
          className="flex items-center gap-6 min-w-max"
        >
          {TABS.map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeView(tab.id)}
                className={`pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-t ${
                  active
                    ? "border-blue-600 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Active Analysis Panel */}
      <div role="tabpanel">
        {activeView === "pros-cons" && (
          <ProsConsView
            options={record.options}
            onToggleDismissItem={onToggleDismissItem}
            onAddCustomItem={onAddCustomProCon}
          />
        )}

        {activeView === "comparison" && (
          <ComparisonTableView
            options={record.options}
            criteria={record.criteria}
            weightedScores={weightedScores}
            onChangeWeight={onChangeWeight}
            onChangeScore={onChangeScore}
          />
        )}

        {activeView === "swot" && (
          <SwotAnalysisView
            options={record.options}
            onAddSwotItem={onAddSwotItem}
          />
        )}

        {activeView === "verdict" && (
          <VerdictView
            record={record}
            weightedScores={weightedScores}
            isAskingFollowUp={isAskingFollowUp}
            followUpError={followUpError}
            onAskFollowUp={onAskFollowUp}
          />
        )}
      </div>
    </div>
  );
}
