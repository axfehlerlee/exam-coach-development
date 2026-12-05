import { requireRole, RuleError, publicQuestion, diagnose, respondToIntent } from '../domain/coach.mjs';
import { requirePorts } from './ports.mjs';
export function createWorkspace(ports, policy) {
  const {bank,memory,readModel,clock,ids} = requirePorts(ports);
  if (!Number.isSafeInteger(policy.shortMs) || policy.shortMs <= 0 || !Number.isSafeInteger(policy.longMs) || policy.longMs <= policy.shortMs) throw new TypeError('Invalid retention policy');
  function question(id) {
    const q=bank.get(id); if (!q) throw new RuleError(404,'QUESTION_NOT_FOUND'); return q;
  }
  return Object.freeze({
    view(actor, role) {
      requireRole(actor,role);
      if (role === 'learner') return {role, questions:bank.list().map(publicQuestion), memory:memory.list(actor,clock.now())};
      return {role, summary:readModel.summary(actor), memory:[]};
    },
    submit(actor,input) {
      requireRole(actor,'learner');
      const q=question(input?.questionId); const result=diagnose(q,input?.selected); const now=clock.now();
      memory.saveAttempt(actor,{id:ids.next(), questionId:q.id, result, createdAt:now, shortUntil:now+policy.shortMs, longUntil:now+policy.longMs});
      return result;
    },
    chat(actor,input) {
      requireRole(actor,'learner'); question(input?.questionId);
      const now=clock.now();
      const reply=respondToIntent(input?.intent,memory.latestAttempt(actor,input.questionId,now));
      if(reply.status==='abstain')return reply;
      const m=memory.list(actor,now);
      return {...reply,memoryContext:{short:m.short.filter(x=>x.questionId===input.questionId).slice(0,3),long:m.long.filter(x=>x.questionId===input.questionId).slice(0,3)}};
    },
    clear(actor) { requireRole(actor,'learner'); memory.clear(actor); return {cleared:true}; }
  });
}
