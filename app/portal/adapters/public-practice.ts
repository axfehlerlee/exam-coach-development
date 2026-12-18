import bank from "../../data/public-practice-questions.json" with { type: "json" };
import { createPracticeService, type PracticeCatalog } from "../application/practice.ts";

export const publicPractice = bank.questions;
export function practiceSet(setNo: number, subject: string) {
  return publicPractice.filter(q => q.setNo === setNo && q.subjectCode === subject);
}
const catalog: PracticeCatalog<(typeof publicPractice)[number]> = {
  count: () => publicPractice.length,
  findSet: practiceSet,
};
export const practice = createPracticeService(catalog);
