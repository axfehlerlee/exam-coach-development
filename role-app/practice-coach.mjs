import { PracticeInputError } from "./practice.mjs";

const receiptPrefix = "coach_";

// Each reply keeps the reviewed answer key independent from private study notes.
// Related notes are read in the same authenticated scope as the conversation.
export function createPracticeCoach({ practice, memory }) {
  return {
    async reply(scope, input) {
      if (typeof input.requestId !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(input.requestId)) {
        throw new PracticeInputError("다시 보낼 수 있는 대화 식별자가 필요해요.");
      }
      const { supported, text, source, searchTerms } = practice.coach(input);
      if (!supported) return { supported, text, source, relatedMemories: [] };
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
      return { supported, text, source, relatedMemories };
    },
  };
}
