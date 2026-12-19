import { PracticeInputError } from "./practice.mjs";

const receiptPrefix = "coach_";

// Each reply keeps the reviewed answer key independent from private study notes.
// Related notes are read in the same authenticated scope as the conversation.
export function createPracticeCoach({ practice, memory, model=null }) {
  return {
    async reply(scope, input) {
      if (typeof input.requestId !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(input.requestId)) {
        throw new PracticeInputError("다시 보낼 수 있는 대화 식별자가 필요해요.");
      }
      let {supported,text,source,searchTerms}=practice.coach(input);
      let mode="rules";
      if(model && input.message && input.useModel===true) {
        const q=practice.read(input.setNo,input.subject).questions.find(q=>q.id===input.questionId);
        const r=practice.grade(input).results.find(item=>item.id===q.id);
        try {
          const plan=await model.guide({prompt:q.prompt,choices:q.choices,keywords:q.keywords,
            selected:r.selected,accepted:r.acceptedAnswers,question:input.message.trim()});
          const strategies={
            contrast:"선택한 보기와 정답 보기를 읽고 의미를 바꾸는 표현 하나를 찾아보세요.",
            condition:"발문에서 요구한 조건에 밑줄을 긋고 각 보기가 그 조건을 만족하는지 확인하세요.",
            units:"계산 전에 각 수치의 단위와 기준을 적고 대입 순서를 확인하세요.",
            recall:"보기를 가린 채 핵심어의 의미를 먼저 말해 보고 문항에 다시 적용해 보세요.",
          };
          if(Object.hasOwn(strategies,plan.strategy) && Number.isInteger(plan.focus) &&
            plan.focus>=0 && plan.focus<q.keywords.length) {
            if(!supported) ({supported,text,source,searchTerms}=practice.coach({...input,message:undefined,intent:"compare"}));
            text+="\n코칭 제안 · "+q.keywords[plan.focus]+"\n"+strategies[plan.strategy];
            mode="model";
          }
        } catch { mode="fallback"; }
      }
      if (!supported) return { supported, text, source, mode, relatedMemories: [] };
      const terms = searchTerms.map(term => term.toLowerCase());
      const notes = await memory.read(scope);
      const relatedMemories = [];
      const seenText = new Set();
      for (const kind of ["long", "short"]) {
        for (const note of notes[kind]) {
          if ((kind === "short" && note.id.startsWith(receiptPrefix)) || seenText.has(note.text)) continue;
          if (terms.some(term => note.text.toLowerCase().includes(term))) {
            relatedMemories.push({ kind, text: note.text });
            seenText.add(note.text);
          }
          if (relatedMemories.length === 3) break;
        }
        if (relatedMemories.length === 3) break;
      }
      const note = input.message ? "내 질문 · " + input.message.trim() + "\n이코 · " + text : text;
      await memory.write({ ...scope, kind: "short", id: receiptPrefix + input.requestId, text: note });
      return { supported, text, source, mode, relatedMemories };
    },
  };
}
