export const referenceVersion = "kdigo-2024-table2-v1";
export const referenceSource = {
  id: "kdigo-2024-table2", title: "KDIGO 2024 · Table 2 · S137",
  url: "https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=22",
  checkedAt: "2026-09-19",
  scope: "G4·G5의 수치와 GFR 단위만 대조합니다. 전체 문항 채점이나 환자 진단이 아닙니다.",
};
export const referenceCriteria = [
  { id: "g4", label: "G4 수치 관계", statement: "G4의 GFR 범위는 15~29이다.", action: "G4에 연결한 범위를 기준표와 대조하고 해당 문장을 다시 작성한다." },
  { id: "g5", label: "G5 수치 관계", statement: "G5의 GFR은 15 미만이다.", action: "G5의 경계값과 미만·이상 표현을 함께 확인한다." },
  { id: "unit", label: "GFR 단위", statement: "표의 GFR 단위는 mL/min/1.73m²이다.", action: "수치에 단위와 체표면적 기준을 함께 표시한다." },
] as const;
export const writingExamples = [
  { id: "complete", label: "답안 A", answer: "4단계(G4)의 GFR은 15~29이다.\n5단계(G5)의 GFR은 15 미만이다.\nGFR 단위는 mL/min/1.73m²이다." },
  { id: "missing", label: "답안 B", answer: "4단계(G4)의 GFR은 15~29이다.\nGFR 단위는 mL/min/1.73m²이다." },
  { id: "reversed", label: "답안 C", answer: "4단계(G4)의 GFR은 90 이상이다.\n5단계(G5)의 GFR은 15 이상이다.\nGFR 단위는 mL/min/1.73m²이다." },
] as const;
