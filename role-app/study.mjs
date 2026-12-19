import { PracticeInputError } from './practice.mjs';

const day=86400000;
export function checkDraft(practice,input) {
  const {subject,setNo,answers,index,attemptId}=input;
  const pack=practice.read(setNo,subject);
  if(typeof attemptId!=='string'||!/^[a-zA-Z0-9_-]{1,120}$/.test(attemptId) ||
    !Number.isInteger(index)||index<0||index>=pack.questions.length ||
    !answers||typeof answers!=='object'||Array.isArray(answers)||
    Object.entries(answers).some(([id,n])=>{
      const q=pack.questions.find(q=>q.id===id);
      return !q||!Number.isInteger(n)||n<1||n>q.choices.length;
    })) throw new PracticeInputError('저장할 문항과 답안을 확인해 주세요.');
  return {subject,setNo,answers,index,attemptId,source:pack.source};
}

// Latest attempts first. Derive personalized memory from retained work so deletion and expiry propagate.
export function studyReport(rows) {
  const byQuestion=new Map(), stats={};
  for (const row of rows) {
    const {subject,setNo,result}=JSON.parse(row.value);
    const retries=JSON.parse(row.retries || '{}');
    const summary=stats[subject] ??= {correct:0,total:0};
    summary.correct+=result.score; summary.total+=result.total;
    for (const item of result.results) {
      let current=byQuestion.get(item.id);
      if(!current) {
        current={questionId:item.id,subject,setNo,concept:item.concept,attemptId:row.id,
          lastAt:row.createdAt,resolved:item.correct || retries[item.id]?.correct===true,errors:0};
        byQuestion.set(item.id,current);
      }
      if(!item.correct) current.errors++;
    }
  }
  const items=[...byQuestion.values()].filter(q=>q.errors>0);
  const pending=items.filter(q=>!q.resolved).sort((a,b)=>b.errors-a.errors||a.lastAt-b.lastAt);
  return {pending,cleared:items.length-pending.length,stats};
}

export function createStudyService({repository,practice,attempts,now=Date.now}) {
  return {
    async save(owner,input) {
      const draft=checkDraft(practice,input);
      const at=now();
      if(!await repository.saveDraft(owner,draft,at,at+7*day)) throw new PracticeInputError('이미 채점한 풀이입니다.');
    },
    async drafts(owner) {
      const entries=await repository.drafts(owner,now());
      return entries.map(row=>({...JSON.parse(row.value),updatedAt:row.updatedAt}));
    },
    async retry(owner,input) {
      const {attemptId,questionId,selected}=input;
      const saved=await attempts.get(owner,attemptId);
      const original=saved.result.results.find(q=>q.id===questionId);
      const question=practice.read(saved.setNo,saved.subject).questions.find(q=>q.id===questionId);
      if(!question||!original||original.correct||!Number.isInteger(selected)||selected<1||selected>question.choices.length)
        throw new PracticeInputError('다시 풀 오답과 보기를 확인해 주세요.');
      const correct=original.acceptedAnswers.includes(selected);
      const at=now();
      const ok=await repository.retry(owner,attemptId,{[questionId]:{correct,selected,at}},at);
      if(!ok) throw new PracticeInputError('풀이가 만료되었습니다.');
      return {correct,selected,acceptedAnswers:original.acceptedAnswers,concept:original.concept};
    },
  };
}
