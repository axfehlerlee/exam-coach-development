import {DatabaseSync} from 'node:sqlite';
export function openMemory(path) {
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, tenant TEXT NOT NULL, subject TEXT NOT NULL, role TEXT NOT NULL, session TEXT NOT NULL, question TEXT NOT NULL, result TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS short_memory(attempt TEXT PRIMARY KEY, tenant TEXT NOT NULL, subject TEXT NOT NULL, role TEXT NOT NULL, session TEXT NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS long_memory(attempt TEXT PRIMARY KEY, tenant TEXT NOT NULL, subject TEXT NOT NULL, role TEXT NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS attempts_scope ON attempts(tenant,subject,role,question,created);
    CREATE INDEX IF NOT EXISTS short_scope ON short_memory(tenant,subject,role,session,expires);
    CREATE INDEX IF NOT EXISTS long_scope ON long_memory(tenant,subject,role,expires);`);
  const scope=a=>[a.tenantId,a.subjectId,a.role];
  const read=(sql,args)=>db.prepare(sql).all(...args).map(r=>({...JSON.parse(r.payload),createdAt:r.created,expiresAt:r.expires}));
  function prune(now){ for(const table of ['attempts','short_memory','long_memory']) db.prepare(`DELETE FROM ${table} WHERE expires<=?`).run(now); }
  return Object.freeze({
    saveAttempt(a,x) {
      const result=JSON.stringify(x.result);
      const note=JSON.stringify({questionId:x.questionId,correct:x.result.correct,keyword:x.result.keyword,nextAction:x.result.nextAction,evidenceId:x.result.knowledgeEvidence.id});
      db.exec('BEGIN IMMEDIATE');
      try {
        prune(x.createdAt);
        db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?,?)').run(x.id,...scope(a),a.sessionId,x.questionId,result,x.createdAt,x.longUntil);
        db.prepare('INSERT INTO short_memory VALUES(?,?,?,?,?,?,?,?)').run(x.id,...scope(a),a.sessionId,note,x.createdAt,x.shortUntil);
        db.prepare('INSERT INTO long_memory VALUES(?,?,?,?,?,?,?)').run(x.id,...scope(a),note,x.createdAt,x.longUntil);
        db.exec('COMMIT');
      } catch(e){db.exec('ROLLBACK');throw e;}
    },
    latestAttempt(a,id,now) {prune(now);const row=db.prepare('SELECT result FROM attempts WHERE tenant=? AND subject=? AND role=? AND question=? AND expires>? ORDER BY created DESC,rowid DESC LIMIT 1').get(...scope(a),id,now);return row?JSON.parse(row.result):null;},
    list(a,now){prune(now);return {short:read('SELECT payload,created,expires FROM short_memory WHERE tenant=? AND subject=? AND role=? AND session=? AND expires>? ORDER BY created DESC LIMIT 20',[...scope(a),a.sessionId,now]),long:read('SELECT payload,created,expires FROM long_memory WHERE tenant=? AND subject=? AND role=? AND expires>? ORDER BY created DESC LIMIT 100',[...scope(a),now])};},
    clear(a){db.exec('BEGIN IMMEDIATE');try{for(const t of ['attempts','short_memory','long_memory'])db.prepare(`DELETE FROM ${t} WHERE tenant=? AND subject=? AND role=?`).run(...scope(a));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}},
    close(){db.close();}
  });
}
