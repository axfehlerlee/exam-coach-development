const DEFAULT_ENDPOINT = "https://api.typesafe.ai/v1/systemone";
const DEFAULT_MODEL = "jev-latest";
const DEFAULT_TIMEOUT_MS = 1500;

const nextActions = new Set([
  "collect_more_evidence",
  "retry",
  "concept_review",
  "spaced_review",
  "advance",
  "human_review",
]);

function boundedInteger(value, minimum, maximum) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.min(maximum, Math.max(minimum, Math.round(number)));
}

export function buildJevDecisionState(learningEvidence) {
  return {
    hasComparison: Boolean(learningEvidence?.hasComparison),
    eligibleQuestions: Math.max(0, Number(learningEvidence?.eligibleQuestions ?? 0)),
    baselineAccuracy: boundedInteger(learningEvidence?.baselineAccuracy, 0, 100),
    latestAccuracy: boundedInteger(learningEvidence?.latestAccuracy, 0, 100),
    accuracyDelta: boundedInteger(learningEvidence?.accuracyDelta, -100, 100),
    recoveredQuestions: Math.max(0, Number(learningEvidence?.recoveredQuestions ?? 0)),
    relapsedQuestions: Math.max(0, Number(learningEvidence?.relapsedQuestions ?? 0)),
    delayedRetention: {
      hasComparison: Boolean(learningEvidence?.delayedRetention?.hasComparison),
      eligibleQuestions: Math.max(0, Number(learningEvidence?.delayedRetention?.eligibleQuestions ?? 0)),
      accuracyDelta: boundedInteger(learningEvidence?.delayedRetention?.accuracyDelta, -100, 100),
      minIntervalDays: boundedInteger(learningEvidence?.delayedRetention?.minIntervalDays, 0, 3650),
      maxIntervalDays: boundedInteger(learningEvidence?.delayedRetention?.maxIntervalDays, 0, 3650),
    },
  };
}

export function localNextActionDecision(state) {
  if (!state.hasComparison) {
    return { nextAction: "collect_more_evidence", reviewPriority: 0, needsHumanReview: false };
  }
  if (state.relapsedQuestions > 0 || Number(state.accuracyDelta ?? 0) < 0) {
    return { nextAction: "concept_review", reviewPriority: 4, needsHumanReview: false };
  }
  if (state.delayedRetention.hasComparison && Number(state.delayedRetention.accuracyDelta ?? 0) < 0) {
    return { nextAction: "spaced_review", reviewPriority: 3, needsHumanReview: false };
  }
  if (state.recoveredQuestions > 0 || Number(state.accuracyDelta ?? 0) > 0) {
    return { nextAction: "spaced_review", reviewPriority: 2, needsHumanReview: false };
  }
  return { nextAction: "retry", reviewPriority: 2, needsHumanReview: false };
}

function requestBody(state, model) {
  return {
    model,
    state,
    questions: {
      next_action: {
        type: "choice",
        instructions: "Choose the safest next learning action from aggregate repeated-question evidence only.",
        criteria: {
          collect_more_evidence: "There is not enough repeated-question evidence to compare learning change.",
          retry: "Repeat comparable questions soon because results are flat or uncertain.",
          concept_review: "Review the underlying concept because performance declined or questions relapsed.",
          spaced_review: "Schedule a later retrieval check after recovery or improvement.",
          advance: "Advance only when improvement and delayed retention are both sufficiently supported.",
          human_review: "The evidence is contradictory or unsafe to automate.",
        },
      },
      review_priority: {
        type: "score",
        instructions: "Rate how urgently the learner should review, using aggregate evidence only.",
        criteria: ["No priority", "Low", "Moderate", "High", "Immediate"],
      },
      needs_human_review: {
        type: "noul",
        instructions: "Does this evidence require human review because it is contradictory or too uncertain for an automated next action?",
      },
    },
  };
}

function parseJevDecision(payload) {
  const nextActionAnswer = payload?.answers?.next_action;
  const priorityAnswer = payload?.answers?.review_priority;
  const humanReviewAnswer = payload?.answers?.needs_human_review;
  if (nextActionAnswer?.type !== "choice" || !nextActions.has(nextActionAnswer.choice)) return null;
  if (priorityAnswer?.type !== "score" || !Number.isFinite(priorityAnswer.score)) return null;
  if (humanReviewAnswer?.type !== "noul" || !Number.isFinite(humanReviewAnswer.noul)) return null;
  if (!Number.isFinite(nextActionAnswer.confidence) || nextActionAnswer.confidence < 0 || nextActionAnswer.confidence > 1) return null;
  if (!Number.isFinite(priorityAnswer.confidence) || priorityAnswer.confidence < 0 || priorityAnswer.confidence > 1) return null;
  if (humanReviewAnswer.noul < 0 || humanReviewAnswer.noul > 1) return null;
  return {
    nextAction: nextActionAnswer.choice,
    nextActionConfidence: Number(nextActionAnswer.confidence),
    nextActionProbabilities: nextActionAnswer.probabilities,
    reviewPriority: Math.min(4, Math.max(0, Number(priorityAnswer.score))),
    reviewPriorityConfidence: Number(priorityAnswer.confidence),
    needsHumanReview: Number(humanReviewAnswer.noul) >= 0.5,
    needsHumanReviewProbability: Number(humanReviewAnswer.noul),
  };
}

function failureReason(error) {
  if (error instanceof DOMException && error.name === "AbortError") return "timeout";
  if (!(error instanceof Error)) return "request_failed";
  if (/^http_\d{3}$/.test(error.message)) return error.message;
  if (error.message === "invalid_response") return error.message;
  return "request_failed";
}

export async function runJevDecisionShadow(learningEvidence, config = {}) {
  const enabled = config.enabled === true;
  const state = buildJevDecisionState(learningEvidence);
  const localDecision = localNextActionDecision(state);
  if (!enabled) return { enabled: false, mode: "disabled", applied: false, localDecision };
  if (!state.hasComparison) {
    return {
      enabled: true,
      mode: "shadow",
      applied: false,
      status: "fallback",
      reason: "insufficient_evidence",
      localDecision,
      jevDecision: null,
    };
  }
  if (!config.apiKey) {
    return {
      enabled: true,
      mode: "shadow",
      applied: false,
      status: "fallback",
      reason: "missing_credentials",
      localDecision,
      jevDecision: null,
    };
  }

  const fetchImpl = config.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetchImpl(config.endpoint ?? DEFAULT_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody(state, config.model ?? DEFAULT_MODEL)),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`http_${response.status}`);
    const payload = await response.json();
    const jevDecision = parseJevDecision(payload);
    if (!jevDecision) throw new Error("invalid_response");
    return {
      enabled: true,
      mode: "shadow",
      applied: false,
      status: "compared",
      model: payload.model ?? config.model ?? DEFAULT_MODEL,
      localDecision,
      jevDecision,
      agreement: localDecision.nextAction === jevDecision.nextAction,
      usage: payload.usage ?? null,
    };
  } catch (error) {
    return {
      enabled: true,
      mode: "shadow",
      applied: false,
      status: "fallback",
      reason: failureReason(error),
      localDecision,
      jevDecision: null,
    };
  } finally {
    clearTimeout(timeout);
  }
}
