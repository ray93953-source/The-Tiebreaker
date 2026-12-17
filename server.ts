import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

let primaryRateLimitedUntil = 0;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const DECISION_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "Concise 3 to 8 word title summarizing the decision.",
    },
    framing: {
      type: "string",
      description: "1 to 2 clear sentences framing the core trade-off and stakes of the decision.",
    },
    options: {
      type: "array",
      description: "2 to 4 concrete, mutually exclusive options being compared.",
      items: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "Short stable slug identifier like opt-1, opt-2, opt-3.",
          },
          name: {
            type: "string",
            description: "Clear, concise label for this option (2 to 6 words).",
          },
          summary: {
            type: "string",
            description: "One-sentence explanation of what choosing this option entails.",
          },
          pros: {
            type: "array",
            description: "4 to 5 concrete, specific advantages for this option.",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                title: { type: "string", description: "Short, sharp headline (3 to 7 words)." },
                detail: { type: "string", description: "1 to 2 sentences explaining why this matters." },
                impact: { type: "string", enum: ["high", "medium", "low"] },
              },
              required: ["id", "title", "detail", "impact"],
            },
          },
          cons: {
            type: "array",
            description: "4 to 5 concrete, specific drawbacks or risks for this option.",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                title: { type: "string", description: "Short, sharp headline (3 to 7 words)." },
                detail: { type: "string", description: "1 to 2 sentences explaining the real cost or risk." },
                impact: { type: "string", enum: ["high", "medium", "low"] },
              },
              required: ["id", "title", "detail", "impact"],
            },
          },
          swot: {
            type: "object",
            properties: {
              strengths: {
                type: "array",
                description: "3 to 4 internal advantages inherent to this option.",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    detail: { type: "string" },
                  },
                  required: ["title", "detail"],
                },
              },
              weaknesses: {
                type: "array",
                description: "3 to 4 internal limitations or friction points inherent to this option.",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    detail: { type: "string" },
                  },
                  required: ["title", "detail"],
                },
              },
              opportunities: {
                type: "array",
                description: "3 to 4 external tailwinds, future doors opened, or upside scenarios.",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    detail: { type: "string" },
                  },
                  required: ["title", "detail"],
                },
              },
              threats: {
                type: "array",
                description: "3 to 4 external risks, market shifts, or downside scenarios.",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    detail: { type: "string" },
                  },
                  required: ["title", "detail"],
                },
              },
            },
            required: ["strengths", "weaknesses", "opportunities", "threats"],
          },
        },
        required: ["id", "name", "summary", "pros", "cons", "swot"],
      },
    },
    criteria: {
      type: "array",
      description: "5 to 6 decision criteria for the comparison table, covering distinct dimensions.",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string", description: "Short criterion label (2 to 4 words)." },
          description: { type: "string", description: "What this criterion measures." },
          weight: {
            type: "integer",
            description: "Default importance weight from 1 (low) to 5 (critical) based on user context.",
          },
          evaluations: {
            type: "array",
            description: "One evaluation entry for every option id in options.",
            items: {
              type: "object",
              properties: {
                optionId: { type: "string" },
                score: {
                  type: "integer",
                  description: "Score from 1 (poor) to 10 (excellent) for this option on this criterion.",
                },
                verdict: {
                  type: "string",
                  description: "Concise 6 to 14 word comparative summary for this table cell.",
                },
              },
              required: ["optionId", "score", "verdict"],
            },
          },
        },
        required: ["id", "name", "description", "weight", "evaluations"],
      },
    },
    verdict: {
      type: "object",
      properties: {
        recommendedOptionId: {
          type: "string",
          description: "The option id that edges ahead given the user's stated context and balanced trade-offs.",
        },
        headline: {
          type: "string",
          description: "Decisive 1-sentence tie-breaker recommendation headline.",
        },
        rationale: {
          type: "string",
          description: "2 to 3 sentences synthesizing the decisive trade-offs without hedging vaguely.",
        },
        tieBreakerRules: {
          type: "array",
          description: "2 to 4 crisp conditional rules (e.g. If X matters most -> choose Option Y).",
          items: {
            type: "object",
            properties: {
              condition: { type: "string" },
              chooseOptionName: { type: "string" },
            },
            required: ["condition", "chooseOptionName"],
          },
        },
        blindSpots: {
          type: "array",
          description: "3 to 4 concrete questions or hidden assumptions the user should verify before committing.",
          items: { type: "string" },
        },
      },
      required: ["recommendedOptionId", "headline", "rationale", "tieBreakerRules", "blindSpots"],
    },
  },
  required: ["title", "framing", "options", "criteria", "verdict"],
};

interface ApiErrorShape {
  status?: number;
  statusCode?: number;
  code?: number | string;
  message?: string;
  data$?: {
    error?: {
      message?: string;
      code?: number | string;
    };
  };
}

function getErrorStatus(err: unknown): number {
  const e = err as ApiErrorShape | undefined;
  if (typeof e?.statusCode === "number") return e.statusCode;
  if (typeof e?.status === "number") return e.status;
  if (typeof e?.code === "number") return e.code;
  return 500;
}

function isRateLimitError(err: unknown): boolean {
  const e = err as ApiErrorShape | undefined;
  const status = getErrorStatus(err);
  const msg = `${e?.message ?? ""} ${e?.data$?.error?.message ?? ""} ${String(e?.data$?.error?.code ?? "")}`.toLowerCase();
  return (
    status === 429 ||
    msg.includes("resource_exhausted") ||
    msg.includes("too_many_requests") ||
    msg.includes("rate limit")
  );
}

function parseErrorInfo(err: unknown): { status: number; message: string } {
  const e = err as ApiErrorShape | undefined;
  const rawMessage =
    e?.data$?.error?.message ||
    e?.message ||
    "An unexpected error occurred while contacting Gemini.";
  const statusCode = getErrorStatus(err);

  if (
    statusCode === 403 ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message: "Gemini API key was rejected or is missing. Please verify your API key in Settings > Secrets.",
    };
  }
  if (isRateLimitError(err)) {
    return {
      status: 429,
      message:
        "Gemini API free-tier quota or rate limit was reached. Please wait a moment and try again, or attach a billing-enabled API key in Settings > Secrets.",
    };
  }
  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: rawMessage,
  };
}

interface NonStreamingInteractionParams {
  input: string;
  system_instruction?: string;
  store?: boolean;
  generation_config?: {
    thinking_level?: "minimal" | "low" | "medium" | "high";
  };
  response_format?: {
    type: "text";
    mime_type: "application/json";
    schema?: Record<string, unknown>;
  };
}

async function createInteractionWithFallback(params: NonStreamingInteractionParams) {
  const callModel = async (model: string, disableRetries: boolean) => {
    const requestOptions = disableRetries
      ? ({ retries: { strategy: "none" } } as Parameters<typeof ai.interactions.create>[1])
      : undefined;
    return ai.interactions.create(
      {
        ...params,
        model,
        stream: false,
      },
      requestOptions,
    );
  };

  if (Date.now() >= primaryRateLimitedUntil) {
    try {
      return await callModel(PRIMARY_MODEL, true);
    } catch (err) {
      if (isRateLimitError(err)) {
        primaryRateLimitedUntil = Date.now() + 10 * 60 * 1000;
        console.warn(
          `[Gemini] ${PRIMARY_MODEL} rate-limited; falling back to ${FALLBACK_MODEL}.`,
        );
      } else {
        const status = getErrorStatus(err);
        if (status < 500) {
          throw err;
        }
        console.warn(
          `[Gemini] ${PRIMARY_MODEL} returned ${status}; falling back to ${FALLBACK_MODEL}.`,
        );
      }
    }
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await callModel(FALLBACK_MODEL, true);
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      if (status < 500 || attempt === 2) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? Math.round(value) : Number.parseInt(String(value), 10);
  if (Number.isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
        });
        return;
      }

      const rawPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const rawContext = typeof req.body?.context === "string" ? req.body.context.trim() : "";
      const rawOptions: string[] = Array.isArray(req.body?.options)
        ? req.body.options
            .filter((item: unknown): item is string => typeof item === "string")
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 0)
            .slice(0, 4)
        : [];

      if (rawPrompt.length < 4) {
        res.status(400).json({ error: "Please describe the decision you want to evaluate." });
        return;
      }

      const optionsBlock =
        rawOptions.length >= 2
          ? `The user explicitly wants to compare these exact options:\n${rawOptions
              .map((opt, idx) => `${idx + 1}. ${opt}`)
              .join("\n")}`
          : rawOptions.length === 1
            ? `The user mentioned one option ("${rawOptions[0]}"). Compare it against its clearest realistic alternative(s) (2 to 3 options total, such as taking this option vs. maintaining the status quo or an alternative path).`
            : "Derive 2 to 3 clear, mutually exclusive options directly from the user's decision prompt (for a yes/no question, frame the positive action vs. the status quo or alternative).";

      const contextBlock = rawContext
        ? `User's priorities, constraints, and context:\n${rawContext}`
        : "No additional constraints were provided; infer the most practical evaluation criteria for this type of decision.";

      const userMessage = `Decision to analyze:\n${rawPrompt}\n\n${optionsBlock}\n\n${contextBlock}`;

      const systemInstruction = `You are a sharp, candid executive decision strategist for an application called The Tie Breaker.
Your job is to dissect a user's real-world decision with rigor, specificity, and zero fluff.
Rules:
- Produce concrete, domain-grounded pros, cons, comparison criteria, and SWOT analyses tailored directly to the user's situation. Avoid generic filler like "has pros and cons" or "requires careful planning".
- Every option must have a unique stable id ("opt-1", "opt-2", etc.), and every criterion's evaluations array MUST include exactly one entry matching every option's id.
- Scores in the comparison table (1-10) must genuinely differentiate the options where real differences exist (avoid giving every option 7 or 8 across the board).
- SWOT items must respect classic SWOT boundaries: Strengths & Weaknesses are internal attributes of the option; Opportunities & Threats are external factors, future upside, or outside risks.
- Keep prose crisp, scannable, and direct. No markdown symbols inside JSON string values.`;

      const interaction = await createInteractionWithFallback({
        input: userMessage,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: "medium",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: DECISION_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
        return;
      }

      const parsed = JSON.parse(rawText);

      // Normalize IDs and numeric bounds defensively
      const options = Array.isArray(parsed.options)
        ? parsed.options.map((opt: Record<string, unknown>, idx: number) => {
            const optId = typeof opt.id === "string" && opt.id.trim() ? opt.id.trim() : `opt-${idx + 1}`;
            const mapProCon = (items: unknown, prefix: string) =>
              Array.isArray(items)
                ? items.map((item: Record<string, unknown>, itemIdx: number) => ({
                    id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `${optId}-${prefix}-${itemIdx + 1}`,
                    title: String(item.title ?? ""),
                    detail: String(item.detail ?? ""),
                    impact: item.impact === "high" || item.impact === "medium" || item.impact === "low" ? item.impact : "medium",
                  }))
                : [];
            const swotRaw = (opt.swot as Record<string, unknown>) || {};
            const mapSwot = (items: unknown) =>
              Array.isArray(items)
                ? items.map((item: Record<string, unknown>) => ({
                    title: String(item.title ?? ""),
                    detail: String(item.detail ?? ""),
                  }))
                : [];

            return {
              id: optId,
              name: String(opt.name ?? `Option ${idx + 1}`),
              summary: String(opt.summary ?? ""),
              pros: mapProCon(opt.pros, "pro"),
              cons: mapProCon(opt.cons, "con"),
              swot: {
                strengths: mapSwot(swotRaw.strengths),
                weaknesses: mapSwot(swotRaw.weaknesses),
                opportunities: mapSwot(swotRaw.opportunities),
                threats: mapSwot(swotRaw.threats),
              },
            };
          })
        : [];

      const validOptionIds = new Set(options.map((o: { id: string }) => o.id));

      const criteria = Array.isArray(parsed.criteria)
        ? parsed.criteria.map((crit: Record<string, unknown>, idx: number) => {
            const rawEvals = Array.isArray(crit.evaluations) ? crit.evaluations : [];
            const evaluations = options.map((opt: { id: string }, optIdx: number) => {
              const matched = rawEvals.find(
                (ev: Record<string, unknown>) => ev.optionId === opt.id,
              ) || rawEvals[optIdx];
              return {
                optionId: opt.id,
                score: clampInt(matched?.score, 1, 10, 5),
                verdict: String(matched?.verdict ?? "Balanced trade-off on this dimension."),
              };
            });

            return {
              id: typeof crit.id === "string" && crit.id.trim() ? crit.id.trim() : `crit-${idx + 1}`,
              name: String(crit.name ?? `Criterion ${idx + 1}`),
              description: String(crit.description ?? ""),
              weight: clampInt(crit.weight, 1, 5, 3),
              evaluations,
            };
          })
        : [];

      const rawVerdict = (parsed.verdict as Record<string, unknown>) || {};
      const recommendedOptionId =
        typeof rawVerdict.recommendedOptionId === "string" && validOptionIds.has(rawVerdict.recommendedOptionId)
          ? rawVerdict.recommendedOptionId
          : options[0]?.id ?? "opt-1";

      const verdict = {
        recommendedOptionId,
        headline: String(rawVerdict.headline ?? ""),
        rationale: String(rawVerdict.rationale ?? ""),
        tieBreakerRules: Array.isArray(rawVerdict.tieBreakerRules)
          ? rawVerdict.tieBreakerRules.map((r: Record<string, unknown>) => ({
              condition: String(r.condition ?? ""),
              chooseOptionName: String(r.chooseOptionName ?? ""),
            }))
          : [],
        blindSpots: Array.isArray(rawVerdict.blindSpots)
          ? rawVerdict.blindSpots.map((b: unknown) => String(b))
          : [],
      };

      res.json({
        title: String(parsed.title ?? rawPrompt.slice(0, 60)),
        framing: String(parsed.framing ?? ""),
        options,
        criteria,
        verdict,
      });
    } catch (err) {
      const { status, message } = parseErrorInfo(err);
      console.warn(`[/api/analyze] ${status}: ${message}`);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/followup", async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
        });
        return;
      }

      const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
      const decisionContext = req.body?.decisionContext;
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

      if (question.length < 2 || !decisionContext) {
        res.status(400).json({ error: "Please provide a follow-up question and decision context." });
        return;
      }

      const historyText = history
        .map((m: { role?: string; text?: string }) => `${m.role === "user" ? "User" : "Advisor"}: ${m.text ?? ""}`)
        .join("\n");

      const prompt = `Decision Summary:
Title: ${decisionContext.title}
Original Prompt: ${decisionContext.prompt}
User Constraints: ${decisionContext.context || "None specified"}
Options & Current Weighted Scores:
${Array.isArray(decisionContext.weightedSummary)
  ? decisionContext.weightedSummary
      .map((w: { optionName: string; normalizedTen: number }) => `- ${w.optionName}: ${w.normalizedTen.toFixed(1)}/10`)
      .join("\n")
  : ""}
Current Criteria & User Weights (1-5):
${Array.isArray(decisionContext.criteria)
  ? decisionContext.criteria
      .map((c: { name: string; weight: number }) => `- ${c.name} (weight ${c.weight}/5)`)
      .join("\n")
  : ""}

${historyText ? `Previous Follow-Up Discussion:\n${historyText}\n\n` : ""}User's New Question / Stress-Test:
${question}`;

      const interaction = await createInteractionWithFallback({
        input: prompt,
        system_instruction: `You are a candid, pragmatic decision advisor in The Tie Breaker.
Answer the user's follow-up question directly in plain, crisp prose (2 to 4 short paragraphs or concise plain-text points, under 220 words).
Reference their specific options and criteria weights when helpful. Challenge weak assumptions constructively and help them reach clarity. Do not use markdown code blocks or unnecessary filler.`,
        store: false,
        generation_config: {
          thinking_level: "low",
        },
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const { status, message } = parseErrorInfo(err);
      console.warn(`[/api/followup] ${status}: ${message}`);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Tie Breaker server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
