// Serve this module from the role host so the Content Security Policy can allow only same-origin scripts.
export const dashboardClient = String.raw`
const byId = (id) => document.getElementById(id);
const role = document.body.dataset.role;
const subjects = { BIZ:'보험업법', CONTRACT:'보험계약법', THEORY:'손해사정이론' };
const dateFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle:'short', timeStyle:'short', timeZone:'Asia/Seoul' });
let memoryVersion = 0;
let memoryReady = false;
let memoryBusy = false;
let loadedMemory = { short:[], long:[] };
const mutationIds = new Map();

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}
function action(label, handler, className) {
  const node = el('button', label, className);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}
function status(id, message, isError = false) {
  const node = byId(id);
  node.textContent = message;
  node.classList.toggle('error', isError);
}
async function api(path, method = 'GET', data) {
  let response;
  try {
    response = await fetch(path, { method, credentials:'same-origin', cache:'no-store',
      headers:data === undefined ? { Accept:'application/json' } : { Accept:'application/json', 'Content-Type':'application/json' },
      body:data === undefined ? undefined : JSON.stringify(data) });
  } catch { throw new Error('연결을 확인하고 다시 시도해 주세요.'); }
  const body = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 403) throw new Error('로그인을 다시 확인해 주세요.');
  if (!response.ok || body === null) {
    if (response.status === 409) throw new Error('저장 항목이나 세션이 바뀌었습니다. 새로고침 후 다시 시도해 주세요.');
    if (response.status === 429) throw new Error('한도에 도달했습니다. 기억 목록을 정리한 뒤 다시 시도해 주세요.');
    throw new Error(typeof body?.error === 'string' && /[가-힣]/.test(body.error) ? body.error : '요청을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.');
  }
  return body;
}
function idFor(key) {
  if (!mutationIds.has(key)) mutationIds.set(key, crypto.randomUUID());
  return mutationIds.get(key);
}
function setMemoryControls() {
  const disabled = !memoryReady || memoryBusy;
  for (const control of document.querySelectorAll('#memory-form input, #memory-form select, #memory-form button, #record-form button[type=submit], #reset-session, [data-memory-action]')) control.disabled = disabled;
  byId('refresh-memory').disabled = memoryBusy;
}
function showEntries(list, items, kind, emptyMessage) {
  list.replaceChildren();
  if (!items.length) { list.append(el('li',emptyMessage,'empty')); return; }
  for (const item of items) {
    const row = el('li');
    row.append(el('p', item.text));
    const meta = el('div', null, 'meta');
    const date = new Date(item.createdAt);
    const time = el('time', Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date));
    if (!Number.isNaN(date.getTime())) time.dateTime = date.toISOString();
    const remove = action('삭제', () => {
      if (!window.confirm('이 기억을 삭제할까요?')) return;
      void changeMemory('memory-status', async () => {
        await api('/api/memory', 'DELETE', {kind, id:item.id});
        return '기억을 삭제했습니다.';
      });
    }, 'text-button');
    remove.dataset.memoryAction = 'delete';
    remove.setAttribute('aria-label', '기억 삭제: ' + item.text.slice(0,35));
    meta.append(time,remove); row.append(meta); list.append(row);
  }
}
function countRecords(entries) {
  const count = type => entries.filter(item=>item.text.startsWith('['+type+'] ')).length;
  const lesson=count('수업 보강'), personal=count('개별 지도');
  return {all:lesson+personal,class:lesson,personal};
}
function showMetrics(values) {
  for(const [key,value] of Object.entries(values)) byId('metric-'+key).textContent=String(value);
}
function renderMemory() {
  if(role==='instructor') showMetrics(countRecords(loadedMemory.long));
  for (const kind of ['short','long']) showEntries(byId(kind+'-list'), loadedMemory[kind], kind, '저장한 기억이 없습니다.');
  if (byId('staff-records')) {
    const choice = byId('record-filter').value;
    const matching = loadedMemory.long.filter((item) => item.text.startsWith('['+choice+'] '));
    showEntries(byId('staff-records'), matching, 'long', '아직 이 유형으로 저장한 기록이 없습니다.');
    byId('record-filter').disabled = false;
  }
  setMemoryControls();
}
async function readMemory() {
  const version = ++memoryVersion;
  const memory = await api('/api/memory');
  if (version !== memoryVersion) return;
  loadedMemory = {short:memory.short, long:memory.long};
  memoryReady = true;
  renderMemory();
}
async function refreshMemory() {
  status('memory-status','기억을 불러오고 있습니다.');
  try { await readMemory(); status('memory-status',''); }
  catch (err) { status('memory-status',err.message,true); }
}
async function changeMemory(statusId, operation) {
  if (memoryBusy) return;
  memoryBusy = true;
  setMemoryControls();
  status(statusId,'요청을 처리하고 있습니다.');
  try {
    const message = await operation();
    try { await readMemory(); status(statusId,message); }
    catch { status(statusId,message + ' 최신 목록을 보려면 새로고침을 눌러 주세요.'); }
  } catch (err) { status(statusId,err.message,true); }
  finally { memoryBusy = false; setMemoryControls(); }
}
async function saveText(kind, text) {
  const key = JSON.stringify(['save',kind,text]);
  await api('/api/memory','POST',{kind,text,id:idFor(key)});
  mutationIds.delete(key);
}
function setupMemory() {
  byId('refresh-memory').addEventListener('click',refreshMemory);
  byId('memory-form').addEventListener('submit',(event) => {
    event.preventDefault(); const field = byId('memory-text'); const text = field.value.trim();
    if (!text) { status('save-status','기억할 내용을 입력해 주세요.',true); field.focus(); return; }
    void changeMemory('save-status',async () => { await saveText(byId('memory-kind').value,text); field.value=''; return '기억을 저장했습니다.'; });
  });
  byId('reset-session').addEventListener('click',() => {
    if (!window.confirm('새 세션을 시작할까요? 현재 단기 기억과 화면의 문제 풀이를 닫습니다.')) return;
    void changeMemory('memory-status',async () => {
      await api('/api/session/reset','POST',{}); mutationIds.clear(); location.reload(); return '새 세션을 시작했습니다.';
    });
  });
  void refreshMemory();
}
function setupStaff() {
  byId('record-filter').addEventListener('change',renderMemory);
  byId('record-form').addEventListener('submit',(event) => {
    event.preventDefault(); const form = event.currentTarget; const type = byId('record-type').value;
    const topic = byId('record-topic').value.trim(); const evidence = byId('record-evidence').value.trim(); const next = byId('record-action').value.trim();
    if (!topic || !evidence || !next) { status('record-status','주제, 근거, 다음 조치를 모두 입력해 주세요.',true); return; }
    const text = '['+type+'] '+topic+'\n근거 · '+evidence+'\n다음 조치 · '+next;
    void changeMemory('record-status',async () => {
      await saveText('long',text); form.reset(); byId('record-filter').value=type; return '내 계정의 장기 기억에 저장했습니다.';
    });
  });
}
async function loadOperations() {
  const button=byId('refresh-catalog'); button.disabled=true;
  status('catalog-note','등록 현황을 확인하고 있습니다.');
  try {
    const catalog=await api('/api/catalog/summary'); const groups=catalog.groups;
    const sets=[...new Set(groups.map((group)=>group.setNo))].sort((a,b)=>a-b);
    showMetrics({subjects:new Set(groups.map(g=>g.subject)).size,sets:groups.length,items:catalog.total});
    const table=el('table',null,'catalog table table-vcenter'); const head=el('thead'); const header=el('tr');
    const labels=['과목',...sets.map((n)=>n+'세트'),'합계'];
    for (const label of labels) { const th=el('th',label); th.scope='col'; header.append(th); }
    head.append(header); table.append(head); const body=el('tbody');
    for (const [code,label] of Object.entries(subjects)) {
      const row=el('tr'); const th=el('th',label); th.scope='row'; row.append(th);
      const bySubject=groups.filter((group)=>group.subject===code); let total=0;
      for(const n of sets) { const count=bySubject.find((g)=>g.setNo===n)?.count ?? 0; row.append(el('td',count+'문항')); total+=count; }
      row.append(el('td',total+'문항')); body.append(row);
    }
    table.append(body); const wrap=el('div',null,'table-wrap'); wrap.append(table); byId('catalog-table').replaceChildren(wrap);
    status('catalog-note','독립 제작 연습문항 '+catalog.total+'개 · '+dateFormatter.format(new Date())+' 확인');
  } catch(err) { status('catalog-note',err.message,true); }
  finally { button.disabled=false; }
}
function startDashboard() {
  byId('today').textContent=new Intl.DateTimeFormat('ko-KR',{
    month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Seoul'
  }).format(new Date());
  setupMemory();
  if (role==='learner') setupPractice(); else setupStaff();
  if (role==='admin') { byId('refresh-catalog').addEventListener('click',loadOperations); void loadOperations(); }
  const nav=document.querySelector('nav');
  function markSection() { for(const link of nav.querySelectorAll('a')) { const current=link.hash===(location.hash || '#main'); link.classList.toggle('nav-current',current); if(current) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); } }
  window.addEventListener('hashchange',markSection); markSection();
}
`;
