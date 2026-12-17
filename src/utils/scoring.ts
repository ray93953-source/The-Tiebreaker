import type { DecisionRecord, WeightedScoreResult } from "../types";

export function computeWeightedScores(record: DecisionRecord): WeightedScoreResult[] {
  const totalWeight = record.criteria.reduce((sum, crit) => sum + crit.weight, 0);
  const maxPossibleScore = totalWeight * 10;

  const results = record.options.map((opt) => {
    let weightedScore = 0;
    for (const crit of record.criteria) {
      const ev = crit.evaluations.find((e) => e.optionId === opt.id);
      const score = ev ? ev.score : 0;
      weightedScore += score * crit.weight;
    }

    const normalizedTen = maxPossibleScore > 0 ? (weightedScore / maxPossibleScore) * 10 : 0;
    const activeProsCount = opt.pros.filter((p) => !p.dismissed).length;
    const activeConsCount = opt.cons.filter((c) => !c.dismissed).length;

    return {
      optionId: opt.id,
      optionName: opt.name,
      weightedScore,
      maxPossibleScore,
      normalizedTen,
      activeProsCount,
      activeConsCount,
    };
  });

  return results.sort((a, b) => b.weightedScore - a.weightedScore);
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatMarkdownExport(record: DecisionRecord): string {
  const scores = computeWeightedScores(record);
  const lines: string[] = [];

  lines.push(`# ${record.title}`);
  lines.push("");
  lines.push(record.framing);
  lines.push("");

  lines.push("## Weighted Standings");
  for (const s of scores) {
    lines.push(
      `- **${s.optionName}**: ${s.normalizedTen.toFixed(1)} / 10 (${s.weightedScore} / ${s.maxPossibleScore} weighted points)`,
    );
  }
  lines.push("");

  lines.push("## Pros & Cons");
  for (const opt of record.options) {
    lines.push(`### ${opt.name}`);
    lines.push(opt.summary);
    lines.push("");
    lines.push("**Pros**");
    for (const p of opt.pros.filter((item) => !item.dismissed)) {
      lines.push(`- **${p.title}** (${p.impact} impact): ${p.detail}`);
    }
    lines.push("");
    lines.push("**Cons**");
    for (const c of opt.cons.filter((item) => !item.dismissed)) {
      lines.push(`- **${c.title}** (${c.impact} impact): ${c.detail}`);
    }
    lines.push("");
  }

  lines.push("## Comparison Table");
  const headerCols = ["Criterion", "Weight", ...record.options.map((o) => o.name)];
  lines.push(`| ${headerCols.join(" | ")} |`);
  lines.push(`| ${headerCols.map(() => "---").join(" | ")} |`);
  for (const crit of record.criteria) {
    const cells = record.options.map((opt) => {
      const ev = crit.evaluations.find((e) => e.optionId === opt.id);
      return ev ? `${ev.score}/10 — ${ev.verdict}` : "—";
    });
    lines.push(`| ${crit.name} | ${crit.weight}/5 | ${cells.join(" | ")} |`);
  }
  lines.push("");

  lines.push("## SWOT Analysis");
  for (const opt of record.options) {
    lines.push(`### ${opt.name}`);
    lines.push("- **Strengths**: " + opt.swot.strengths.map((s) => `${s.title} (${s.detail})`).join("; "));
    lines.push("- **Weaknesses**: " + opt.swot.weaknesses.map((w) => `${w.title} (${w.detail})`).join("; "));
    lines.push("- **Opportunities**: " + opt.swot.opportunities.map((o) => `${o.title} (${o.detail})`).join("; "));
    lines.push("- **Threats**: " + opt.swot.threats.map((t) => `${t.title} (${t.detail})`).join("; "));
    lines.push("");
  }

  lines.push("## Tie-Breaker Verdict");
  lines.push(`**${record.verdict.headline}**`);
  lines.push("");
  lines.push(record.verdict.rationale);
  lines.push("");

  if (record.verdict.tieBreakerRules.length > 0) {
    lines.push("### Decision Rules");
    for (const rule of record.verdict.tieBreakerRules) {
      lines.push(`- ${rule.condition} -> **${rule.chooseOptionName}**`);
    }
    lines.push("");
  }

  if (record.verdict.blindSpots.length > 0) {
    lines.push("### Questions to Verify Before Deciding");
    for (const q of record.verdict.blindSpots) {
      lines.push(`- ${q}`);
    }
  }

  return lines.join("\n");
}
