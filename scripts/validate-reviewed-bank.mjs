// Local preflight only. Never output item text or copy private materials into the repository.
import { createHash } from 'node:crypto';
import { readFileSync,statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inspectMockInventory } from '../src/domain/inventory.mjs';
const subjects={BIZ:'insurance-business',CONTRACT:'insurance-contract',THEORY:'loss-adjustment-theory'};
const labels=['①','②','③','④'];
const clean=s=>typeof s==='string'?s.normalize('NFC').trim().replace(/\s+/gu,' '):'';
const hasText=s=>clean(s).length>0;
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function validateBank(bank){
  if(!Array.isArray(bank?.questions)) return {valid:false,issues:['NO_QUESTIONS'],imported:false};
  const issues=new Set(),positions=new Set();
  const items=bank.questions.map(raw=>{
    const q=raw || {};
    const choices=labels.map(label=>clean(q.choices?.[label]));
    const slot=[q.setNo,q.subjectCode,q.questionNo].join('/');
    if(positions.has(slot)||!Number.isInteger(q.questionNo)||q.questionNo<1||q.questionNo>40)issues.add('BAD_POSITION');
    positions.add(slot);
    if(![q.prompt,q.concept,q.explanation,q.reference].every(hasText)||
      !Array.isArray(q.keywords)||!q.keywords.length||!q.keywords.every(hasText))issues.add('MISSING_EVIDENCE');
    if(!choices.every(hasText)||new Set(choices).size!==4||Object.keys(q.choices||{}).length!==4)issues.add('BAD_CHOICES');
    if(!Array.isArray(q.acceptedAnswers)||!q.acceptedAnswers.includes(q.answer)||
      !q.acceptedAnswers.every(a=>labels.includes(a))||new Set(q.acceptedAnswers).size!==q.acceptedAnswers.length)
      issues.add('BAD_ANSWER');
    if(!Array.isArray(q.statements)||!q.statements.every(hasText))issues.add('BAD_STATEMENTS');
    const contentSha256=hash([clean(q.prompt),choices.sort(),q.context??null,q.statements,q.dataTable??null]);
    return {id:q.id,round:q.setNo,subject:subjects[q.subjectCode],difficulty:q.difficulty,
      reviewStatus:q.reviewStatus,rightsStatus:q.rightsStatus,approvalStatus:q.approvalStatus,contentSha256};
  });
  const inventory=inspectMockInventory(items);
  for(const issue of inventory.issues)issues.add(issue);
  return {...inventory,valid:issues.size===0,issues:[...issues]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const file=process.argv[2];
    if(!file||statSync(file).size>16*1024*1024)throw new Error();
    const result=validateBank(JSON.parse(readFileSync(file,'utf8')));
    console.log(JSON.stringify(result,null,2));process.exitCode=result.valid?0:1;
  }catch{console.error('Cannot read input. Use a local UTF-8 JSON file up to 16 MiB.');process.exitCode=1}
}
