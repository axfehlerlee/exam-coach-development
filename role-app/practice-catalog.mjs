import { gradePractice, practiceSet, publicPractice } from "../app/lib/public-practice.ts";
import bank from "../app/data/public-practice-questions.json" with { type: "json" };

const labels = ["①", "②", "③", "④"];
const source = bank.metadata.title + " · " + bank.metadata.version;

export const publicCatalog = {
  source,
  groups() {
    const groups = new Map();
    for (const { setNo, subjectCode } of publicPractice) {
      const key = setNo + "/" + subjectCode;
      if (!groups.has(key)) groups.set(key, { setNo, subject: subjectCode, count: 0 });
      groups.get(key).count++;
    }
    return [...groups.values()].sort((a, b) => a.setNo - b.setNo || a.subject.localeCompare(b.subject));
  },
  questions(setNo, subject) {
    return practiceSet(setNo, subject).map(q => ({
      id: q.id,
      prompt: q.prompt,
      choices: labels.map(label => q.choices[label]),
      context: [...(q.context ? [[q.context.label, q.context.text].filter(Boolean).join(" · ")] : []), ...q.statements],
      dataTable: q.dataTable,
      keywords: q.keywords,
    }));
  },
  grade(setNo, subject, answers) {
    const selected = Object.fromEntries(Object.entries(answers).map(([id, value]) => [id, labels[value - 1]]));
    const graded = gradePractice(setNo, subject, selected);
    if (!graded) return null;
    return { ...graded, results: graded.results.map(result => ({
      ...result,
      selected: labels.indexOf(result.selected) + 1,
      acceptedAnswers: result.acceptedAnswers.map(answer => labels.indexOf(answer) + 1),
    })) };
  },
};
