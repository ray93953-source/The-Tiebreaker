import { useState } from "react";
import { Check, Plus } from "lucide-react";
import type { DecisionOption, SwotMatrix } from "../types";

type SwotQuadrantKey = keyof SwotMatrix;

interface SwotAnalysisViewProps {
  options: DecisionOption[];
  onAddSwotItem: (
    optionId: string,
    quadrant: SwotQuadrantKey,
    title: string,
    detail: string,
  ) => void;
}

const QUADRANTS: {
  key: SwotQuadrantKey;
  title: string;
  axis: string;
  headingClass: string;
}[] = [
  {
    key: "strengths",
    title: "Strengths",
    axis: "Internal · Helpful",
    headingClass: "text-emerald-800",
  },
  {
    key: "weaknesses",
    title: "Weaknesses",
    axis: "Internal · Harmful",
    headingClass: "text-red-800",
  },
  {
    key: "opportunities",
    title: "Opportunities",
    axis: "External · Helpful",
    headingClass: "text-blue-800",
  },
  {
    key: "threats",
    title: "Threats",
    axis: "External · Harmful",
    headingClass: "text-amber-800",
  },
];

export function SwotAnalysisView({ options, onAddSwotItem }: SwotAnalysisViewProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>(options[0]?.id ?? "");
  const [addingQuadrant, setAddingQuadrant] = useState<SwotQuadrantKey | null>(null);
  const [titleInput, setTitleInput] = useState("");
  const [detailInput, setDetailInput] = useState("");

  const activeOption = options.find((o) => o.id === selectedOptionId) ?? options[0];

  if (!activeOption) {
    return null;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingQuadrant || !titleInput.trim()) return;
    onAddSwotItem(
      activeOption.id,
      addingQuadrant,
      titleInput.trim(),
      detailInput.trim() || "Added from your own assessment.",
    );
    setAddingQuadrant(null);
    setTitleInput("");
    setDetailInput("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Select option for SWOT analysis"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
        >
          {options.map((opt) => {
            const active = opt.id === activeOption.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedOptionId(opt.id);
                  setAddingQuadrant(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 max-w-[240px] truncate ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.name}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          Inspecting internal attributes and external forces for{" "}
          <span className="font-medium text-slate-800">{activeOption.name}</span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            SWOT Matrix — {activeOption.name}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">{activeOption.summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 border-collapse">
          {QUADRANTS.map((q, index) => {
            const items = activeOption.swot[q.key] ?? [];
            const borderClasses =
              index === 0
                ? "md:border-r md:border-b border-slate-200"
                : index === 1
                  ? "md:border-b border-slate-200"
                  : index === 2
                    ? "md:border-r border-slate-200"
                    : "";

            return (
              <section key={q.key} className={`p-6 ${borderClasses}`}>
                <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
                  <div>
                    <h3 className={`text-sm font-semibold ${q.headingClass}`}>{q.title}</h3>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {q.axis} · <span className="font-mono tabular-nums">{items.length}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingQuadrant(q.key);
                      setTitleInput("");
                      setDetailInput("");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {addingQuadrant === q.key && (
                  <form
                    onSubmit={handleSave}
                    className="mb-4 pb-4 border-b border-slate-100 space-y-2"
                  >
                    <input
                      type="text"
                      required
                      autoFocus
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder={`Add a ${q.title.slice(0, -1).toLowerCase()}...`}
                      className="w-full px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={detailInput}
                      onChange={(e) => setDetailInput(e.target.value)}
                      placeholder="Brief detail or implication (optional)"
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAddingQuadrant(null)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </div>
                  </form>
                )}

                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">No items listed yet.</p>
                ) : (
                  <ul className="space-y-3.5" role="list">
                    {items.map((item, itemIdx) => (
                      <li key={`${q.key}-${itemIdx}`}>
                        <div className="text-sm font-medium text-slate-900">{item.title}</div>
                        <p className="mt-0.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                          {item.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
