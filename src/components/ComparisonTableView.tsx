import { useMemo, useState } from "react";
import { ArrowUpDown, Minus, Plus, SlidersHorizontal } from "lucide-react";
import type { ComparisonCriterion, DecisionOption, WeightedScoreResult } from "../types";

interface ComparisonTableViewProps {
  options: DecisionOption[];
  criteria: ComparisonCriterion[];
  weightedScores: WeightedScoreResult[];
  onChangeWeight: (criterionId: string, weight: number) => void;
  onChangeScore: (criterionId: string, optionId: string, score: number) => void;
}

export function ComparisonTableView({
  options,
  criteria,
  weightedScores,
  onChangeWeight,
  onChangeScore,
}: ComparisonTableViewProps) {
  const [sortByWeight, setSortByWeight] = useState(false);
  const [editScoresMode, setEditScoresMode] = useState(false);

  const displayedCriteria = useMemo(() => {
    if (!sortByWeight) return criteria;
    return [...criteria].sort((a, b) => b.weight - a.weight);
  }, [criteria, sortByWeight]);

  const leaderId = weightedScores[0]?.optionId;
  const isTied =
    weightedScores.length >= 2 &&
    weightedScores[0].weightedScore === weightedScores[1].weightedScore;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-600">
          Adjust criterion weights (1 to 5) to reflect what matters most to you. Totals recalculate live.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSortByWeight((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              sortByWeight
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortByWeight ? "Sorted by Weight" : "Sort by Weight"}</span>
          </button>
          <button
            type="button"
            onClick={() => setEditScoresMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              editScoresMode
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{editScoresMode ? "Done Editing Scores" : "Adjust Scores"}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th scope="col" className="py-3.5 px-5 text-xs font-semibold text-slate-700 w-[240px]">
                  Criterion
                </th>
                <th scope="col" className="py-3.5 px-4 text-xs font-semibold text-slate-700 w-[164px]">
                  Weight (1–5)
                </th>
                {options.map((opt) => {
                  const isLeader = !isTied && opt.id === leaderId;
                  return (
                    <th key={opt.id} scope="col" className="py-3.5 px-5 text-xs font-semibold text-slate-900">
                      <div className="flex items-baseline justify-between gap-2">
                        <span>{opt.name}</span>
                        {isLeader && (
                          <span className="text-[11px] font-medium text-blue-700 whitespace-nowrap">
                            Leading
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedCriteria.map((crit) => {
                const maxScoreInRow = Math.max(
                  ...crit.evaluations.map((e) => e.score),
                  0,
                );
                const minScoreInRow = Math.min(
                  ...crit.evaluations.map((e) => e.score),
                  10,
                );
                const hasSpread = maxScoreInRow > minScoreInRow;

                return (
                  <tr
                    key={crit.id}
                    className="hover:bg-slate-50/60 transition-colors align-top"
                  >
                    <td className="py-4 px-5">
                      <div className="text-sm font-semibold text-slate-900">{crit.name}</div>
                      <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                        {crit.description}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <div
                        role="group"
                        aria-label={`Weight for ${crit.name}`}
                        className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden"
                      >
                        {[1, 2, 3, 4, 5].map((w) => {
                          const active = crit.weight === w;
                          return (
                            <button
                              key={w}
                              type="button"
                              onClick={() => onChangeWeight(crit.id, w)}
                              aria-pressed={active}
                              className={`w-7 h-7 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                                active
                                  ? "bg-blue-600 text-white font-semibold"
                                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              }`}
                            >
                              {w}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-400">
                        {crit.weight === 5
                          ? "Critical priority"
                          : crit.weight === 4
                            ? "High priority"
                            : crit.weight === 3
                              ? "Balanced"
                              : crit.weight === 2
                                ? "Secondary"
                                : "Low priority"}
                      </div>
                    </td>
                    {options.map((opt) => {
                      const ev = crit.evaluations.find((e) => e.optionId === opt.id);
                      const score = ev?.score ?? 5;
                      const verdict = ev?.verdict ?? "—";
                      const isRowBest = hasSpread && score === maxScoreInRow;
                      const scoreColor =
                        score >= 8
                          ? "text-emerald-700"
                          : score <= 4
                            ? "text-red-700"
                            : "text-slate-800";
                      const barColor =
                        score >= 8
                          ? "bg-emerald-600"
                          : score <= 4
                            ? "bg-red-500"
                            : "bg-slate-400";

                      return (
                        <td
                          key={opt.id}
                          className={`py-4 px-5 ${isRowBest ? "bg-emerald-50/25" : ""}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-sm font-mono font-semibold tabular-nums ${scoreColor}`}>
                              {score}/10
                            </span>
                            {editScoresMode ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={score <= 1}
                                  onClick={() => onChangeScore(crit.id, opt.id, Math.max(1, score - 1))}
                                  aria-label={`Decrease ${opt.name} score for ${crit.name}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={score >= 10}
                                  onClick={() => onChangeScore(crit.id, opt.id, Math.min(10, score + 1))}
                                  aria-label={`Increase ${opt.name} score for ${crit.name}`}
                                  className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              isRowBest && (
                                <span className="text-[11px] font-medium text-emerald-700">
                                  Strongest
                                </span>
                              )
                            )}
                          </div>
                          <div className="mt-1.5 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                              style={{ width: `${score * 10}%` }}
                            />
                          </div>
                          <p className="mt-2 text-xs text-slate-600 leading-relaxed">{verdict}</p>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/90">
                <td className="py-4 px-5">
                  <div className="text-sm font-semibold text-slate-900">Weighted Total</div>
                  <div className="text-xs text-slate-500">Normalized to a 10-point scale</div>
                </td>
                <td className="py-4 px-4 text-xs font-mono text-slate-500 tabular-nums">
                  {criteria.reduce((sum, c) => sum + c.weight, 0)} total weight
                </td>
                {options.map((opt) => {
                  const res = weightedScores.find((w) => w.optionId === opt.id);
                  const isLeader = !isTied && opt.id === leaderId;
                  return (
                    <td key={opt.id} className="py-4 px-5">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-lg font-mono font-semibold tabular-nums ${
                            isLeader ? "text-blue-700" : "text-slate-900"
                          }`}
                        >
                          {res ? res.normalizedTen.toFixed(1) : "0.0"}
                          <span className="text-xs font-normal text-slate-400"> / 10</span>
                        </span>
                        {isLeader && (
                          <span className="text-xs font-medium text-blue-700">Top score</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-mono text-slate-500 tabular-nums">
                        {res?.weightedScore ?? 0} of {res?.maxPossibleScore ?? 0} pts
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
