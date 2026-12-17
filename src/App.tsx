import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Menu, Pencil } from "lucide-react";
import { DecisionComposer } from "./components/DecisionComposer";
import { DecisionWorkspace } from "./components/DecisionWorkspace";
import { Sidebar } from "./components/Sidebar";
import type {
  AnalysisView,
  AnalyzeRequestPayload,
  DecisionRecord,
  ImpactLevel,
  SwotMatrix,
} from "./types";
import { computeWeightedScores, formatMarkdownExport } from "./utils/scoring";

const STORAGE_KEY = "the-tie-breaker:decisions:v1";

function loadStoredDecisions(): DecisionRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [decisions, setDecisions] = useState<DecisionRecord[]>(() => loadStoredDecisions());
  const [activeDecisionId, setActiveDecisionId] = useState<string | null>(() => {
    const initial = loadStoredDecisions();
    return initial[0]?.id ?? null;
  });
  const [activeView, setActiveView] = useState<AnalysisView>("pros-cons");
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [decisions]);

  const activeDecision = useMemo(
    () => decisions.find((d) => d.id === activeDecisionId) ?? null,
    [decisions, activeDecisionId],
  );

  const updateActiveDecision = useCallback(
    (updater: (current: DecisionRecord) => DecisionRecord) => {
      if (!activeDecisionId) return;
      setDecisions((prev) =>
        prev.map((d) =>
          d.id === activeDecisionId
            ? { ...updater(d), updatedAt: new Date().toISOString() }
            : d,
        ),
      );
    },
    [activeDecisionId],
  );

  const handleAnalyze = async (
    payload: AnalyzeRequestPayload,
    preferredView: AnalysisView,
  ) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}.`);
      }

      const now = new Date().toISOString();
      const newRecord: DecisionRecord = {
        id:
          isEditingExisting && activeDecisionId
            ? activeDecisionId
            : `dec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        prompt: payload.prompt,
        inputOptions: payload.options,
        context: payload.context,
        createdAt: isEditingExisting && activeDecision ? activeDecision.createdAt : now,
        updatedAt: now,
        title: data.title,
        framing: data.framing,
        options: data.options,
        criteria: data.criteria,
        verdict: data.verdict,
        followUps: [],
      };

      setDecisions((prev) => {
        if (isEditingExisting && activeDecisionId) {
          return [newRecord, ...prev.filter((item) => item.id !== activeDecisionId)];
        }
        return [newRecord, ...prev];
      });
      setActiveDecisionId(newRecord.id);
      setActiveView(preferredView);
      setIsEditingExisting(false);
      setFollowUpError(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not analyze this decision. Please try again.";
      setAnalyzeError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleNewDecision = () => {
    setActiveDecisionId(null);
    setIsEditingExisting(false);
    setAnalyzeError(null);
    setFollowUpError(null);
  };

  const handleSelectDecision = (id: string) => {
    setActiveDecisionId(id);
    setIsEditingExisting(false);
    setAnalyzeError(null);
    setFollowUpError(null);
  };

  const handleDeleteDecision = (id: string) => {
    setDecisions((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (activeDecisionId === id) {
        setActiveDecisionId(remaining[0]?.id ?? null);
        setIsEditingExisting(false);
      }
      return remaining;
    });
  };

  const handleToggleDismissItem = (
    optionId: string,
    kind: "pros" | "cons",
    itemId: string,
  ) => {
    updateActiveDecision((current) => ({
      ...current,
      options: current.options.map((opt) => {
        if (opt.id !== optionId) return opt;
        return {
          ...opt,
          [kind]: opt[kind].map((item) =>
            item.id === itemId ? { ...item, dismissed: !item.dismissed } : item,
          ),
        };
      }),
    }));
  };

  const handleAddCustomProCon = (
    optionId: string,
    kind: "pros" | "cons",
    title: string,
    detail: string,
    impact: ImpactLevel,
  ) => {
    updateActiveDecision((current) => ({
      ...current,
      options: current.options.map((opt) => {
        if (opt.id !== optionId) return opt;
        const newItem = {
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          detail,
          impact,
          custom: true,
        };
        return {
          ...opt,
          [kind]: [newItem, ...opt[kind]],
        };
      }),
    }));
  };

  const handleChangeWeight = (criterionId: string, weight: number) => {
    updateActiveDecision((current) => ({
      ...current,
      criteria: current.criteria.map((c) =>
        c.id === criterionId ? { ...c, weight } : c,
      ),
    }));
  };

  const handleChangeScore = (criterionId: string, optionId: string, score: number) => {
    updateActiveDecision((current) => ({
      ...current,
      criteria: current.criteria.map((c) => {
        if (c.id !== criterionId) return c;
        return {
          ...c,
          evaluations: c.evaluations.map((ev) =>
            ev.optionId === optionId ? { ...ev, score } : ev,
          ),
        };
      }),
    }));
  };

  const handleAddSwotItem = (
    optionId: string,
    quadrant: keyof SwotMatrix,
    title: string,
    detail: string,
  ) => {
    updateActiveDecision((current) => ({
      ...current,
      options: current.options.map((opt) => {
        if (opt.id !== optionId) return opt;
        return {
          ...opt,
          swot: {
            ...opt.swot,
            [quadrant]: [{ title, detail }, ...opt.swot[quadrant]],
          },
        };
      }),
    }));
  };

  const handleAskFollowUp = async (question: string) => {
    if (!activeDecision || isAskingFollowUp) return;
    setIsAskingFollowUp(true);
    setFollowUpError(null);

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: "user" as const,
      text: question,
      createdAt: new Date().toISOString(),
    };

    const existingHistory = activeDecision.followUps;
    const weightedSummary = computeWeightedScores(activeDecision);

    updateActiveDecision((current) => ({
      ...current,
      followUps: [...current.followUps, userMsg],
    }));

    try {
      const response = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          history: existingHistory,
          decisionContext: {
            title: activeDecision.title,
            prompt: activeDecision.prompt,
            context: activeDecision.context,
            weightedSummary,
            criteria: activeDecision.criteria.map((c) => ({
              name: c.name,
              weight: c.weight,
            })),
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}.`);
      }

      const assistantMsg = {
        id: `msg-a-${Date.now()}`,
        role: "assistant" as const,
        text: data.answer,
        createdAt: new Date().toISOString(),
      };

      updateActiveDecision((current) => ({
        ...current,
        followUps: [...current.followUps, assistantMsg],
      }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not get a follow-up answer right now.";
      setFollowUpError(message);
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!activeDecision) return;
    try {
      const md = formatMarkdownExport(activeDecision);
      await navigator.clipboard.writeText(md);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via textarea if clipboard permission is restricted
      const md = formatMarkdownExport(activeDecision);
      const el = document.createElement("textarea");
      el.value = md;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const showComposer = !activeDecision || isEditingExisting;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        decisions={decisions}
        activeDecisionId={activeDecisionId}
        onSelectDecision={handleSelectDecision}
        onNewDecision={handleNewDecision}
        onDeleteDecision={handleDeleteDecision}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open saved decisions sidebar"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap shrink-0">Workspace</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 truncate">
                {showComposer
                  ? isEditingExisting && activeDecision
                    ? `Edit: ${activeDecision.title}`
                    : "New Decision"
                  : activeDecision.title}
              </span>
            </nav>
          </div>

          {!showComposer && activeDecision && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsEditingExisting(true);
                  setAnalyzeError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Inputs</span>
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
            </div>
          )}
        </header>

        <main className="flex-1">
          {showComposer ? (
            <DecisionComposer
              key={isEditingExisting && activeDecision ? `edit-${activeDecision.id}` : "new"}
              initialPrompt={isEditingExisting && activeDecision ? activeDecision.prompt : ""}
              initialOptions={
                isEditingExisting && activeDecision
                  ? activeDecision.inputOptions.length >= 2
                    ? activeDecision.inputOptions
                    : activeDecision.options.map((o) => o.name)
                  : ["", ""]
              }
              initialContext={isEditingExisting && activeDecision ? activeDecision.context : ""}
              initialView={activeView}
              isSubmitting={isAnalyzing}
              error={analyzeError}
              isEditingExisting={isEditingExisting && Boolean(activeDecision)}
              onCancelEdit={() => {
                setIsEditingExisting(false);
                setAnalyzeError(null);
              }}
              onSubmit={handleAnalyze}
            />
          ) : (
            <DecisionWorkspace
              record={activeDecision}
              activeView={activeView}
              onChangeView={setActiveView}
              onToggleDismissItem={handleToggleDismissItem}
              onAddCustomProCon={handleAddCustomProCon}
              onChangeWeight={handleChangeWeight}
              onChangeScore={handleChangeScore}
              onAddSwotItem={handleAddSwotItem}
              isAskingFollowUp={isAskingFollowUp}
              followUpError={followUpError}
              onAskFollowUp={handleAskFollowUp}
            />
          )}
        </main>
      </div>
    </div>
  );
}
