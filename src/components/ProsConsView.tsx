import { useState } from "react";
import { Check, Plus, RotateCcw, X } from "lucide-react";
import type { DecisionOption, ImpactLevel } from "../types";

interface ProsConsViewProps {
  options: DecisionOption[];
  onToggleDismissItem: (optionId: string, kind: "pros" | "cons", itemId: string) => void;
  onAddCustomItem: (
    optionId: string,
    kind: "pros" | "cons",
    title: string,
    detail: string,
    impact: ImpactLevel,
  ) => void;
}

const IMPACT_META: Record<ImpactLevel, { label: string; className: string }> = {
  high: { label: "High impact", className: "text-slate-900 font-semibold" },
  medium: { label: "Medium impact", className: "text-slate-600 font-medium" },
  low: { label: "Low impact", className: "text-slate-500 font-normal" },
};

export function ProsConsView({
  options,
  onToggleDismissItem,
  onAddCustomItem,
}: ProsConsViewProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>("all");
  const [impactFilter, setImpactFilter] = useState<"all" | ImpactLevel>("all");
  const [addingFor, setAddingFor] = useState<{ optionId: string; kind: "pros" | "cons" } | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newImpact, setNewImpact] = useState<ImpactLevel>("medium");

  const visibleOptions =
    selectedOptionId === "all"
      ? options
      : options.filter((o) => o.id === selectedOptionId);

  const handleOpenAdd = (optionId: string, kind: "pros" | "cons") => {
    setAddingFor({ optionId, kind });
    setNewTitle("");
    setNewDetail("");
    setNewImpact("medium");
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingFor || !newTitle.trim()) return;
    onAddCustomItem(
      addingFor.optionId,
      addingFor.kind,
      newTitle.trim(),
      newDetail.trim() || "Added as a personal consideration.",
      newImpact,
    );
    setAddingFor(null);
    setNewTitle("");
    setNewDetail("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by option"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
        >
          <button
            type="button"
            onClick={() => setSelectedOptionId("all")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedOptionId === "all"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Options ({options.length})
          </button>
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOptionId(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 max-w-[200px] truncate ${
                selectedOptionId === opt.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.name}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Filter by impact level"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
        >
          {(["all", "high", "medium", "low"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setImpactFilter(level)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                impactFilter === level
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {level === "all" ? "All Impact" : `${level[0].toUpperCase()}${level.slice(1)}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-8">
        {visibleOptions.map((opt, idx) => {
          const activePros = opt.pros.filter((p) => !p.dismissed).length;
          const activeCons = opt.cons.filter((c) => !c.dismissed).length;
          const filteredPros =
            impactFilter === "all" ? opt.pros : opt.pros.filter((p) => p.impact === impactFilter);
          const filteredCons =
            impactFilter === "all" ? opt.cons : opt.cons.filter((c) => c.impact === impactFilter);

          return (
            <section
              key={opt.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    {String(idx + 1).padStart(2, "0")}. {opt.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{opt.summary}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-emerald-700 font-medium">{activePros} pros</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 font-medium">{activeCons} cons</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                {/* Pros Column */}
                <div className="p-6 flex flex-col">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-sm font-semibold text-emerald-800">Pros</h3>
                      <span className="text-xs text-slate-400 font-mono tabular-nums">
                        {activePros} active
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd(opt.id, "pros")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Pro</span>
                    </button>
                  </div>

                  {addingFor?.optionId === opt.id && addingFor.kind === "pros" && (
                    <form
                      onSubmit={handleSaveCustom}
                      className="mb-5 pb-5 border-b border-slate-100 space-y-2.5"
                    >
                      <input
                        type="text"
                        required
                        autoFocus
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Advantage title"
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={newDetail}
                        onChange={(e) => setNewDetail(e.target.value)}
                        placeholder="Why does this matter to you? (optional)"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={newImpact}
                          onChange={(e) => setNewImpact(e.target.value as ImpactLevel)}
                          aria-label="Impact level"
                          className="text-xs border border-slate-200 rounded-md px-2.5 py-1.5 bg-white text-slate-700"
                        >
                          <option value="high">High impact</option>
                          <option value="medium">Medium impact</option>
                          <option value="low">Low impact</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {filteredPros.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No pros match this impact filter.
                    </p>
                  ) : (
                    <ul className="space-y-4 divide-y divide-slate-100" role="list">
                      {filteredPros.map((item) => (
                        <li
                          key={item.id}
                          className={`pt-4 first:pt-0 group transition-opacity ${
                            item.dismissed ? "opacity-45" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-semibold text-slate-900 ${
                                  item.dismissed ? "line-through" : ""
                                }`}
                              >
                                {item.title}
                              </div>
                              <p className="mt-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                                {item.detail}
                              </p>
                              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                                <span className={IMPACT_META[item.impact].className}>
                                  {IMPACT_META[item.impact].label}
                                </span>
                                {item.custom && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Added by you</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleDismissItem(opt.id, "pros", item.id)}
                              title={item.dismissed ? "Restore this point" : "Dismiss this point"}
                              aria-label={item.dismissed ? `Restore ${item.title}` : `Dismiss ${item.title}`}
                              className="shrink-0 w-7 h-7 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              {item.dismissed ? (
                                <RotateCcw className="w-3.5 h-3.5" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Cons Column */}
                <div className="p-6 flex flex-col">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-sm font-semibold text-red-800">Cons</h3>
                      <span className="text-xs text-slate-400 font-mono tabular-nums">
                        {activeCons} active
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd(opt.id, "cons")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Con</span>
                    </button>
                  </div>

                  {addingFor?.optionId === opt.id && addingFor.kind === "cons" && (
                    <form
                      onSubmit={handleSaveCustom}
                      className="mb-5 pb-5 border-b border-slate-100 space-y-2.5"
                    >
                      <input
                        type="text"
                        required
                        autoFocus
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Drawback or risk title"
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={newDetail}
                        onChange={(e) => setNewDetail(e.target.value)}
                        placeholder="Why is this a concern? (optional)"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={newImpact}
                          onChange={(e) => setNewImpact(e.target.value as ImpactLevel)}
                          aria-label="Impact level"
                          className="text-xs border border-slate-200 rounded-md px-2.5 py-1.5 bg-white text-slate-700"
                        >
                          <option value="high">High impact</option>
                          <option value="medium">Medium impact</option>
                          <option value="low">Low impact</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingFor(null)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {filteredCons.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No cons match this impact filter.
                    </p>
                  ) : (
                    <ul className="space-y-4 divide-y divide-slate-100" role="list">
                      {filteredCons.map((item) => (
                        <li
                          key={item.id}
                          className={`pt-4 first:pt-0 group transition-opacity ${
                            item.dismissed ? "opacity-45" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-semibold text-slate-900 ${
                                  item.dismissed ? "line-through" : ""
                                }`}
                              >
                                {item.title}
                              </div>
                              <p className="mt-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                                {item.detail}
                              </p>
                              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                                <span className={IMPACT_META[item.impact].className}>
                                  {IMPACT_META[item.impact].label}
                                </span>
                                {item.custom && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Added by you</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleDismissItem(opt.id, "cons", item.id)}
                              title={item.dismissed ? "Restore this point" : "Dismiss this point"}
                              aria-label={item.dismissed ? `Restore ${item.title}` : `Dismiss ${item.title}`}
                              className="shrink-0 w-7 h-7 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              {item.dismissed ? (
                                <RotateCcw className="w-3.5 h-3.5" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
