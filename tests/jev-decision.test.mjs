import assert from "node:assert/strict";
import test from "node:test";

import {
  buildJevDecisionState,
  localNextActionDecision,
  runJevDecisionShadow,
} from "../study-worker/jev-decision.js";

const evidence = {
  hasComparison: true,
  eligibleQuestions: 4,
  baselineAccuracy: 25,
  latestAccuracy: 75,
  accuracyDelta: 50,
  recoveredQuestions: 2,
  relapsedQuestions: 0,
  delayedRetention: {
    hasComparison: true,
    eligibleQuestions: 2,
    accuracyDelta: 50,
    minIntervalDays: 7,
    maxIntervalDays: 10,
  },
};

test("Jev shadow mode is disabled by default and never applies a decision", async () => {
  const result = await runJevDecisionShadow(evidence);
  assert.equal(result.enabled, false);
  assert.equal(result.mode, "disabled");
  assert.equal(result.applied, false);
  assert.equal(result.localDecision.nextAction, "spaced_review");
});

test("Jev state contains aggregate learning features only", () => {
  const state = buildJevDecisionState({ ...evidence, learnerId: "private", answerText: "private" });
  assert.equal(state.accuracyDelta, 50);
  assert.equal("learnerId" in state, false);
  assert.equal("answerText" in state, false);
  assert.equal(localNextActionDecision(state).nextAction, "spaced_review");
  assert.equal(buildJevDecisionState({ delayedRetention: {} }).accuracyDelta, null);
});

test("missing API credentials fall back without an external request", async () => {
  let called = false;
  const result = await runJevDecisionShadow(evidence, {
    enabled: true,
    fetchImpl: async () => {
      called = true;
      throw new Error("must not run");
    },
  });
  assert.equal(called, false);
  assert.equal(result.status, "fallback");
  assert.equal(result.reason, "missing_credentials");
  assert.equal(result.applied, false);
});

test("non-comparable evidence never spends an external request", async () => {
  let called = false;
  const result = await runJevDecisionShadow({ hasComparison: false }, {
    enabled: true,
    apiKey: "test-only",
    fetchImpl: async () => {
      called = true;
      throw new Error("must not run");
    },
  });
  assert.equal(called, false);
  assert.equal(result.reason, "insufficient_evidence");
  assert.equal(result.localDecision.nextAction, "collect_more_evidence");
});

test("valid Jev output is compared with the local decision but not applied", async () => {
  let request;
  const result = await runJevDecisionShadow(evidence, {
    enabled: true,
    apiKey: "test-only",
    fetchImpl: async (_url, init) => {
      request = JSON.parse(init.body);
      return Response.json({
        model: "jev-2026-09-15",
        answers: {
          next_action: {
            type: "choice",
            choice: "spaced_review",
            confidence: 0.91,
            probabilities: { spaced_review: 0.91, retry: 0.09 },
          },
          review_priority: {
            type: "score",
            score: 2.2,
            confidence: 0.82,
            legend: { 0: "No priority", 1: "Low", 2: "Moderate", 3: "High", 4: "Immediate" },
            probabilities: { 0: 0.01, 1: 0.07, 2: 0.75, 3: 0.15, 4: 0.02 },
          },
          needs_human_review: { type: "noul", noul: 0.12 },
        },
        usage: { input_tokens: 100, output_tokens: 3 },
      });
    },
  });

  assert.equal(request.model, "jev-latest");
  assert.deepEqual(request.state, buildJevDecisionState(evidence));
  assert.equal(result.status, "compared");
  assert.equal(result.agreement, true);
  assert.equal(result.applied, false);
});

test("malformed Jev output uses the local fallback", async () => {
  const result = await runJevDecisionShadow(evidence, {
    enabled: true,
    apiKey: "test-only",
    fetchImpl: async () => Response.json({ answers: {} }),
  });
  assert.equal(result.status, "fallback");
  assert.equal(result.reason, "invalid_response");
  assert.equal(result.jevDecision, null);
});

test("external request failures expose only a bounded fallback reason", async () => {
  const result = await runJevDecisionShadow(evidence, {
    enabled: true,
    apiKey: "test-only",
    fetchImpl: async () => {
      throw new Error("socket failed with private infrastructure details");
    },
  });
  assert.equal(result.status, "fallback");
  assert.equal(result.reason, "request_failed");
  assert.equal(result.applied, false);
});
