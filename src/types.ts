export type ImpactLevel = "high" | "medium" | "low";

export type AnalysisView = "pros-cons" | "comparison" | "swot" | "verdict";

export interface ProConItem {
  id: string;
  title: string;
  detail: string;
  impact: ImpactLevel;
  custom?: boolean;
  dismissed?: boolean;
}

export interface SwotItem {
  title: string;
  detail: string;
}

export interface SwotMatrix {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
}

export interface DecisionOption {
  id: string;
  name: string;
  summary: string;
  pros: ProConItem[];
  cons: ProConItem[];
  swot: SwotMatrix;
}

export interface CriterionEvaluation {
  optionId: string;
  score: number;
  verdict: string;
}

export interface ComparisonCriterion {
  id: string;
  name: string;
  description: string;
  weight: number;
  evaluations: CriterionEvaluation[];
}

export interface TieBreakerRule {
  condition: string;
  chooseOptionName: string;
}

export interface DecisionVerdict {
  recommendedOptionId: string;
  headline: string;
  rationale: string;
  tieBreakerRules: TieBreakerRule[];
  blindSpots: string[];
}

export interface FollowUpMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
}

export interface DecisionRecord {
  id: string;
  prompt: string;
  inputOptions: string[];
  context: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  framing: string;
  options: DecisionOption[];
  criteria: ComparisonCriterion[];
  verdict: DecisionVerdict;
  followUps: FollowUpMessage[];
}

export interface AnalyzeRequestPayload {
  prompt: string;
  options: string[];
  context: string;
}

export interface WeightedScoreResult {
  optionId: string;
  optionName: string;
  weightedScore: number;
  maxPossibleScore: number;
  normalizedTen: number;
  activeProsCount: number;
  activeConsCount: number;
}
