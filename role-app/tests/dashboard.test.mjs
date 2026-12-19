import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext, Script } from 'node:vm';
import { dashboardStyles, dashboardScript, renderDashboard } from '../dashboard.mjs';
import { dashboardClient } from '../ui-client.mjs';
import { practiceClient } from '../ui-practice.mjs';

test('each role uses the common assets, unique IDs and working navigation targets', () => {
  new Script(dashboardScript);
  for (const role of ['learner','instructor','admin']) {
    const html=renderDashboard(role);
    const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length);
    for(const [,target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target));
    assert.equal(ids.includes('practice-pick'),role==='learner');
    assert.equal(ids.includes('metric-personal'),role==='instructor');
    assert.equal(ids.includes('catalog-table'),role==='admin');
    assert.match(html,/href="\/ui\/dashboard.css"/);
    assert.doesNotMatch(html,/ style=| onclick=|<script[^>]+src="https?:/);
  }
  assert.match(dashboardStyles,/The Tabler Authors/);
  assert.match(dashboardStyles,/2023 TailAdmin/);
  assert.throws(()=>renderDashboard('unknown'),TypeError);
});

test('progress counts each available graded set once and respects history deletion',()=>{
  const progress=runInNewContext(practiceClient+'\ncourseProgress');
  const groups=[1,2,3].map(setNo=>({subject:'BIZ',setNo,count:6}));
  const attempts=[1,1,2,4].map(setNo=>({subject:'BIZ',setNo}));
  attempts.push({subject:'CONTRACT',setNo:3});
  assert.deepEqual({...progress(groups,attempts,'BIZ')},{completed:2,total:3});
  assert.equal(progress(groups,attempts.slice(1),'BIZ').completed,2);
  assert.equal(progress(groups,attempts.slice(2),'BIZ').completed,1);
  assert.equal(progress(groups,[],'BIZ').completed,0);
});

test('teaching counts distinguish the two note types and exclude ordinary memories',()=>{
  const count=runInNewContext(dashboardClient+'\ncountRecords',{document:{body:{dataset:{role:'instructor'}}}});
  const notes=['[수업 보강] A','[개별 지도] B','[개별 지도] C','메모','[운영 후속 조치] D'].map(text=>({text}));
  assert.deepEqual({...count(notes)},{all:3,class:1,personal:2});
  assert.deepEqual({...count([])},{all:0,class:0,personal:0});
});
