import { PracticeInputError } from "./practice.mjs";

const lifetime = 90 * 24 * 60 * 60 * 1000;
const limit = 100;

function identifier(id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(id)) throw new PracticeInputError("풀이 식별자가 올바르지 않습니다.");
  return id;
}

// The application uses a repository port and a server clock; the request cannot choose its owner or timestamps.
export function createAttemptService({ repository, practice, now = () => Date.now() }) {
  return {
    async submit(owner, input) {
      const id = identifier(input.attemptId);
      const result = practice.grade(input);
      const time = now();
      const answers = Object.fromEntries(Object.entries(input.answers).sort(([a],[b]) => a.localeCompare(b)));
      const value = JSON.stringify({ setNo: input.setNo, subject: input.subject, answers, result });
      const saved = await repository.insert({ owner, id, value, createdAt: time, expiresAt: time + lifetime }, limit);
      if (!saved || saved.value !== value) throw new PracticeInputError("이미 저장한 풀이입니다. 새로운 세트를 열어 주세요.");
      return { ...result, attemptId: id, saved: true };
    },
    async get(owner, id) {
      const saved = await repository.find(owner, identifier(id), now());
      if (!saved) throw new PracticeInputError("먼저 채점한 문항을 선택해 주세요.");
      return {...JSON.parse(saved.value),retries:JSON.parse(saved.retries || '{}')};
    },
    async history(owner, summarize) {
      const rows = await repository.list(owner, now());
      const attempts = rows.map(row => {
        const { setNo, subject, result } = JSON.parse(row.value);
        return { id: row.id, setNo, subject, score: result.score, total: result.total,
          createdAt: new Date(row.createdAt).toISOString() };
      });
      return summarize ? {attempts,review:summarize(rows)} : attempts;
    },
    async remove(owner, id) { await repository.remove(owner, identifier(id)); },
  };
}
