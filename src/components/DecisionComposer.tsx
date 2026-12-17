import { useState } from "react";
import { ArrowRight, Loader2, Plus, Trash2 } from "lucide-react";
import type { AnalysisView, AnalyzeRequestPayload } from "../types";
import { DECISION_PRESETS, type DecisionPreset } from "../utils/examples";

interface DecisionComposerProps {
  initialPrompt?: string;
  initialOptions?: string[];
  initialContext?: string;
  initialView: AnalysisView;
  isSubmitting: boolean;
  error: string | null;
  isEditingExisting?: boolean;
  onCancelEdit?: () => void;
  onSubmit: (payload: AnalyzeRequestPayload, preferredView: AnalysisView) => void;
}

const VIEW_CHOICES: { id: AnalysisView; label: string }[] = [
  { id: "pros-cons", label: "Pros & Cons" },
  { id: "comparison", label: "Comparison Table" },
  { id: "swot", label: "SWOT Analysis" },
  { id: "verdict", label: "Verdict" },
];

export function DecisionComposer({
  initialPrompt = "",
  initialOptions = ["", ""],
  initialContext = "",
  initialView,
  isSubmitting,
  error,
  isEditingExisting = false,
  onCancelEdit,
  onSubmit,
}: DecisionComposerProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [options, setOptions] = useState<string[]>(
    initialOptions.length >= 2 ? initialOptions : ["", ""],
  );
  const [context, setContext] = useState(initialContext);
  const [preferredView, setPreferredView] = useState<AnalysisView>(initialView);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddOption = () => {
    if (options.length < 4) {
      setOptions((prev) => [...prev, ""]);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
    } else {
      setOptions((prev) => prev.map((item, i) => (i === index ? "" : item)));
    }
  };

  const handleApplyPreset = (preset: DecisionPreset) => {
    setPrompt(preset.prompt);
    setOptions(preset.options.length >= 2 ? [...preset.options] : [preset.options[0] ?? "", ""]);
    setContext(preset.context);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isSubmitting) return;
    const cleanedOptions = options.map((o) => o.trim()).filter((o) => o.length > 0);
    onSubmit(
      {
        prompt: prompt.trim(),
        options: cleanedOptions,
        context: context.trim(),
      },
      preferredView,
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
          {isEditingExisting ? "Refine your decision inputs" : "Put your decision on the table."}
        </h1>
        <p className="mt-2.5 text-base text-slate-600 max-w-2xl leading-relaxed">
          Describe the choice you are weighing. Every analysis generates a Pros &amp; Cons list, a weighted Comparison Table, a SWOT matrix, and a clear tie-breaker recommendation.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 px-4 py-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
        >
          <span className="font-semibold">Analysis failed: </span>
          {error}
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <label htmlFor="decision-prompt" className="block text-sm font-semibold text-slate-900">
            What decision are you trying to make?
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            Be as specific as you like — yes/no choices, competing offers, purchases, or strategic trade-offs.
          </p>
          <textarea
            id="decision-prompt"
            rows={3}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isSubmitting}
            placeholder="e.g., Should I accept the lead engineer offer at a remote startup or stay at my current company for a likely promotion next year?"
            className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
          />
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                Options to compare <span className="font-normal text-slate-500">(optional)</span>
              </span>
              <p className="mt-0.5 text-xs text-slate-500">
                Leave blank to let AI infer the options from your prompt, or list 2 to 4 specific choices.
              </p>
            </div>
            {options.length < 4 && (
              <button
                type="button"
                onClick={handleAddOption}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Option</span>
              </button>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {options.map((opt, index) => (
              <div key={index} className="relative flex items-center">
                <span className="absolute left-3 text-xs font-mono text-slate-400 pointer-events-none tabular-nums">
                  {index + 1}.
                </span>
                <input
                  type="text"
                  value={opt}
                  disabled={isSubmitting}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  aria-label={`Option ${index + 1}`}
                  className="w-full pl-8 pr-9 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
                {(options.length > 2 || opt.length > 0) && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(index)}
                    disabled={isSubmitting}
                    aria-label={`Remove option ${index + 1}`}
                    className="absolute right-2 w-7 h-7 inline-flex items-center justify-center rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <label htmlFor="decision-context" className="block text-sm font-semibold text-slate-900">
            Constraints, goals, or deal-breakers <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            Share budget limits, timelines, risk tolerance, or what matters most to you.
          </p>
          <textarea
            id="decision-context"
            rows={2}
            value={context}
            disabled={isSubmitting}
            onChange={(e) => setContext(e.target.value)}
            placeholder="e.g., I prioritize predictable hours and long-term upside over immediate cash. Timeline is 3 to 5 years."
            className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-500">Open first in</span>
            <div
              role="group"
              aria-label="Preferred starting framework"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
            >
              {VIEW_CHOICES.map((choice) => {
                const active = preferredView === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setPreferredView(choice.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {isEditingExisting && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                disabled={isSubmitting}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting || prompt.trim().length < 4}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Decision...</span>
                </>
              ) : (
                <>
                  <span>Analyze Decision</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {isSubmitting && (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="text-sm font-medium text-slate-900">
            Building your Pros &amp; Cons, Comparison Table, SWOT matrix, and Tie-Breaker Verdict
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2.5 animate-pulse">
                <div className="h-3.5 w-2/3 bg-slate-200 rounded" />
                <div className="h-3 w-full bg-slate-100 rounded" />
                <div className="h-3 w-5/6 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!isEditingExisting && !isSubmitting && (
        <section className="mt-10" aria-labelledby="presets-heading">
          <div className="flex items-baseline justify-between mb-4">
            <h2 id="presets-heading" className="text-sm font-semibold text-slate-900">
              Try a sample decision
            </h2>
            <span className="text-xs text-slate-500">Click any scenario to load it into the form</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {DECISION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="text-sm font-semibold text-slate-900">{preset.label}</div>
                <div className="mt-1 text-xs text-slate-600 leading-relaxed">{preset.subtitle}</div>
                <div className="mt-2.5 text-xs text-slate-400">
                  {preset.options.join(" · ")}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
