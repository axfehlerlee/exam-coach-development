import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateBank} from '../../scripts/validate-reviewed-bank.mjs';
import {makeCatalog} from '../practice-catalog.mjs';
import {createPracticeService} from '../practice.mjs';

function synthetic(){
  const questions=[];
  for(const subjectCode of ['BIZ','CONTRACT','THEORY'])for(const setNo of [1,2,3])for(let questionNo=1;questionNo<=40;questionNo++){
    const id=[subjectCode,setNo,questionNo].join('-');
    questions.push({id,subjectCode,setNo,questionNo,prompt:'synthetic-'+id,
      choices:{'①':'A','②':'B','③':'C','④':'D'},answer:'③',acceptedAnswers:['③'],statements:[],
      difficulty:['low','medium','high'][setNo-1],concept:'sample',keywords:['test'],reference:'demo',explanation:'for tests only',
      reviewStatus:'verified',rightsStatus:'confirmed',approvalStatus:'approved'});
  }
  return {questions};
}

test('synthetic 9 x 40 groups pass structural checks and grade without revealing explanations',()=>{
  const bank=synthetic(),result=validateBank(bank);
  assert.equal(result.valid,true);assert.equal(result.imported,false);assert.equal(result.sourceVerified,false);
  const practice=createPracticeService(makeCatalog(bank.questions,'synthetic'));
  assert.equal(practice.summary().total,360);
  for(const {setNo,subject,count} of practice.summary().groups){
    assert.equal(count,40);
    const {questions}=practice.read(setNo,subject);
    assert.doesNotMatch(JSON.stringify(questions),/for tests only/);
    const answers=Object.fromEntries(questions.map(q=>[q.id,3]));
    assert.equal(practice.grade({setNo,subject,answers}).score,40);
  }
});
test('preflight blocks duplicated, incomplete, unapproved and inconsistent records without logging content',()=>{
  const bank=synthetic();
  const [a,b]=bank.questions;
  b.prompt=a.prompt;b.questionNo=a.questionNo;
  b.answer='②';b.explanation='';b.rightsStatus='pending';
  const report=validateBank(bank);
  assert.equal(report.valid,false);
  assert.doesNotMatch(JSON.stringify(report),/synthetic-/);
  for(const key of ['BAD_POSITION','BAD_ANSWER','MISSING_EVIDENCE','DUPLICATE_CONTENT_HASH','DECLARED_REVIEW_OR_RIGHTS_PENDING'])
    assert.ok(report.issues.includes(key));
});
