import {validateBank} from '../domain/coach.mjs';
// Fictional rules only. Never use as an insurance-law answer bank.
const questions = validateBank([{
  id:'SYN-001',kind:'synthetic',subject:'합성 개념 훈련',round:1,
  prompt:'가상 학습 규칙에서 A를 사용할 수 있는 조건은 무엇인가?',
  choices:['등록만 필요하다','등록과 확인이 모두 필요하다','확인만 필요하다','어느 조건도 필요하지 않다'],correct:1,
  evidence:{id:'SYN-RULE-001',text:'이 가상 규칙에서 A를 사용하려면 등록과 확인이 모두 필요하다.'},
  distractors:[{reason:'condition',keyword:'확인 요건',action:'등록과 확인 두 요건을 함께 적고 다시 풀어 보세요.'},null,{reason:'condition',keyword:'등록 요건',action:'누락된 등록 요건을 확인하고 다시 풀어 보세요.'},{reason:'scope',keyword:'조건의 적용 범위',action:'조건을 적용하는 경우와 적용하지 않는 경우를 비교하세요.'}]
}]);
export function syntheticBank() {
  return Object.freeze({list:()=>structuredClone(questions),get:id=>structuredClone(questions.find(q=>q.id===id))});
}
export function syntheticReadModel(bank) {
  return Object.freeze({summary(actor) {
    if (actor.role==='instructor') return {kind:'synthetic_fixture_only',cohortId:actor.cohortId, groupReview:[{keyword:'요건 누락',count:2}], individualGuidance:[{syntheticCase:'CASE-A',nextAction:'요건 비교 후 재풀이'}], liveLearnerData:false};
    return {kind:'synthetic_fixture_only',questionCount:bank.list().length,expectedOriginalCount:360,originalImported:false,liveLearnerData:false};
  }});
}
// Tokens supplied by trusted composition root. No client-selected role or tenant.
export function developmentAuth(entries) {
  const tokens = new Map(entries.map(([token,actor])=>[token,Object.freeze({...actor})]));
  return Object.freeze({authenticate:authorization=> typeof authorization==='string' && authorization.startsWith('Bearer ') ? tokens.get(authorization.slice(7))??null:null});
}
