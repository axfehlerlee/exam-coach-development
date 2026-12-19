import { icons } from './ui-kit.mjs';
import { dashboardStyles } from './ui-style.mjs';
import { dashboardClient } from './ui-client.mjs';
import { practiceClient } from './ui-practice.mjs';

export { dashboardStyles };
export const dashboardScript = [dashboardClient, practiceClient, 'startDashboard();'].join('\n');

const pages = {
  learner: {
    roleName: '학습자', title: '나의 학습실', workspace: '1차 문제 풀이',
    subtitle: '손해사정사 1차 · 최근 90일의 채점 기록 최대 100회 기준',
    memoryHint: '다시 볼 개념이나 다음 공부에서 이어갈 질문을 남겨 보세요.',
  },
  instructor: {
    roleName: '강사·조교', title: '수업 준비실', workspace: '수업 보강 기록',
    subtitle: '내 지도 기록을 살펴보고 다음 수업을 준비하세요.',
    memoryHint: '다음 수업에서 확인할 내용이나 반복해서 사용할 지도 기준을 남겨 보세요.',
  },
  admin: {
    roleName: '관리자', title: '운영 대시보드', workspace: '문항 등록 현황',
    subtitle: '등록 문항을 확인하고 점검 결과를 기록하세요.',
    memoryHint: '운영 중 이어서 확인할 일이나 보관할 검토 근거를 남겨 보세요.',
  },
};

const subjectOptions = '<option value="BIZ">보험업법</option><option value="CONTRACT">보험계약법</option><option value="THEORY">손해사정이론</option>';

function learnerWorkspace() {
  return `<section id="workspace" class="panel work" aria-labelledby="workspace-title">
    <div class="section-head"><div><h2 id="workspace-title">${icons.task}1차 문제 풀이</h2><p>채점 후 이코와 오답을 복습하세요.</p></div><span class="source-chip">자체 제작</span></div>
    <div id="draft-list" hidden></div><p id="draft-error" class="note error" role="status"></p>
    <form id="practice-pick" class="pick-form"><label>과목<select id="subject" disabled>${subjectOptions}</select></label><label>세트<select id="set" disabled></select></label><button id="open-set" class="primary" disabled>문제 열기</button></form>
    <p id="catalog-note" class="note" role="status">등록된 세트를 확인하고 있습니다.</p>
    <div id="practice-area" hidden>
      <hr><div class="section-head compact"><h3 id="attempt-title"></h3><span id="progress" class="count"></span></div>
      <progress id="practice-progress" aria-label="현재 세트 응답 진행도" max="1" value="0"></progress><div id="question"></div><div id="move-question" class="actions"></div>
      <p id="draft-status" role="status"></p><p id="grade-message" class="inline-status" role="status" tabindex="-1"></p>
    </div>
    <button type="button" class="coach-toggle primary" id="coach-toggle" aria-controls="coach" aria-expanded="false">${icons.brain} 이코에게 묻기</button>
    <aside id="coach" class="coach" hidden aria-labelledby="coach-title">
    <div class="section-head"><h2 id="coach-title">${icons.brain} 이코와 복습</h2><button type="button" id="coach-close" class="secondary">닫기</button></div>
    <h3 id="coach-context"></h3><p id="coach-guide"></p>
    <p id="coach-mode"></p><div id="coach-body" hidden>
    <div id="coach-choices" class="actions"><button type="button" data-intent="basis">정답 근거 보기</button><button type="button" data-intent="compare">내 선택과 비교</button><button type="button" data-intent="recall">회상 질문 받기</button></div>
    <label id="model-opt" hidden><input type="checkbox" id="use-model"> 전용 모델로 복습 방법 추천받기</label>
    <form id="coach-form" class="coach-form"><label>이 문항에 질문하기<input id="coach-question" maxlength="300" required autocomplete="off" placeholder="예: 내가 고른 보기는 왜 틀렸어?"></label><button type="submit">이코에게 묻기</button></form>
    <div id="conversation" aria-live="polite" aria-relevant="additions text"></div><p id="coach-status" class="inline-status" role="status"></p></div></aside>
  </section>`;
}

function reviewWorkspace() {
  return `<section id="review" class="panel" aria-labelledby="review-title">
    <div class="section-head"><div><h2 id="review-title">${icons.task}오답노트</h2>
    <p>반복해서 틀린 문항부터 다시 풀어 보세요. 재풀이 결과는 원래 점수와 따로 기록합니다.</p></div>
    <span id="review-count" class="count">확인 중</span></div>
    <div id="study-stats"></div><p id="review-hint" role="status"></p>
    <ul id="review-list" class="memory-list"></ul>
    <button id="more-errors" class="secondary" type="button" hidden>더 보기</button>
  </section>`;
}

function staffWorkspace(role) {
  const admin = role === 'admin';
  const options = admin ? '<option>콘텐츠 점검</option><option>운영 후속 조치</option>' : '<option>수업 보강</option><option>개별 지도</option>';
  return `${admin ? `<section id="workspace" class="panel work" aria-labelledby="workspace-title"><div class="section-head"><div><h2 id="workspace-title">${icons.table}문항 등록 현황</h2><p>과목별 세트와 문항 수입니다.</p></div><button id="refresh-catalog" type="button" class="secondary">다시 확인</button></div><div id="catalog-table" class="table-responsive"></div><p id="catalog-note" class="note" role="status">등록 현황을 확인하고 있습니다.</p></section>` : ''}
  <section ${admin ? 'id="record"' : 'id="workspace"'} class="panel work" aria-labelledby="staff-title"><div class="section-head"><div><h2 id="staff-title">${icons.pencil}${admin ? '운영 점검 기록' : '수업 보강 기록'}</h2><p>${admin ? '확인한 자료와 조치 내용을 내 계정의 장기 기억에 보관합니다.' : '저장한 지도안은 내 계정의 장기 기억에 남습니다.'}</p></div></div>
    <form id="record-form" class="record-form"><div class="form-pair"><label>기록 유형<select id="record-type">${options}</select></label><label>${admin ? '점검 대상' : '주제 또는 문항'}<input id="record-topic" type="text" required maxlength="120" placeholder="${admin ? '예: 보험업법 연습 1세트' : '예: 보험계약법 1세트 · 청약철회'}"></label></div>
      <label>${admin ? '점검 근거' : '관찰한 내용과 근거'}<textarea id="record-evidence" rows="2" required maxlength="500" placeholder="${admin ? '확인한 문서, 자료 위치 또는 점검 결과' : '어느 문항이나 선택지에서 혼동이 있었나요?'}"></textarea></label>
      <label>${admin ? '후속 조치' : '다음 수업에서 할 일'}<textarea id="record-action" rows="2" required maxlength="500" placeholder="${admin ? '다시 확인할 사항이나 완료한 조치' : '보완할 설명이나 확인할 질문'}"></textarea></label>
      <div class="actions"><button type="submit" class="primary" disabled>${admin ? '점검 기록 저장' : '지도 기록 저장'}</button><span id="record-status" class="inline-status" role="status"></span></div>
    </form>
  </section>
  <section id="staff-history" class="panel side"><div class="section-head compact"><h2>내 기록</h2><label><span class="sr">기록 필터</span><select id="record-filter" disabled>${options}</select></label></div>
    <ul id="staff-records" class="memory-list"></ul></section>`;
}

function memoryWorkspace(page) {
  return `<section id="memory" class="panel memory" aria-labelledby="memory-title"><div class="section-head"><div><h2 id="memory-title">${icons.brain}이코의 기억</h2><p>${page.memoryHint}</p></div><button id="refresh-memory" type="button" class="secondary">새로고침</button></div>
    <form id="memory-form"><div class="form-pair"><label>저장 기간<select id="memory-kind"><option value="short">단기 · 이번 세션</option><option value="long">장기 · 내 계정</option></select></label><label>기억할 내용<input id="memory-text" required type="text" disabled maxlength="2000" placeholder="다음에 이어갈 내용을 입력하세요"></label></div>
    <div class="actions"><button class="primary" type="submit" disabled>기억 저장</button><span id="save-status" class="inline-status" role="status"></span></div></form>
    <p id="memory-status" class="note" role="status">기억을 불러오고 있습니다.</p>
    <div class="memory-grid"><section><h3>단기 기억</h3><p>현재 세션에서 24시간 동안 보관됩니다.</p><ul id="short-list" class="memory-list"></ul></section><section><h3>장기 기억</h3><p>다음 로그인에도 이 계정에서 볼 수 있습니다.</p><ul id="long-list" class="memory-list"></ul></section></div>
    <div class="session-row"><span>새 세션을 열면 단기 기억 목록이 새로 시작됩니다.</span><button id="reset-session" class="text-button" disabled>새 세션 열기</button></div></section>`;
}

function overview(role) {
  if (role === 'learner') {
    const courses = [['BIZ','보험업법','doc'],['CONTRACT','보험계약법','task'],['THEORY','손해사정이론','bar-chart']];
    return `<section class="overview" aria-label="과목 선택과 세트별 진도">${courses.map(([code,label,icon])=>`
      <button type="button" class="course" data-subject="${code}" aria-pressed="false" disabled>
        <span class="symbol">${icons[icon]}</span><strong>${label}</strong>
        <span class="tick">${icons['check-circle']}</span>
        <span class="summary" id="summary-${code}">—</span>
        <progress aria-label="${label} 채점 완료" id="bar-${code}" hidden></progress>
      </button>`).join('')}</section>`;
  }
  const admin = role === 'admin';
  const metrics = admin
    ? [['subjects','등록 과목','archive','과목'],['sets','전체 세트','layer','세트'],['items','연습 문항','database','문항']]
    : [['all','나의 지도 기록','archive','건'],['class','수업 보강','pencil','건'],['personal','개별 지도','users','건']];
  return `<section class="overview ${admin?'datagrid':'metrics'}" aria-label="${admin?'문항 현황':'내 지도 기록 요약'}">
    ${metrics.map(([key,label,icon,unit])=>`<div class="${admin?'datagrid-item':'metric-card'}">
      <span class="symbol">${icons[icon]}</span><div><div class="datagrid-title">${label}</div>
      <div class="datagrid-content"><strong id="metric-${key}">—</strong>${unit}</div></div></div>`).join('')}
  </section>`;
}

function navigation(role,page) {
  const menu = [['main','layout-grid',page.title],['workspace',role==='admin'?'table':'pencil',page.workspace]];
  if(role==='learner') menu.push(['review','task','오답노트']);
  if(role==='admin') menu.push(['record','task','운영 점검 기록']);
  menu.push(role==='learner'?['history','clock','풀이 기록']:['staff-history','clock','내 기록'],['memory','brain','이코의 기억']);
  const compact = {review:'오답',main:'홈',workspace:role==='admin'?'문항 현황':role==='learner'?'문제 풀이':'수업 보강',record:'점검',memory:'기억'};
  return `<aside class="rail">
    <a class="brand" href="#main"><span class="brand-mark">${icons.layer}</span>이코<small>Exam Coach</small></a>
    <nav aria-label="대시보드 메뉴">${menu.map(([id,icon,text])=>`<a href="#${id}">${icons[icon]}<span class="wide">${text}</span><span class="narrow">${compact[id] || text}</span></a>`).join('')}</nav>
    <div class="rail-foot"><span>${icons.user}${page.roleName}</span><a href="/signout-with-chatgpt?return_to=%2F">${icons['log-out']}로그아웃</a></div>
  </aside>`;
}

export function renderDashboard(role) {
  if (!Object.hasOwn(pages, role)) throw new TypeError('Unknown dashboard role');
  const page = pages[role];
  const history = `<section id="history" class="panel side" aria-labelledby="history-title">
    <div class="section-head"><div><h2 id="history-title">${icons.clock}풀이 기록</h2><p>최근 90일 · 최대 100회</p></div>
    <button type="button" id="refresh-history" class="secondary">새로고침</button></div>
    <p id="history-status" class="note" role="status"></p><ul id="attempt-history" class="memory-list"></ul></section>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light"><title>${page.title} · 이코 Exam Coach</title>
    <link rel="stylesheet" href="/ui/dashboard.css"><script type="module" src="/ui/dashboard.js"></script></head>
  <body data-role="${role}"><a href="#main" class="skip-link">본문으로 바로가기</a>
  <div class="shell">${navigation(role,page)}
    <main id="main" tabindex="-1"><header class="hero"><div><h1>${page.title}</h1><p>${page.subtitle}</p></div>
      <div class="today">${icons.calendar}<span id="today"></span></div></header>
      <noscript>문제 풀이와 기록을 사용하려면 브라우저에서 자바스크립트를 켜 주세요.</noscript>
      ${overview(role)}
      <div class="desk">${role === 'learner' ? learnerWorkspace()+history : staffWorkspace(role)}</div>
      ${role==='learner'?reviewWorkspace():''}
      ${memoryWorkspace(page)}
    </main></div></body></html>`;
}
