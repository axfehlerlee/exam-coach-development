import test from 'node:test';
import assert from 'node:assert/strict';
import {createPracticeCoach} from '../practice-coach.mjs';
import {createCoachModel} from '../coach-model.mjs';
import {createPracticeService} from '../practice.mjs';
import {publicCatalog} from '../practice-catalog.mjs';
const practice=createPracticeService(publicCatalog);
const pack=practice.read(1,'BIZ');
const input={message:'왜 틀렸어?',questionId:pack.questions[0].id,requestId:'r',useModel:true,setNo:1,subject:'BIZ',answers:Object.fromEntries(pack.questions.map(q=>[q.id,1]))};
const scope={owner:'private-owner',session:'private-session'};
const memory={async read(){return {short:[],long:[{text:'보험업 허가 private-memo'}]}},async write(){}};
test('model receives only current evidence after opt-in, and only an approved strategy is rendered',async()=>{
  let payload;
  const config={ICO_MODEL_URL:'https://test.example/chat',ICO_MODEL_TOKEN:'test-only',ICO_MODEL_ID:'mock'};
  assert.equal(createCoachModel({}),null);
  assert.equal(createCoachModel({...config,ICO_MODEL_URL:'http://test.example'}),null);
  const model=createCoachModel(config,async(url,params)=>{
    payload=params.body;
    return Response.json({choices:[{message:{content:'{"strategy":"contrast","focus":0,"answer":"untrusted"}'}}]});
  });
  const coach=createPracticeCoach({practice,memory,model});
  const base=await coach.reply(scope,{...input,useModel:false});
  assert.equal(payload,undefined);
  const result=await coach.reply(scope,input);
  assert.doesNotMatch(payload,/private-|test-only/);
  assert.equal(result.mode,'model');
  assert.ok(result.text.startsWith(base.text));
  assert.doesNotMatch(result.text,/untrusted/);
  assert.match(result.text,/코칭 제안/);
});
test('gateway failures and arbitrary strategies never replace the authored answer',async()=>{
  for(const guide of [async()=>{throw new Error('sensitive')},async()=>({strategy:'untrusted',focus:0})]){
    const coach=createPracticeCoach({practice,memory,model:{guide}});
    const reply=await coach.reply(scope,input);
    assert.equal(reply.text,practice.coach(input).text);
    assert.doesNotMatch(JSON.stringify(reply),/sensitive|untrusted/);
  }
});
