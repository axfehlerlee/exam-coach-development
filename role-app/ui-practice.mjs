export const practiceClient = String.raw`
function courseProgress(groups, attempts, code) {
  const sets = new Set(groups.filter(g=>g.subject===code && g.count>0).map(g=>g.setNo));
  const completed = new Set(attempts.filter(a=>a.subject===code && sets.has(a.setNo)).map(a=>a.setNo));
  return {completed:completed.size, total:sets.size};
}
function setupPractice() {
  const cards = document.querySelectorAll('[data-subject]');
  let history=null, historyVersion=0;
  function updateCards() {
    for (const card of cards) {
      const code=card.dataset.subject;
      const {completed,total}=courseProgress(groups,history || [],code);
      card.disabled=activeSubject.disabled || !total;
      card.setAttribute('aria-pressed',String(total>0 && code===activeSubject.value));
      const bar=byId('bar-'+code);
      bar.hidden=!total || history===null;
      byId('summary-'+code).textContent=bar.hidden ? '—' : completed+' / '+total+'세트 완료';
      if(!bar.hidden) { bar.max=total; bar.value=completed; }
    }
  }
  for(const card of cards) card.addEventListener('click',()=>{
    if(activeSubject.value!==card.dataset.subject) {
      activeSubject.value=card.dataset.subject;
      selectSets();
    }
    activeSet.focus({preventScroll:true});
    if(window.matchMedia('(max-width: 680px)').matches) byId('workspace').scrollIntoView({block:'start'});
  });
  let groups=[];
  let attempt=null;
  let loadingSet=false;
  let catalogLoading=false;
  const activeSet=byId('set');
  const activeSubject=byId('subject');
  const intentNames={basis:'정답 근거 보기',compare:'내 선택과 비교',recall:'회상 질문 받기'};

  const coach=byId('coach');
  const toggle=byId('coach-toggle');
  const draftsPath='/api/practice/drafts';
  let saveTail=Promise.resolve(), draftsVersion=0;
  function coachContext(){
    const q=attempt?.questions[attempt.index];
    const field=byId('coach-question');
    if(field.dataset.question!==q?.id){field.value='';field.dataset.question=q?.id||'';}
    byId('coach-context').textContent=q ? subjects[attempt.subject]+' · '+attempt.setNo+'세트 · '+(attempt.index+1)+'번' : '오늘은 어떤 과목을 풀까요?';
    byId('coach-guide').textContent=!q ? '과목과 세트를 선택하고 문제 열기를 눌러 주세요. 오답노트에서 한 문제씩 복습할 수도 있어요.' :
      !attempt.grade ? '발문에서 묻는 조건을 먼저 확인하세요. 채점 후에는 정답과 내 선택을 비교하고 질문할 수 있어요.' :
      '자체 제작 정답표를 기준으로 답해요. 문답은 현재 세션의 단기 기억에 24시간 남습니다.';
    byId('coach-body').hidden=!attempt?.grade;
    byId('coach-mode').hidden=!attempt?.grade;
  }
  function setCoach(show) {
    coach.hidden=!show; toggle.setAttribute('aria-expanded',String(show)); coachContext();
    if(show) coach.scrollTop=0;
    if(show) byId('coach-close').focus({preventScroll:true}); else toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click',()=>setCoach(coach.hidden));
  byId('coach-close').addEventListener('click',()=>setCoach(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!coach.hidden)setCoach(false)});
  function startDraft(state) {
    const {attemptId,subject,setNo,index}=state;
    const payload={attemptId,subject,setNo,index,answers:{...state.answers}};
    const seq=state.seq=(state.seq||0)+1;
    status('draft-status','저장 중…');
    saveTail=saveTail.then(async()=>{
      if(state.seq!==seq || state.grade) return;
      try {
        await api(draftsPath,'POST',payload);
        if(attempt===state && !state.grade && seq===state.seq) status('draft-status','이 계정에 7일간 자동 저장됩니다.');
        await loadDrafts();
      } catch(err){
        if(attempt===state && !state.grade && seq===state.seq) status('draft-status','임시 저장 실패 · '+err.message,true);
      }
    });
  }
  async function loadDrafts(){
    const version=++draftsVersion;
    try {
      const {drafts}=await api(draftsPath);
      if(version!==draftsVersion) return;
      const box=byId('draft-list'); box.replaceChildren();
      for(const d of drafts) {
        if(d.attemptId===attempt?.attemptId) continue;
        const row=el('div',null,'draft-row');
        row.append(el('span',subjects[d.subject]+' · '+d.setNo+'세트 · '+Object.keys(d.answers).length+'개 응답'),
          action('이어서 풀기',()=>resume(d),'secondary'),
          action('삭제',async()=>{
            if(!window.confirm('저장한 미완료 풀이를 삭제할까요?'))return;
            try {await api(draftsPath,'DELETE',{attemptId:d.attemptId}); await loadDrafts()}
            catch(err){status('draft-error',err.message,true)}
          },'text-button'));
        box.append(row);
      }
      box.hidden=!box.childElementCount; status('draft-error','');
    } catch(err){if(version===draftsVersion) status('draft-error','이어 풀기 · '+err.message,true)}
  }
  async function resume(d) {
    if(loadingSet||attempt?.grading)return;
    if(attempt&&!attempt.grade&&Object.keys(attempt.answers).length&&!window.confirm('저장한 다른 풀이로 이동할까요?'))return;
    loadingSet=true;lockPicker(true);
    try {
      await saveTail;
      const current=(await api(draftsPath)).drafts.find(x=>x.attemptId===d.attemptId);
      const data=await api('/api/practice/get?'+new URLSearchParams({subject:d.subject,set:d.setNo}));
      if(!current||current.source!==data.source) throw new Error('기록이 만료되었거나 문제 구성이 변경되었습니다.');
      activeSubject.value=d.subject;selectSets();activeSet.value=String(d.setNo);
      attempt={...data,...current,grade:null,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
      byId('practice-area').hidden=false;status('grade-message','');status('draft-status','저장한 답을 복원했습니다.');
      draw(true);void loadDrafts();
    }catch(err){status('draft-error',err.message,true)}
    finally{loadingSet=false;lockPicker(false)}
  }
  void loadDrafts();

  function showReview(review) {
    const list=byId('review-list'); list.replaceChildren();
    const more=byId('more-errors');more.hidden=true;
    const stats=byId('study-stats');stats.replaceChildren();
    if(!review){status('review-count','확인 필요');status('review-hint','풀이 기록을 새로고침해 주세요.');return}
    for(const [code,name] of Object.entries(subjects)) {
      const item=review.stats[code];
      if(item) stats.append(el('span',name+' '+Math.round(100*item.correct/item.total)+'% · '+item.correct+'/'+item.total));
    }
    const rows=review.pending;
    status('review-count','대기 '+rows.length+' · 해결 '+review.cleared);
    status('review-hint',!history.length?'채점 후 틀린 문항이 여기에 자동으로 모입니다.':
      !rows.length?'남은 오답이 없습니다.':'먼저 복습할 개념 · '+rows[0].concept+' (오답 '+rows[0].errors+'회)');
    let offset=0;
    function next(){
      for(const item of rows.slice(offset,offset+5)){
        const li=el('li',null,'review-row');
        const detail=el('div');
        detail.append(el('strong',item.concept),el('p',subjects[item.subject]+' · '+item.setNo+'세트 · 오답 '+item.errors+'회'));
        li.append(detail,action('다시 풀기',()=>startRetry(item),'secondary'));
        list.append(li);
      }
      offset+=5; more.hidden=offset>=rows.length;
    }
    more.onclick=next;next();
  }
  async function startRetry(item) {
    if(loadingSet||attempt?.grading)return;
    if(attempt&&!attempt.grade&&Object.keys(attempt.answers).length&&!window.confirm('오답 복습으로 이동할까요?'))return;
    loadingSet=true;lockPicker(true);
    try {
      const data=await api('/api/practice/get?'+new URLSearchParams({subject:item.subject,set:item.setNo}));
      const index=data.questions.findIndex(q=>q.id===item.questionId);
      if(index<0)throw new Error('문항이 변경되었습니다.');
      activeSubject.value=data.subject;selectSets();activeSet.value=String(data.setNo);
      attempt={...data,index,attemptId:item.attemptId,retry:true,answers:{},grade:null,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
      byId('practice-area').hidden=false;status('grade-message','');status('draft-status','');
      if(!coach.hidden)setCoach(false);
      draw(true);void loadDrafts();
    }catch(err){status('review-hint',err.message,true)}
    finally{loadingSet=false;lockPicker(false)}
  }
  async function gradeRetry() {
    const state=attempt;const id=state.questions[state.index].id;
    if(state.grading||state.grade||!state.answers[id])return;
    state.grading=true;lockPicker(true);draw();
    try{
      const result=await api('/api/practice/retry','POST',{attemptId:state.attemptId,questionId:id,selected:state.answers[id]});
      state.grade={results:[{...result,id}]};
      status('grade-message',result.correct?'복습을 마쳤습니다. 원래 점수는 그대로입니다.':'정답과 내 선택을 비교한 뒤 다시 풀어 보세요.');
      void refreshHistory();
    }catch(err){status('grade-message',err.message,true)}
    finally{state.grading=false;lockPicker(false);draw();byId('grade-message').focus()}
  }

  async function refreshHistory() {
    const list=byId('attempt-history');
    const version=++historyVersion;
    try {
      const result=await api('/api/practice/history');
      if(version!==historyVersion) return;
      history=result.attempts; updateCards(); showReview(result.review);
      list.replaceChildren();
      if(!result.attempts.length) list.append(el('li','채점을 마치면 여기서 다시 볼 수 있어요.','empty'));
      for(const item of result.attempts) {
        const li=el('li'); li.append(el('p',subjects[item.subject]+' · '+item.setNo+'세트 · '+item.score+' / '+item.total+' 정답'));
        const meta=el('div',null,'meta');
        meta.append(el('time',dateFormatter.format(new Date(item.createdAt))),action('다시 보기',async()=>{
          if(loadingSet || attempt?.grading) return;
          if(attempt && !attempt.grade && Object.keys(attempt.answers).length && !window.confirm('현재 진행 중인 문제를 닫을까요?')) return;
          try {
            loadingSet=true;lockPicker(true);
            const data=await api('/api/practice/history?id='+encodeURIComponent(item.id));
            if(groups.some(g=>g.subject===data.subject && g.setNo===data.setNo)) {
              activeSubject.value=data.subject; selectSets(); activeSet.value=String(data.setNo);
            }
            attempt={...data,index:0,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
            byId('practice-area').hidden=false; status('grade-message','저장된 채점 결과입니다.');
            status('draft-status',''); void loadDrafts(); draw(true); byId('workspace').scrollIntoView({block:'start'});
          } catch(err) { status('history-status',err.message,true); }
          finally {loadingSet=false;lockPicker(false)}
        },'text-button'),action('삭제',async()=>{
          if(loadingSet||attempt?.grading||!window.confirm('풀이와 해당 오답 기록을 삭제할까요? 저장한 기억은 유지됩니다.')) return;
          try {
            await api('/api/practice/history','DELETE',{attemptId:item.id});
            if(attempt?.attemptId===item.id) {
              attempt=null;byId('practice-area').hidden=true;coachContext();byId('conversation').replaceChildren();
            }
            await refreshHistory();
          }
          catch(err) { status('history-status',err.message,true); }
        },'text-button')); li.append(meta); list.append(li);
      }
      status('history-status','');
    } catch(err) {
      if(version!==historyVersion) return;
      history=null; updateCards(); showReview(null); list.replaceChildren(); status('history-status',err.message,true);
    }
  }
  byId('refresh-history').addEventListener('click',refreshHistory);
  void refreshHistory();

  function selectSets() {
    const filtered=groups.filter((g)=>g.subject===activeSubject.value).sort((a,b)=>a.setNo-b.setNo);
    activeSet.replaceChildren();
    for(const group of filtered) { const option=el('option',group.setNo+'세트 · '+group.count+'문항'); option.value=String(group.setNo); activeSet.append(option); }
    activeSet.disabled=!filtered.length; byId('open-set').disabled=!filtered.length; updateCards();
  }
  async function catalog() {
    if(catalogLoading) return;
    catalogLoading=true; status('catalog-note','등록된 세트를 확인하고 있습니다.');
    try {
      const summary=await api('/api/catalog/summary'); groups=summary.groups.filter((group)=>group.count>0);
      byId('coach-mode').textContent=summary.modelConfigured?'정답표 기반 · 선택 시 질문과 현재 문항, 선택 답안을 전용 모델로 전송합니다.':'정답표 기반 · AI 모델 미연결';
      byId('model-opt').hidden=!summary.modelConfigured;
      const available=new Set(groups.map((group)=>group.subject));
      for(const option of activeSubject.options) option.disabled=!available.has(option.value);
      if(!available.has(activeSubject.value)) activeSubject.value=groups[0]?.subject || '';
      activeSubject.disabled=!groups.length; selectSets();
      status('catalog-note',groups.length ? '' : '현재 등록된 세트가 없습니다.');
    } catch(err) {
      status('catalog-note',err.message+' ',true); byId('catalog-note').append(action('세트 다시 확인',catalog,'text-button'));
    } finally { catalogLoading=false; }
  }
  function lockPicker(lock) { activeSubject.disabled=lock || !groups.length; activeSet.disabled=lock || !activeSet.options.length; byId('open-set').disabled=lock || !activeSet.options.length; updateCards(); }
  async function openSet(event) {
    event.preventDefault(); if(loadingSet || attempt?.grading) return;
    if(attempt && !attempt.grade && Object.keys(attempt.answers).length && !window.confirm('현재 문제를 닫고 새 세트를 열까요? 저장된 답은 이어서 풀 수 있어요.')) return;
    loadingSet=true; lockPicker(true); status('catalog-note','문항을 불러오고 있습니다.');
    try {
      const query=new URLSearchParams({set:activeSet.value,subject:activeSubject.value});
      const data=await api('/api/practice/get?'+query);
      if(!data.questions?.length) throw new Error('이 세트에 등록된 문항이 없습니다.');
      attempt={...data,attemptId:crypto.randomUUID(),index:0,answers:{},grade:null,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
      byId('practice-area').hidden=false; status('catalog-note',''); status('grade-message','');
      status('draft-status',''); void loadDrafts(); draw(true);
    } catch(err) { status('catalog-note',err.message,true); }
    finally { loadingSet=false; lockPicker(false); }
  }
  function complete(state) { return state.questions.every((item)=>Number.isInteger(state.answers[item.id])); }
  function updateProgress() {
    const answered=Object.keys(attempt.answers).length; const total=attempt.retry?1:attempt.questions.length;
    byId('progress').textContent=answered+' / '+total+' 응답';
    const bar=byId('practice-progress'); bar.max=total; bar.value=answered;
    const grade=byId('grade-set'); if(grade) grade.disabled=attempt.grading || (attempt.retry ? !answered : !complete(attempt));
  }
  function buildDataTable(data) {
    const wrap=el('div',null,'table-wrap'); const table=el('table',null,'catalog');
    if(data.label) table.append(el('caption',data.label));
    const head=el('thead'); const headings=el('tr');
    for(const h of data.columns || data.headers || []) { const th=el('th',h); th.scope='col'; headings.append(th); } head.append(headings); table.append(head);
    const body=el('tbody'); for(const values of data.rows || []) { const row=el('tr'); for(const value of values) row.append(el('td',value)); body.append(row); }
    table.append(body); wrap.append(table); return wrap;
  }
  function draw(focus=false) {
    const state=attempt; const q=state.questions[state.index]; const total=state.questions.length;
    const title=byId('attempt-title'); title.textContent=(subjects[state.subject] || state.subject)+' · '+state.setNo+'세트';
    const field=el('fieldset',null,'question-field'); const legend=el('legend',(state.index+1)+'번. '+q.prompt); legend.tabIndex=-1; field.append(legend);
    for(const line of q.context || []) if(line) field.append(el('p',line,'context'));
    if(q.dataTable) field.append(buildDataTable(q.dataTable));
    q.choices.forEach((choice,index)=>{
      const label=el('label',null,'choice'); const radio=el('input'); radio.type='radio'; radio.name='choice'; radio.value=String(index+1);
      radio.checked=state.answers[q.id]===index+1; radio.disabled=Boolean(state.grade) || state.grading;
      radio.addEventListener('change',()=>{ state.answers[q.id]=index+1; updateProgress(); if(!state.retry) startDraft(state); });
      label.append(radio,el('span',(index+1)+'. '+choice)); field.append(label);
    });
    const holder=byId('question'); holder.replaceChildren(field);
    if(state.grade) {
      const result=state.grade.results.find((row)=>row.id===q.id);
      if(result) holder.append(el('p',(result.correct?'정답입니다. ':'다시 볼 문항입니다. ')+'내 선택 '+result.selected+'번 · 출제 답안 '+result.acceptedAnswers.map((n)=>n+'번').join(', ')+(result.concept?' · '+result.concept:''),'result-note'));
    }
    if(state.grade) {
      const item=state.grade.results.find(row=>row.id===q.id);
      if(item&&!item.correct) {
        const advice=el('div',null,'diagnosis');
        advice.append(el('strong','다시 볼 표현 · '+q.keywords.slice(0,3).join(' · ')),
          el('p','내 선택 · '+q.choices[item.selected-1]),
          el('p','출제 답안 · '+item.acceptedAnswers.map(n=>q.choices[n-1]).join(' 또는 ')),
          el('p','혼동 가능성 · '+(q.dataTable?'계산에 사용한 수치와 단위를 대조해 보세요.':/않|옳지|틀린/.test(q.prompt)?'문제에서 틀린 설명을 요구했는지 확인해 보세요.':'두 보기에서 조건이나 대상이 달라진 부분을 찾아보세요.')));
        holder.append(advice);
      }
    }
    const move=byId('move-question'); move.replaceChildren();
    const previous=action('이전 문항',()=>{ state.index--; if(!state.grade)startDraft(state); draw(true); }); previous.disabled=state.index===0 || state.grading;
    const next=action('다음 문항',()=>{ state.index++; if(!state.grade)startDraft(state); draw(true); }); next.disabled=state.index===total-1 || state.grading;
    if(!state.retry) move.append(previous,next);
    else if(state.grade) move.append(action('한 번 더 풀기',()=>{
      state.answers={};state.grade=null;state.chats.clear();state.chatIds.clear();status('grade-message','');draw(true)
    }),action('오답노트 보기',()=>byId('review').scrollIntoView({block:'start'}),'primary'));
    if(!state.grade) { const grade=action(state.retry?'한 문제 채점':'전체 채점',state.retry?gradeRetry:gradeSet,'primary'); grade.id='grade-set'; move.append(grade); }
    if(state.grade) move.append(action('이코와 복습',()=>setCoach(true),'secondary'));
    coachContext();updateProgress();drawChat();
    if(focus) {
      legend.focus({preventScroll:true});
      byId('attempt-title').scrollIntoView({block:'start'});
    }
  }
  async function gradeSet() {
    const state=attempt;
    if(state.grading || state.grade || loadingSet || !complete(state)) return;
    state.grading=true; lockPicker(true); draw(); status('grade-message','선택한 답을 채점하고 있습니다.');
    try {
      await saveTail;
      state.grade=await api('/api/practice/grade','POST',{setNo:state.setNo,subject:state.subject,answers:state.answers,attemptId:state.attemptId});
      status('draft-status',''); void loadDrafts(); void refreshHistory();
      status('grade-message','채점 결과 · '+state.grade.total+'문항 중 '+state.grade.score+'문항 정답. 문항을 넘겨 내 답과 출제 답안을 비교하세요.');
      byId('grade-message').focus();
    } catch(err) { status('grade-message',err.message,true); }
    finally { state.grading=false; lockPicker(false); draw(); }
  }
  function drawChat() {
    const state=attempt; const q=state.questions[state.index]; const log=byId('conversation'); log.replaceChildren();
    const thread=state.chats.get(q.id) || [];
    if(!thread.length && state.grade) {
      const previous=loadedMemory.short.filter(item=>item.id.startsWith('coach_') &&
        (item.text.startsWith(q.id+' ') || item.text.startsWith(q.id+'에서') || item.text.includes('\n이코 · '+q.id))).slice(0,3);
      if(previous.length) {
        const past=el('details',null,'reply');
        past.append(el('summary','같은 문항의 이전 대화 · '+previous.length+'건'));
        for(const note of previous) past.append(el('p',note.text));
        log.append(past);
      }
    }
    for(const msg of thread) {
      const reply=el('article',null,'reply'); reply.append(el('strong',msg.question || intentNames[msg.intent]),el('p',msg.text));
      if(msg.mode==='model') reply.append(el('small','전용 모델이 선택한 복습 전략'));
      if(msg.mode==='fallback') reply.append(el('small','모델 응답을 받을 수 없어 정답표로 안내합니다.'));
      if(msg.supported && msg.source) reply.append(el('small','근거 · '+msg.source));
      if(msg.related?.length) {
        const heading=el('h4','함께 볼 내 기억'); const notes=el('ul',null,'related');
        for(const note of msg.related) notes.append(el('li',(note.kind==='short'?'단기 · ':'장기 · ')+note.text));
        reply.append(heading,notes);
      }
      if(!msg.supported) { log.append(reply); continue; }
      const save=action('장기 기억에 보관',()=>{
        if(msg.saved || memoryBusy) return;
        void changeMemory('coach-status',async()=>{
          await saveText('long',msg.text); msg.saved=true;
          if(state===attempt && q.id===attempt.questions[attempt.index].id) drawChat();
          return '이코의 답변을 장기 기억에 보관했습니다.';
        });
      },'text-button');
      if(msg.saved) reply.append(el('p','장기 기억에 보관했습니다.')); else { save.dataset.memoryAction='save'; const controls=el('div'); controls.append(save); reply.append(controls); }
      log.append(reply);
    }
    const pending=state.pending.has(q.id);
    for(const btn of byId('coach-choices').querySelectorAll('button')) btn.disabled=pending || thread.some((entry)=>entry.intent===btn.dataset.intent);
    byId('coach-form').querySelector('button').disabled=pending; byId('coach-question').disabled=pending;
    status('coach-status',pending?'이 문항의 근거를 확인하고 있습니다.':''); setMemoryControls();
  }
  async function ask(intent, message) {
    const state=attempt; if(!state.grade) return;
    const q=state.questions[state.index]; if(state.pending.has(q.id)) return;
    const key=JSON.stringify([q.id,message || intent]); if(!state.chatIds.has(key)) state.chatIds.set(key,crypto.randomUUID());
    state.pending.add(q.id); drawChat(); let error='';
    try {
      const reply=await api('/api/practice/chat','POST',{setNo:state.setNo,subject:state.subject,answers:state.answers,questionId:q.id,...(message ? {message} : {intent}),requestId:state.chatIds.get(key),attemptId:state.attemptId,useModel:byId("use-model").checked,retry:Boolean(state.retry)});
      const thread=state.chats.get(q.id) || []; thread.push({intent,question:message,text:reply.text,source:reply.source,related:reply.relatedMemories,mode:reply.mode,supported:reply.supported!==false,saved:false}); state.chats.set(q.id,thread);
      state.chatIds.delete(key);
      if(message && state===attempt && q.id===attempt.questions[attempt.index].id) byId('coach-question').value='';
      if(reply.supported!==false) await refreshMemory();
    } catch(err) { error=err.message; }
    finally { state.pending.delete(q.id); if(state===attempt && q.id===attempt.questions[attempt.index].id) { drawChat(); if(error) status('coach-status',error,true); else coach.scrollTop=coach.scrollHeight; } }
  }
  activeSubject.addEventListener('change',selectSets); byId('practice-pick').addEventListener('submit',openSet);
  for(const button of byId('coach-choices').querySelectorAll('button')) button.addEventListener('click',()=>ask(button.dataset.intent));
  byId('coach-form').addEventListener('submit',(event)=>{
    event.preventDefault(); const message=byId('coach-question').value.trim();
    if(!message) { status('coach-status','질문을 입력해 주세요.',true); return; }
    void ask(undefined,message);
  });
  void catalog();
}
`;
