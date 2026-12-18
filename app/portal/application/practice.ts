import { gradeQuestions, visibleQuestion, type PracticeQuestion } from "../domain/practice.ts";

export interface PracticeCatalog<T extends PracticeQuestion> {
  count(): number;
  findSet(setNo: number, subject: string): T[];
}

export function createPracticeService<T extends PracticeQuestion>(catalog: PracticeCatalog<T>) {
  return {
    openSet(setNo: number, subject: string) {
      const questions = catalog.findSet(setNo, subject);
      if (!questions.length) return null;
      return {
        setNo, subject, count: questions.length, source: "독립 제작 연습문항 · 공식 기출 아님",
        questions: questions.map(visibleQuestion), totalAvailable: catalog.count(),
      };
    },
    grade(setNo: number, subject: string, answers: Record<string, string>) {
      return gradeQuestions(catalog.findSet(setNo, subject), answers);
    },
  };
}
