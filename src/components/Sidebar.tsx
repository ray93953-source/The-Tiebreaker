import { useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import type { DecisionRecord } from "../types";
import { formatRelativeDate } from "../utils/scoring";

interface SidebarProps {
  decisions: DecisionRecord[];
  activeDecisionId: string | null;
  onSelectDecision: (id: string) => void;
  onNewDecision: () => void;
  onDeleteDecision: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  decisions,
  activeDecisionId,
  onSelectDecision,
  onNewDecision,
  onDeleteDecision,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [query, setQuery] = useState("");

  const filteredDecisions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return decisions;
    return decisions.filter(
      (d) =>
        d.title.toLowerCase().includes(trimmed) ||
        d.prompt.toLowerCase().includes(trimmed) ||
        d.options.some((o) => o.name.toLowerCase().includes(trimmed)),
    );
  }, [decisions, query]);

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-5 h-14 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewDecision();
            onCloseMobile();
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          The Tie Breaker
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewDecision();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Decision</span>
        </button>
      </div>

      {decisions.length > 0 && (
        <div className="px-4 pt-3 pb-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter saved decisions..."
              aria-label="Filter saved decisions"
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="px-2 pb-2 text-xs font-medium text-slate-500">
          Saved Decisions ({decisions.length})
        </div>

        {decisions.length === 0 ? (
          <div className="px-2 py-6 text-xs leading-relaxed text-slate-500">
            Decisions you analyze will be saved here locally so you can revisit weights, trade-offs, and notes anytime.
          </div>
        ) : filteredDecisions.length === 0 ? (
          <div className="px-2 py-6 text-xs text-slate-500">
            No decisions match "{query}".
          </div>
        ) : (
          <ul className="space-y-1" role="list">
            {filteredDecisions.map((item) => {
              const isActive = item.id === activeDecisionId;
              return (
                <li key={item.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDecision(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full text-left px-3 py-2.5 pr-9 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="text-sm font-medium truncate">{item.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                      <span>{item.options.length} options</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(item.updatedAt)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDecision(item.id);
                    }}
                    aria-label={`Delete ${item.title}`}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded text-slate-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="px-5 py-3.5 border-t border-slate-200 text-xs text-slate-500 shrink-0">
        Stored locally in this browser
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[272px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
