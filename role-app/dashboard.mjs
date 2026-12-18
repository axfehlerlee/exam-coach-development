import { dashboardStyles } from './ui-style.mjs';
import { dashboardClient } from './ui-client.mjs';
import { practiceClient } from './ui-practice.mjs';

export { dashboardStyles };
export const dashboardScript = [dashboardClient, practiceClient, 'startDashboard();'].join('\n');

const pages = {
  learner: {
    roleName: '학습자', title: '나의 학습실', workspace: '1차 문제 풀이',
    subtitle: '손해사정사 1차 연습문제를 풀고, 정답 근거와 다시 볼 개념을 정리하세요.',
    memoryHint: '다시 볼 개념이나 다음 공부에서 이어갈 질문을 남겨 보세요.',
  },
  instructor: {
    roleName: '강의자', title: '수업 준비실', workspace: '수업 보강 기록',
    subtitle: '설명을 보완할 지점과 개별 지도 계획을 강의자 계정에 기록하세요.',
    memoryHint: '다음 수업에서 확인할 내용이나 반복해서 사용할 지도 기준을 남겨 보세요.',
  },
  admin: {
    roleName: '관리자', title: '운영 대시보드', workspace: '콘텐츠 점검',
    subtitle: '서버에 등록된 연습문항 수를 확인하고, 점검 근거와 후속 조치를 남기세요.',
    memoryHint: '운영 중 이어서 확인할 일이나 보관할 검토 근거를 남겨 보세요.',
  },
};

const subjectOptions = '<option value="BIZ">보험업법</option><option value="CONTRACT">보험계약법</option><option value="THEORY">손해사정이론</option>';

function learnerWorkspace() {
  return `<section id="workspace" class="panel work" aria-labelledby="workspace-title">
    <div class="section-head"><div><h2 id="workspace-title">1차 문제 풀이</h2><p>과목과 세트를 고르면 첫 문항부터 시작합니다.</p></div><span class="source-chip">독립 제작 연습문항</span></div>
    <form id="practice-pick" class="pick-form"><label>과목<select id="subject" disabled>${subjectOptions}</select></label><label>세트<select id="set" disabled></select></label><button id="open-set" class="primary" disabled>문제 열기</button></form>
    <p id="catalog-note" class="note" role="status">등록된 세트를 확인하고 있습니다.</p>
    <div id="practice-area" hidden>
      <hr><div class="section-head compact"><h3 id="attempt-title"></h3><span id="progress" class="count"></span></div>
      <progress id="practice-progress" aria-label="현재 세트 응답 진행도" max="1" value="0"></progress><div id="question"></div><div id="move-question" class="actions"></div>
      <p id="grade-message" class="inline-status" role="status" tabindex="-1"></p>
    </div>
    <div id="coach" class="coach" hidden><h3>이코와 복습하기</h3><p>현재 문항의 출제 답안과 선택지를 바탕으로 답해요. 지원하는 질문과 답변은 단기 기억에 저장됩니다.</p>
    <div id="coach-choices" class="actions"><button type="button" data-intent="basis">정답 근거 보기</button><button type="button" data-intent="compare">내 선택과 비교</button><button type="button" data-intent="recall">회상 질문 받기</button></div>
    <form id="coach-form" class="coach-form"><label>이 문항에 질문하기<input id="coach-question" maxlength="300" required autocomplete="off" placeholder="예: 내가 고른 보기는 왜 틀렸어?"></label><button type="submit">이코에게 묻기</button></form>
    <div id="conversation" aria-live="polite" aria-relevant="additions text"></div><p id="coach-status" class="inline-status" role="status"></p></div>
  </section>`;
}

function staffWorkspace(role) {
  const admin = role === 'admin';
  const options = admin ? '<option>콘텐츠 점검</option><option>운영 후속 조치</option>' : '<option>수업 보강</option><option>개별 지도</option>';
  return `${admin ? `<section id="workspace" class="panel work" aria-labelledby="workspace-title"><div class="section-head"><div><h2 id="workspace-title">문항 등록 현황</h2><p>현재 서버의 과목별 세트와 문항 수입니다.</p></div><button id="refresh-catalog" type="button" class="secondary">다시 확인</button></div><div id="catalog-table"></div><p id="catalog-note" class="note" role="status">등록 현황을 확인하고 있습니다.</p></section>` : ''}
  <section ${admin ? 'id="record"' : 'id="workspace"'} class="panel work" aria-labelledby="staff-title"><div class="section-head"><div><h2 id="staff-title">${admin ? '운영 점검 기록' : '수업 보강 기록'}</h2><p>${admin ? '확인한 자료와 조치 내용을 내 계정의 장기 기억에 보관합니다.' : '수업 전체의 보강과 개별 지도를 구분해 내 계정에 지도안을 보관합니다.'}</p></div></div>
    <form id="record-form" class="record-form"><div class="form-pair"><label>기록 유형<select id="record-type">${options}</select></label><label>${admin ? '점검 대상' : '주제 또는 문항'}<input id="record-topic" type="text" required maxlength="120" placeholder="${admin ? '예: 보험업법 연습 1세트' : '예: 보험계약법 1세트 · 청약철회'}"></label></div>
      <label>${admin ? '점검 근거' : '관찰한 내용과 근거'}<textarea id="record-evidence" rows="2" required maxlength="500" placeholder="${admin ? '확인한 문서, 자료 위치 또는 점검 결과' : '어느 문항이나 선택지에서 혼동이 있었나요?'}"></textarea></label>
      <label>${admin ? '후속 조치' : '다음 수업에서 할 일'}<textarea id="record-action" rows="2" required maxlength="500" placeholder="${admin ? '다시 확인할 사항이나 완료한 조치' : '보완할 설명이나 확인할 질문'}"></textarea></label>
      <div class="actions"><button type="submit" class="primary" disabled>${admin ? '점검 기록 저장' : '지도 기록 저장'}</button><span id="record-status" class="inline-status" role="status"></span></div>
    </form>
    <hr><div class="section-head compact"><h3>내가 남긴 기록</h3><label>기록 필터<select id="record-filter" disabled>${options}</select></label></div>
    <ul id="staff-records" class="memory-list"></ul></section>`;
}

function memoryWorkspace(page) {
  return `<section id="memory" class="panel memory" aria-labelledby="memory-title"><div class="section-head"><div><h2 id="memory-title">이코의 기억</h2><p>${page.memoryHint}</p></div><button id="refresh-memory" type="button" class="secondary">새로고침</button></div>
    <form id="memory-form"><div class="form-pair"><label>저장 기간<select id="memory-kind"><option value="short">단기 · 이번 세션</option><option value="long">장기 · 내 계정</option></select></label><label>기억할 내용<input id="memory-text" required type="text" disabled maxlength="2000" placeholder="다음에 이어갈 내용을 입력하세요"></label></div>
    <div class="actions"><button class="primary" type="submit" disabled>기억 저장</button><span id="save-status" class="inline-status" role="status"></span></div></form>
    <p id="memory-status" class="note" role="status">기억을 불러오고 있습니다.</p>
    <div class="memory-grid"><section><h3>단기 기억</h3><p>현재 세션에서 24시간 동안 보관됩니다.</p><ul id="short-list" class="memory-list"></ul></section><section><h3>장기 기억</h3><p>다음 로그인에도 이 계정에서 볼 수 있습니다.</p><ul id="long-list" class="memory-list"></ul></section></div>
    <div class="session-row"><span>새 세션을 열면 단기 기억 목록이 새로 시작됩니다.</span><button id="reset-session" class="text-button" disabled>새 세션 열기</button></div></section>`;
}

export function renderDashboard(role) {
  if (!Object.hasOwn(pages, role)) throw new TypeError('Unknown dashboard role');
  const page = pages[role];
  const extraNav = role === 'admin' ? '<a href="#record">운영 점검 기록</a>' : '';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${page.title} · 이코 Exam Coach</title><link rel="stylesheet" href="/ui/dashboard.css"><script type="module" src="/ui/dashboard.js"></script></head>
  <body data-role="${role}"><a href="#main" class="skip-link">본문으로 바로가기</a><div class="shell"><aside class="rail"><a class="brand" href="#main"><span class="brand-mark" aria-hidden="true">e</span><span>이코<small>Exam Coach</small></span></a><nav aria-label="대시보드 메뉴"><a class="nav-current" href="#main" aria-current="location">${page.title}</a><a href="#workspace">${page.workspace}</a>${extraNav}<a href="#memory">이코의 기억</a></nav><div class="rail-foot"><span>${page.roleName} 전용 공간</span><a href="/signout-with-chatgpt?return_to=%2F">로그아웃</a></div></aside>
  <main id="main" tabindex="-1"><div class="topline"><span>Exam Coach <span aria-hidden="true">/</span> ${page.roleName}</span></div><header class="hero"><div><h1>${page.title}</h1><p>${page.subtitle}</p></div></header><noscript>문제 풀이와 기록을 사용하려면 브라우저에서 자바스크립트를 켜 주세요.</noscript>
   ${role === 'learner' ? learnerWorkspace()+`<section id="history" class="panel" aria-labelledby="history-title"><div class="section-head"><div><h2 id="history-title">나의 풀이 기록</h2><p>최근 90일, 최대 100회의 채점 기록입니다.</p></div><button type="button" id="refresh-history" class="secondary">새로고침</button></div><p id="history-status" class="note" role="status"></p><ul id="attempt-history" class="memory-list"></ul></section>` : staffWorkspace(role)}${memoryWorkspace(page)}</main></div></body></html>`;
}
