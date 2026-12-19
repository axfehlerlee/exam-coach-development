import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { createRoleWorker } from "../worker.mjs";
import { createSqliteD1 } from "./sqlite-d1.mjs";

const origin = "https://eco.example";
function fixture(t, role = "learner", bindings = {}) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  for (const name of ["0000_role_workspace.sql","0001_learner_attempts.sql","0002_learner_review.sql"]) {
    sql.exec(readFileSync(new URL("../hosting/drizzle/"+name, import.meta.url), "utf8"));
  }
  const env = { DB: createSqliteD1(sql), ...bindings };
  const worker = createRoleWorker(role);
  async function visit(path = "/", {
    method = "GET", who = "alice", email, cookie, body, from = origin, headers = {},
  } = {}) {
    if (who) headers["oai-authenticated-user-id"] = who;
    if (email) headers["oai-authenticated-user-email"] = email;
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (from) headers.Origin = from;
    const request = new Request(origin + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return worker.fetch(request, env);
  }
  const open = async (options) => getCookie(await visit("/", options));
  return { visit, open, sql, env };
}
function getCookie(response) {
  assert.equal(response.status, 200);
  const issued = response.headers.get("set-cookie");
  assert.match(issued, /^__Host-eco_(learner|instructor|admin)=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax;/);
  return issued.split(";")[0];
}

test("auth redirects the page, denies anonymous API calls and needs an exact privileged grant", async t => {
  const learner = fixture(t);
  const anonymousHome = await learner.visit("/", { who: null });
  assert.equal(anonymousHome.status, 302);
  assert.equal(anonymousHome.headers.get("Location"), "/signin-with-chatgpt?return_to=%2F");
  assert.equal((await learner.visit("/api/memory?owner=bob", { who: null })).status, 401);
  for (const role of ["instructor", "admin"]) {
    const service = fixture(t, role);
    assert.equal((await service.visit("/?role=admin", { email: "alice@example.org" })).status, 403);
    assert.equal((await service.visit("/api/memory", { headers: { "X-Role": role } })).status, 403);
    service.env.ROLE_ALLOWED_EMAILS = "Alice@example.ORG";
    assert.equal((await service.visit("/", { email: "alice@example.org" })).status, 200);
    assert.equal((await service.visit("/", { email: "malice@example.org" })).status, 403);
    assert.equal((await service.visit("/", { email: "alice@example.org", who: null })).status, 302);
    service.env.ROLE_ALLOWED_IDS = "alice";
    assert.equal((await service.visit("/api/catalog/summary")).status, 200);
    assert.equal((await service.visit("/api/practice/get?set=1&subject=BIZ")).status, 404);
    assert.throws(() => createRoleWorker("reviewer"), TypeError);
  }
});

test("the authenticated route serves CSP-compatible assets and real data", async t => {
  const { visit } = fixture(t);
  const page = await visit("/");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("Content-Security-Policy"), /script-src 'self'/);
  assert.match(page.headers.get("Cache-Control"), /no-store/);
  const html = await page.text();
  assert.match(html, /\/ui\/dashboard.js/);
  assert.match(html, /\/ui\/dashboard.css/);
  assert.equal((await visit("/ui/dashboard.js")).headers.get("Content-Type"), "text/javascript; charset=utf-8");
  assert.equal((await visit("/ui/dashboard.css")).headers.get("Content-Type"), "text/css; charset=utf-8");
  const summary = await (await visit("/api/catalog/summary")).json();
  assert.equal(summary.groups.length, 9);
  assert.equal(summary.total, 54);
  assert.ok(summary.groups.every(row => row.count === 6));
});

test("short and long memory survives reload with owner/role/session isolation, reset and deletion", async t => {
  const { visit, open, env, sql } = fixture(t);
  const cookie = await open();
  const write = (kind, text) => visit("/api/memory", {
    cookie, method: "POST", body: { kind, id: "abc", text, owner: "bob", session: "chosen-by-client", role: "admin" },
  });
  assert.equal((await write("short", "learn today")).status, 200);
  assert.equal((await write("long", "keep reading")).status, 200);
  const loaded = await (await visit("/api/memory", { cookie })).json();
  assert.deepEqual(loaded.short.map(x => x.text), ["learn today"]);
  assert.deepEqual(loaded.long.map(x => x.text), ["keep reading"]);
  const afterForged = await visit("/api/memory", { cookie, who: "bob" });
  assert.deepEqual(await afterForged.json(), { short: [], long: [] });
  assert.notEqual(getCookie(afterForged), cookie);
  const otherRole = createRoleWorker("admin");
  const switched = await otherRole.fetch(new Request(origin + "/api/memory", {
    headers: { cookie, "oai-authenticated-user-id": "alice" },
  }), { ...env, ROLE_ALLOWED_IDS: "alice" });
  assert.deepEqual(await switched.json(), { short: [], long: [] });

  for (const from of ["https://foreign.example", null, origin + ".example"]) {
    const rejected = await visit("/api/memory", { method: "DELETE", cookie, from, body: { id: "abc", kind: "long" } });
    assert.equal(rejected.status, 403);
  }
  const replacementCookie = getCookie(await visit("/api/session/reset", { cookie, method: "POST", body: {} }));
  assert.notEqual(replacementCookie, cookie);
  const resumed = await (await visit("/api/memory", { cookie: replacementCookie })).json();
  assert.deepEqual(resumed.short, []);
  assert.deepEqual(resumed.long, loaded.long);
  assert.equal((await write("short", "old token")).status, 409);
  for (let i = 0; i < 2; i++) {
    assert.equal((await visit("/api/memory", { cookie: replacementCookie, method: "DELETE", body: { id: "abc", kind: "long" } })).status, 200);
  }
  assert.deepEqual(await (await visit("/api/memory", { cookie: replacementCookie })).json(), { short: [], long: [] });
  sql.exec("UPDATE role_study_sessions SET expires_at = 0");
  assert.notEqual(getCookie(await visit("/", { cookie: replacementCookie })), replacementCookie);
});

test("only complete public-bank answers reveal scores or tutoring and chat replies are retry-safe", async t => {
  const { visit, open } = fixture(t);
  const cookie = await open();
  const input = { setNo: 1, subject: "BIZ", attemptId: "attempt-1" };
  const pack = await (await visit("/api/practice/get?set=1&subject=BIZ")).json();
  assert.equal(pack.questions.length, 6);
  assert.equal(pack.questions[0].choices.length, 4);
  assert.ok(pack.questions.every(q => !("answer" in q) && !("acceptedAnswers" in q)));
  assert.equal((await visit("/api/practice/get?set=48&subject=BIZ")).status, 400);
  for (const path of ["grade", "chat"]) {
    assert.equal((await visit("/api/practice/" + path, {
      method: "POST", cookie, body: { ...input, answers: { "P1-BIZ-01": 2 } },
    })).status, 400);
  }
  const answers = Object.fromEntries(pack.questions.map(q => [q.id, 2]));
  const graded = await (await visit("/api/practice/grade", { cookie, method: "POST", body: { ...input, answers } })).json();
  assert.equal(graded.total, 6);
  assert.equal(graded.results[0].correct, true);
  assert.deepEqual(graded.results[0].acceptedAnswers, [2]);
  const studyNote = "보험업 허가를 금요일에 다시 복습하기";
  await visit("/api/memory", { cookie, method: "POST", body: { id: "my-plan", kind: "long", text: studyNote } });
  const bobCookie = await open({ who: "bob" });
  await visit("/api/memory", { who: "bob", cookie: bobCookie, method: "POST", body: { id: "other", kind: "long", text: "보험업 허가 다른 사람 기록" } });
  const replies = [];
  for (const intent of ["basis", "compare", "recall"]) {
    const body = { ...input, answers, questionId: pack.questions[0].id, requestId: intent, intent };
    for (let i = 0; i < 2; i++) {
      const reply = await visit("/api/practice/chat", { method: "POST", cookie, body });
      assert.equal(reply.status, 200);
      const feedback = await reply.json();
      assert.equal(feedback.source, pack.source);
      assert.deepEqual(feedback.relatedMemories, [{ kind: "long", text: studyNote }]);
      assert.equal(feedback.text.includes(studyNote), false);
      if (i === 0) replies.push(feedback.text);
    }
  }
  assert.equal(new Set(replies).size, 3);
  assert.ok(replies[0].includes(pack.questions[0].choices[1]));
  assert.ok(replies[2].includes(pack.questions[0].keywords[0]));
  for (const [message, expected] of [["왜 틀렸어?", true], ["오늘 날씨 어때?", false]]) {
    const talk = await visit("/api/practice/chat", {
      method: "POST", cookie, body: { ...input, answers, questionId: pack.questions[0].id, message, requestId: "asked-" + Number(expected) },
    });
    assert.equal(talk.status, 200);
    const feedback = await talk.json();
    assert.equal(feedback.supported, expected);
    assert.equal(feedback.source, expected ? pack.source : null);
    if (expected) assert.equal(feedback.text, replies[1]);
  }
  const memory = await (await visit("/api/memory", { cookie })).json();
  assert.equal(memory.short.length, 4);
  assert.ok(memory.short.some(note => note.text.includes("왜 틀렸어?")));
  assert.ok(memory.short.every(note => !note.text.includes("오늘 날씨")));
  assert.equal(memory.long.length, 1);
  const bad = await visit("/api/practice/grade", { method: "POST", cookie, body: { ...input, answers: { ...answers, unknown: 1 } } });
  assert.equal(bad.status, 400);
});

test("input is bounded and private errors do not expose bindings, identities or SQL", async t => {
  const { visit, open, env } = fixture(t);
  const cookie = await open();
  assert.equal((await visit("/api/memory", { cookie, method: "POST", body: { text: "x".repeat(20000) } })).status, 413);
  assert.equal((await visit("/api/memory", { cookie, method: "POST", body: { kind: "long", id: "bad", text: " " } })).status, 400);
  assert.equal((await visit("/api/memory", { cookie, method: "PATCH", body: {} })).status, 405);
  delete env.DB;
  const unavailable = await visit("/api/memory", { cookie });
  assert.equal(unavailable.status, 503);
  assert.doesNotMatch(await unavailable.text(), /SELECT|sqlite|alice/);
});

test("graded attempts persist across sessions and are scoped to owner; history supports replay and deletion", async t => {
  const {visit,open,sql}=fixture(t);
  const cookie=await open();
  const {questions}=await (await visit("/api/practice/get?set=1&subject=BIZ")).json();
  const input={setNo:1,subject:"BIZ",answers:Object.fromEntries(questions.map(q=>[q.id,2])),attemptId:"test-attempt"};
  for(let i=0;i<2;i++) assert.equal((await visit("/api/practice/grade",{method:"POST",cookie,body:input})).status,200);
  const bob=await open({who:"bob"});
  assert.deepEqual((await (await visit("/api/practice/history",{who:"bob",cookie:bob})).json()).attempts,[]);
  assert.equal((await visit("/api/practice/history?id=test-attempt",{who:"bob",cookie:bob})).status,400);
  assert.equal((await visit("/api/practice/chat",{method:"POST",who:"bob",cookie:bob,body:{...input,requestId:"try",intent:"basis",questionId:questions[0].id}})).status,400);
  const newCookie=getCookie(await visit("/api/session/reset",{method:"POST",cookie,body:{}}));
  const history=await (await visit("/api/practice/history",{cookie:newCookie})).json();
  assert.equal(history.attempts.length,1);
  const replay=await (await visit("/api/practice/history?id=test-attempt",{cookie:newCookie})).json();
  assert.deepEqual(replay.answers,input.answers);
  assert.equal(replay.grade.total,6);
  assert.equal((await visit("/api/practice/history",{method:"DELETE",cookie:newCookie,body:{attemptId:input.attemptId}})).status,200);
  assert.equal((await visit("/api/practice/history?id=test-attempt",{cookie:newCookie})).status,400);
  await visit("/api/practice/grade",{method:"POST",cookie:newCookie,body:{...input,attemptId:"expire"}});
  sql.exec("UPDATE role_attempts SET expires_at = 0");
  assert.deepEqual((await (await visit("/api/practice/history",{cookie:newCookie})).json()).attempts,[]);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM role_attempts").get().n,0);
});

test('question DB is versioned and seeded once, with all 54 answer keys confined to grading',async t=>{
  const {visit,sql}=fixture(t);
  for(let i=0;i<2;i++){
    const summary=await (await visit('/api/catalog/summary')).json();
    assert.equal(summary.total,54);
    assert.equal(summary.modelConfigured,false);
    assert.equal(summary.groups.length,9);
    for(const {setNo,subject} of summary.groups){
      const pack=await (await visit('/api/practice/get?set='+setNo+'&subject='+subject)).json();
      assert.equal(pack.questions.length,6);
      assert.doesNotMatch(JSON.stringify(pack),/"(answer|acceptedAnswers|explanation|reference)":/);
    }
  }
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM role_question_sets').get().n,9);
});

test('draft isolation, restore, grade cleanup, late autosave and expiry',async t=>{
  const {visit,open,sql}=fixture(t);
  const cookie=await open(), bob=await open({who:'bob'});
  const draft={attemptId:'draft-1',setNo:1,subject:'BIZ',index:2,answers:{'P1-BIZ-01':1}};
  const path='/api/practice/drafts';
  const write=(body)=>visit(path,{method:'POST',cookie,body});
  assert.equal((await write({...draft,index:6})).status,400);
  assert.equal((await write({...draft,answers:{bad:1}})).status,400);
  assert.equal((await write(draft)).status,200);
  assert.equal((await write({...draft,index:3})).status,200);
  assert.deepEqual((await (await visit(path,{cookie:bob,who:'bob'})).json()).drafts,[]);
  const next=await open();
  const read=async()=> (await (await visit(path,{cookie:next})).json()).drafts;
  const saved=await read();
  assert.equal(saved.length,1);assert.equal(saved[0].index,3);assert.deepEqual(saved[0].answers,draft.answers);
  const q=await (await visit('/api/practice/get?set=1&subject=BIZ')).json();
  const answers=Object.fromEntries(q.questions.map(x=>[x.id,1]));
  assert.equal((await visit('/api/practice/grade',{method:'POST',cookie:next,body:{...draft,answers}})).status,200);
  assert.deepEqual(await read(),[]);
  assert.equal((await write(draft)).status,400);
  await write({...draft,attemptId:'draft-exp'});
  assert.equal((await read()).length,1);
  sql.exec('UPDATE role_practice_drafts SET expires_at=1');
  assert.deepEqual(await read(),[]);
  assert.equal((await visit(path,{method:'POST',cookie:next,body:draft,from:'https://other.example'})).status,403);
});

test('retry closes a wrong answer, uses the retry choice for coaching and preserves the original grade',async t=>{
  const {visit,open}=fixture(t);const cookie=await open(),bob=await open({who:'bob'});
  const q=await (await visit('/api/practice/get?set=1&subject=BIZ')).json();
  const questionId=q.questions[0].id;
  const answers=Object.fromEntries(q.questions.map(x=>[x.id,1]));
  const post=(path,body,opts={})=>visit('/api/practice/'+path,{method:'POST',cookie,body,...opts});
  const history=async()=> (await (await visit('/api/practice/history',{cookie})).json());
  const submit=async id=>(await post('grade',{subject:'BIZ',setNo:1,attemptId:id,answers})).json();
  await submit('first');const grade=await submit('second');
  const getItem=async()=> (await history()).review.pending.find(q=>q.questionId===questionId);
  assert.equal((await getItem()).errors,2);
  const retry={questionId,attemptId:'second',selected:2};
  assert.equal((await post('retry',retry,{who:'bob',cookie:bob})).status,400);
  assert.equal((await post('retry',{...retry,selected:5})).status,400);
  assert.equal((await (await post('retry',retry)).json()).correct,true);
  assert.equal(await getItem(),undefined);
  const feedback=await (await post('chat',{...retry,retry:true,requestId:'talk',intent:'compare'})).json();
  assert.ok(feedback.text.includes(q.questions[0].choices[1]));
  const h=await history();
  assert.equal(h.attempts.length,2);
  assert.equal(h.attempts[0].score,grade.score);
  assert.equal(h.review.stats.BIZ.total,12);
  assert.equal(h.review.cleared,1);
  await visit('/api/practice/history',{method:'DELETE',cookie,body:{attemptId:'second'}});
  assert.equal((await getItem()).errors,1);
  await visit('/api/practice/history',{method:'DELETE',cookie,body:{attemptId:'first'}});
  assert.deepEqual((await history()).review,{stats:{},cleared:0,pending:[]});
});

test('staff roles cannot use drafts or retry',async t=>{
  for(const role of ['admin','instructor']){
    const {visit,open}=fixture(t,role,{ROLE_ALLOWED_IDS:'alice'});
    const cookie=await open();
    for(const path of ['retry','drafts'])assert.equal((await visit('/api/practice/'+path,{method:'POST',cookie,body:{}})).status,404);
  }
});
