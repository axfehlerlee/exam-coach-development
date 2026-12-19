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

  async function refreshHistory() {
    const list=byId('attempt-history');
    const version=++historyVersion;
    try {
      const result=await api('/api/practice/history');
      if(version!==historyVersion) return;
      history=result.attempts; updateCards();
      list.replaceChildren();
      if(!result.attempts.length) list.append(el('li','채점을 마치면 여기서 다시 볼 수 있어요.','empty'));
      for(const item of result.attempts) {
        const li=el('li'); li.append(el('p',subjects[item.subject]+' · '+item.setNo+'세트 · '+item.score+' / '+item.total+' 정답'));
        const meta=el('div',null,'meta');
        meta.append(el('time',dateFormatter.format(new Date(item.createdAt))),action('다시 보기',async()=>{
          if(loadingSet || attempt?.grading) return;
          if(attempt && !attempt.grade && Object.keys(attempt.answers).length && !window.confirm('현재 진행 중인 문제를 닫을까요?')) return;
          try {
            const data=await api('/api/practice/history?id='+encodeURIComponent(item.id));
            if(groups.some(g=>g.subject===data.subject && g.setNo===data.setNo)) {
              activeSubject.value=data.subject; selectSets(); activeSet.value=String(data.setNo);
            }
            attempt={...data,index:0,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
            byId('practice-area').hidden=false; status('grade-message','저장된 채점 결과입니다.');
            draw(true); byId('workspace').scrollIntoView({block:'start'});
          } catch(err) { status('history-status',err.message,true); }
        },'text-button'),action('삭제',async()=>{
          if(!window.confirm('이 풀이 기록을 삭제할까요?')) return;
          try { await api('/api/practice/history','DELETE',{attemptId:item.id}); await refreshHistory(); }
          catch(err) { status('history-status',err.message,true); }
        },'text-button')); li.append(meta); list.append(li);
      }
      status('history-status','');
    } catch(err) {
      if(version!==historyVersion) return;
      history=null; updateCards(); list.replaceChildren(); status('history-status',err.message,true);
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
    if(attempt && !attempt.grade && Object.keys(attempt.answers).length && !window.confirm('다른 문제를 열면 지금 선택한 답이 지워집니다. 계속할까요?')) return;
    loadingSet=true; lockPicker(true); status('catalog-note','문항을 불러오고 있습니다.');
    try {
      const query=new URLSearchParams({set:activeSet.value,subject:activeSubject.value});
      const data=await api('/api/practice/get?'+query);
      if(!data.questions?.length) throw new Error('이 세트에 등록된 문항이 없습니다.');
      attempt={...data,attemptId:crypto.randomUUID(),index:0,answers:{},grade:null,grading:false,chats:new Map(),chatIds:new Map(),pending:new Set()};
      byId('practice-area').hidden=false; status('catalog-note',''); status('grade-message','');
      draw(true);
    } catch(err) { status('catalog-note',err.message,true); }
    finally { loadingSet=false; lockPicker(false); }
  }
  function complete(state) { return state.questions.every((item)=>Number.isInteger(state.answers[item.id])); }
  function updateProgress() {
    const answered=Object.keys(attempt.answers).length; const total=attempt.questions.length;
    byId('progress').textContent=answered+' / '+total+' 응답';
    const bar=byId('practice-progress'); bar.max=total; bar.value=answered;
    const grade=byId('grade-set'); if(grade) grade.disabled=attempt.grading || !complete(attempt);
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
      radio.addEventListener('change',()=>{ state.answers[q.id]=index+1; updateProgress(); });
      label.append(radio,el('span',(index+1)+'. '+choice)); field.append(label);
    });
    const holder=byId('question'); holder.replaceChildren(field);
    if(state.grade) {
      const result=state.grade.results.find((row)=>row.id===q.id);
      if(result) holder.append(el('p',(result.correct?'정답입니다. ':'다시 볼 문항입니다. ')+'내 선택 '+result.selected+'번 · 출제 답안 '+result.acceptedAnswers.map((n)=>n+'번').join(', ')+(result.concept?' · '+result.concept:''),'result-note'));
    }
    const move=byId('move-question'); move.replaceChildren();
    const previous=action('이전 문항',()=>{ state.index--; draw(true); }); previous.disabled=state.index===0 || state.grading;
    const next=action('다음 문항',()=>{ state.index++; draw(true); }); next.disabled=state.index===total-1 || state.grading;
    move.append(previous,next);
    if(!state.grade) { const grade=action('전체 채점',gradeSet,'primary'); grade.id='grade-set'; move.append(grade); }
    byId('coach').hidden=!state.grade; updateProgress(); drawChat();
    if(focus) legend.focus();
  }
  async function gradeSet() {
    const state=attempt;
    if(state.grading || state.grade || loadingSet || !complete(state)) return;
    state.grading=true; lockPicker(true); draw(); status('grade-message','선택한 답을 채점하고 있습니다.');
    try {
      state.grade=await api('/api/practice/grade','POST',{setNo:state.setNo,subject:state.subject,answers:state.answers,attemptId:state.attemptId});
      void refreshHistory();
      status('grade-message','채점 결과 · '+state.grade.total+'문항 중 '+state.grade.score+'문항 정답. 문항을 넘겨 내 답과 출제 답안을 비교하세요.');
      byId('grade-message').focus();
    } catch(err) { status('grade-message',err.message,true); }
    finally { state.grading=false; lockPicker(false); draw(); }
  }
  function drawChat() {
    const state=attempt; const q=state.questions[state.index]; const log=byId('conversation'); log.replaceChildren();
    const thread=state.chats.get(q.id) || [];
    for(const msg of thread) {
      const reply=el('article',null,'reply'); reply.append(el('strong',msg.question || intentNames[msg.intent]),el('p',msg.text));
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
      const reply=await api('/api/practice/chat','POST',{setNo:state.setNo,subject:state.subject,answers:state.answers,questionId:q.id,...(message ? {message} : {intent}),requestId:state.chatIds.get(key),attemptId:state.attemptId});
      const thread=state.chats.get(q.id) || []; thread.push({intent,question:message,text:reply.text,source:reply.source,related:reply.relatedMemories,supported:reply.supported!==false,saved:false}); state.chats.set(q.id,thread);
      state.chatIds.delete(key);
      if(message && state===attempt && q.id===attempt.questions[attempt.index].id) byId('coach-question').value='';
      if(reply.supported!==false) await refreshMemory();
    } catch(err) { error=err.message; }
    finally { state.pending.delete(q.id); if(state===attempt && q.id===attempt.questions[attempt.index].id) { drawChat(); if(error) status('coach-status',error,true); } }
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
