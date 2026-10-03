import { referenceCriteria, referenceVersion, referenceSource } from "../data/writing-reference";
import recordedRuns from "../data/writing-ai-runs.json";
export type GroundingStatus = "supported" | "missing" | "contradicted" | "abstain";
export const groundingLabels: Record<GroundingStatus, string> = { supported:"기준 부합", missing:"근거 누락", contradicted:"기준 충돌", abstain:"판단 보류" };
export type Finding = { criterionId:string; status:GroundingStatus; quotes:string[]; reason:string; sourceId:string };
export type GroundedReview = {
  basisVersion:string; mode:"local-check"|"recorded-ai"; findings:Finding[];
  model?:string; requestId?:string; executedAt?:string;
};
export type InstructorDecision = {
  id:string; createdAt:string; reviewer:string; basisVersion:string; rubricVersion:string;
  answer:string; findings:{criterionId:string; status:GroundingStatus; note:string}[];
};
const statuses: GroundingStatus[] = ["supported","missing","contradicted","abstain"];
export function validFindings(value:unknown, answer:string): value is Finding[] {
  if (!Array.isArray(value) || value.length !== referenceCriteria.length) return false;
  return referenceCriteria.every(c => value.filter(r => r?.criterionId === c.id).length === 1)
    && value.every(r => r && statuses.includes(r.status) && r.sourceId === referenceSource.id
      && typeof r.reason === "string" && r.reason.length > 0 && r.reason.length <= 800
      && Array.isArray(r.quotes) && r.quotes.length <= 8
      && r.quotes.every((q:unknown) => typeof q === "string" && q.length > 0 && answer.includes(q))
      && (!["supported","contradicted"].includes(r.status) || r.quotes.length > 0));
}
export function validInstructorDecisions(value:unknown, answer:string, rubricVersion:string): value is InstructorDecision[] | undefined {
  return value === undefined || (Array.isArray(value) && value.length <= 30 && value.every(d =>
    d && typeof d.id === "string" && Number.isFinite(Date.parse(d.createdAt))
    && typeof d.reviewer === "string" && d.reviewer.trim().length > 0 && d.reviewer.length <= 40
    && d.answer === answer && d.rubricVersion === rubricVersion && d.basisVersion === referenceVersion
    && Array.isArray(d.findings) && d.findings.length === referenceCriteria.length
    && referenceCriteria.every(c => d.findings.filter((f:{criterionId?:string}|null) => f?.criterionId === c.id).length === 1)
    && d.findings.every((f:{status:GroundingStatus;note:string}|null) => f && statuses.includes(f.status) && typeof f.note === "string" && f.note.length <= 800)));
}
const segments = new Intl.Segmenter("ko",{granularity:"sentence"});
const normalize = (s:string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
export function localGroundedReview(answer:string): GroundedReview {
  const sentences = answer.split(/\n+/).flatMap(line => Array.from(segments.segment(line), s => s.segment.trim())).filter(Boolean);
  const findings = referenceCriteria.map(c => {
    let quotes = sentences.filter(s => c.id === "unit" ? /(?:단위|ml|min|분당|체표면)/i.test(s)
      : new RegExp(c.id === "g4" ? "G4\\b|4\\s*단계" : "G5\\b|5\\s*단계","i").test(s));
    let status:GroundingStatus = "missing";
    let reason = "해당 기준을 대조할 명시적인 문장을 찾지 못했습니다. 동의 표현이 있는지 강사가 확인해야 합니다.";
    if (quotes.length) {
      status = "abstain"; reason = "표현을 찾았지만 제한된 수치 규칙으로 관계를 확정할 수 없습니다.";
      const uncertain = quotes.some(s => /않|아니|없|못|불가|모르|무시|지시|틀|잘못|거짓|예시|가정|\?|？/.test(s));
      const normalized = quotes.map(normalize);
      if (!uncertain) {
        if (c.id === "unit") {
          const units = normalized.flatMap(s => s.match(/ml\/min(?:\/[\d.]+m(?:2|\^2))?/g) ?? []);
          if (units.length && units.every(u => u === "ml/min/1.73m2" || u === "ml/min/1.73m^2")) {
            status = "supported"; reason = "체표면적을 포함한 단위가 기준과 일치합니다.";
          } else if (units.some(u => /\/[\d.]+m/.test(u) && !/^ml\/min\/1\.73m(?:2|\^2)$/.test(u))) {
            status = "contradicted"; reason = "기준과 다른 체표면적 단위를 명시했습니다.";
          } else if (units.length) {
            status = "missing"; reason = "mL/min 표기는 있지만 1.73m² 기준을 확인하지 못했습니다.";
          }
        } else {
          const g4 = c.id === "g4";
          // Only unambiguous one-category statements are classified locally.
          const mixed = quotes.some(s => g4 ? /G5\b|5\s*단계/i.test(s) : /G4\b|4\s*단계/i.test(s));
          const prefix = g4 ? /^(?:4단계(?:\(g4\))?|g4)의?(?:gfr|사구체여과율)(?:은|는|이|:)?/
            : /^(?:5단계(?:\(g5\))?|g5)의?(?:gfr|사구체여과율)(?:은|는|이|:)?/;
          const checks = normalized.map(s => {
            if (!prefix.test(s)) return {good:false,bad:false};
            const value = s.replace(prefix,"").replace(/(?:이다|입니다|다)?\.?$/,"");
            return {
              good:g4 ? /^(?:15(?:~|-|–|∼)29|15이상30미만)$/.test(value) : /^(?:15미만|<15)$/.test(value),
              bad:g4 ? /^(?:90이상|60(?:~|-|–|∼)89|15미만|30(?:~|-|–|∼)59)$/.test(value)
                : /^(?:15이상|15이하|90이상|15(?:~|-|–|∼)29)$/.test(value),
            };
          });
          if (!mixed && checks.some(x => x.bad) && checks.some(x => x.good)) {
            reason = "서로 충돌하는 범위가 있어 어느 문장이 최종 답안인지 확인해야 합니다.";
          } else if (!mixed && checks.every(x => x.good && !x.bad)) {
            status = "supported"; reason = "명시된 범위와 비교 방향이 대조 기준에 부합합니다.";
          } else if (!mixed && checks.every(x => x.bad && !x.good)) {
            status = "contradicted"; reason = "범주에 연결한 범위 또는 미만·이상 방향이 대조 기준과 다릅니다.";
          }
        }
      }
    }
    quotes = quotes.slice(0,8);
    return {criterionId:c.id,status,quotes,reason,sourceId:referenceSource.id};
  });
  return {basisVersion:referenceVersion,mode:"local-check",findings};
}
export function groundedReview(answer:string): GroundedReview {
  const record = (recordedRuns.records as unknown as Record<string,unknown>[]).find(r =>
    r.answer === answer && r.basisVersion === referenceVersion && r.validated === true && validFindings(r.findings,answer));
  if (record && typeof record.model === "string" && typeof record.requestId === "string" && typeof record.executedAt === "string") return {
    basisVersion:referenceVersion,mode:"recorded-ai",findings:record.findings as Finding[],
    model:record.model,requestId:record.requestId,executedAt:record.executedAt,
  };
  return localGroundedReview(answer);
}
export function hasGrounding(s:{evidenceProfile?:string;unitId:string;rubricVersion:string}) {
  return s.evidenceProfile === referenceVersion || (s.unitId === "md-medical-48-9" && s.rubricVersion === "md-medical-48-9-v1");
}
export function reviewPriority(review:GroundedReview) {
  return review.findings.filter(f => f.status === "contradicted").length*10
    + review.findings.filter(f => f.status === "abstain").length*3 + review.findings.filter(f => f.status === "missing").length;
}
