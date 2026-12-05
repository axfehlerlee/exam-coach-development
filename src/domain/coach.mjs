export const ROLES = Object.freeze(['learner', 'instructor', 'operator']);
export class RuleError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
export function requireRole(actor, role) {
  if (!actor) throw new RuleError(401, 'AUTH_REQUIRED');
  if (actor.role !== role) throw new RuleError(403, 'FORBIDDEN');
}
export function validateBank(bank) {
  if (!Array.isArray(bank) || !bank.length) throw new RuleError(400, 'EMPTY_BANK');
  const ids = new Set();
  for (const q of bank) {
    const valid = q && typeof q.id === 'string' && !ids.has(q.id) &&
      typeof q.prompt === 'string' && typeof q.subject === 'string' && Number.isInteger(q.round) &&
      Array.isArray(q.choices) && q.choices.length === 4 && q.choices.every(c => typeof c === 'string' && c.length) &&
      Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 4 && q.kind === 'synthetic' &&
      q.evidence && typeof q.evidence.id === 'string' && typeof q.evidence.text === 'string' && q.evidence.text.length &&
      Array.isArray(q.distractors) && q.distractors.length === 4 && q.distractors.every((d,i) => i === q.correct ? d === null :
        d && ['concept','condition','scope'].includes(d.reason) && typeof d.keyword === 'string' && d.keyword.length && typeof d.action === 'string' && d.action.length);
    if (!valid) throw new RuleError(400, 'INVALID_SYNTHETIC_QUESTION');
    ids.add(q.id);
  }
  return bank;
}
export function publicQuestion(q) {
  return { id:q.id, subject:q.subject, round:q.round, prompt:q.prompt, choices:[...q.choices], kind:q.kind };
}
export function diagnose(q, selected) {
  if (!Number.isInteger(selected) || selected < 0 || selected > 3) throw new RuleError(400, 'INVALID_CHOICE');
  const correct = selected === q.correct;
  const d = q.distractors[selected];
  return {
    correct, selected, correctChoice:q.correct, status:'synthetic_rule_based',
    reasonCandidate:correct ? null : d.reason, keyword:correct ? null : d.keyword,
    nextAction:correct ? '다른 문제에서 같은 개념을 다시 확인하세요.' : d.action,
    knowledgeEvidence:{...q.evidence, kind:'synthetic'},
    learnerEvidence:{questionId:q.id, selected},
    limitation:'선택지에 설계된 함정에 따른 원인 후보이며 학습자의 실제 사고 원인을 확정하지 않습니다.'
  };
}
export const CHAT_INTENTS = Object.freeze(['why', 'review', 'evidence']);
export function respondToIntent(intent, result) {
  if (!CHAT_INTENTS.includes(intent)) throw new RuleError(400, 'INVALID_INTENT');
  if (!result) return {status:'abstain', answer:'먼저 이 문제를 풀어 주세요. 제출 전에는 정답과 근거를 공개하지 않습니다.'};
  const answer = intent === 'why' ? (result.correct ? '정답입니다.' : `오답 원인 후보: ${result.reasonCandidate} / ${result.keyword}`) : intent === 'review' ? result.nextAction : result.knowledgeEvidence.text;
  return {status:'synthetic_rule_based', answer, knowledgeEvidence:result.knowledgeEvidence, learnerEvidence:result.learnerEvidence, limitation:result.limitation};
}
