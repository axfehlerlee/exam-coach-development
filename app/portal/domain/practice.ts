export const practiceSubjects = [
  { code: "BIZ", name: "보험업법" },
  { code: "CONTRACT", name: "보험계약법" },
  { code: "THEORY", name: "손해사정이론" },
] as const;

export interface PracticeQuestion {
  id: string;
  concept: string;
  answer: string;
  acceptedAnswers: string[];
}

export function gradeQuestions(questions: PracticeQuestion[], answers: Record<string, string>) {
  if (!questions.length || questions.some(q => !["①", "②", "③", "④"].includes(answers[q.id]))) return null;
  const results = questions.map(q => ({
    id: q.id, concept: q.concept, selected: answers[q.id],
    correct: q.acceptedAnswers.includes(answers[q.id]), acceptedAnswers: q.acceptedAnswers,
  }));
  return { score: results.filter(q => q.correct).length, total: questions.length, results };
}

export function visibleQuestion<T extends PracticeQuestion>(question: T) {
  const visible: Partial<T> = { ...question };
  delete visible.answer;
  delete visible.acceptedAnswers;
  return visible;
}
