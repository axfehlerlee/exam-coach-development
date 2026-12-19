const fields = "id, value, retries, created_at AS createdAt";
export function createAttemptRepository(db) {
  const statement = (sql, ...args) => db.prepare(sql).bind(...args);
  const prune = now => statement("DELETE FROM role_attempts WHERE expires_at <= ?", now);
  return {
    async insert(entry, limit) {
      const { owner, id, value, createdAt, expiresAt } = entry;
      const [, , selected] = await db.batch([
        prune(createdAt),
        statement("INSERT INTO role_attempts (owner,id,value,created_at,expires_at) VALUES (?,?,?,?,?) ON CONFLICT(owner,id) DO NOTHING",
          owner, id, value, createdAt, expiresAt),
        statement(`SELECT ${fields} FROM role_attempts WHERE owner = ? AND id = ?`, owner, id),
        statement("DELETE FROM role_attempts WHERE rowid IN (SELECT rowid FROM role_attempts WHERE owner = ? ORDER BY rowid DESC LIMIT -1 OFFSET ?)", owner, limit),
        statement('DELETE FROM role_practice_drafts WHERE owner=? AND id=? AND EXISTS (SELECT 1 FROM role_attempts WHERE owner=? AND id=? AND value=?)',owner,id,owner,id,value),
      ]);
      return selected.results[0] ?? null;
    },
    async find(owner, id, now) {
      const [, selected] = await db.batch([prune(now), statement(`SELECT ${fields} FROM role_attempts WHERE owner = ? AND id = ? AND expires_at > ?`, owner, id, now)]);
      return selected.results[0] ?? null;
    },
    async list(owner, now) {
      const [, rows] = await db.batch([prune(now), statement(`SELECT ${fields} FROM role_attempts WHERE owner = ? ORDER BY created_at DESC,rowid DESC LIMIT 100`, owner)]);
      return rows.results;
    },
    async retry(owner,id,patch,now) {
      const r=await statement("UPDATE role_attempts SET retries=json_patch(COALESCE(retries,'{}'),?) WHERE owner=? AND id=? AND expires_at>?",JSON.stringify(patch),owner,id,now).run();
      return r.meta.changes===1;
    },
    async saveDraft(owner,draft,at,expires) {
      const id=draft.attemptId;
      const [,write]=await db.batch([
        statement('DELETE FROM role_practice_drafts WHERE expires_at<=?',at),
        statement(`INSERT INTO role_practice_drafts(owner,id,value,updated_at,expires_at)
          SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM role_attempts WHERE owner=? AND id=?)
          ON CONFLICT(owner,id) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,expires_at=excluded.expires_at`,
          owner,id,JSON.stringify(draft),at,expires,owner,id),
        statement('DELETE FROM role_practice_drafts WHERE owner=? AND rowid IN (SELECT rowid FROM role_practice_drafts WHERE owner=? ORDER BY updated_at DESC,rowid DESC LIMIT -1 OFFSET 9)',owner,owner),
      ]);
      return write.meta.changes===1;
    },
    async drafts(owner,now) {
      const [,rows]=await db.batch([statement('DELETE FROM role_practice_drafts WHERE expires_at<=?',now),
        statement('SELECT value,updated_at AS updatedAt FROM role_practice_drafts WHERE owner=? ORDER BY updated_at DESC,rowid DESC LIMIT 9',owner)]);
      return rows.results;
    },
    async dropDraft(owner,id) {
      await statement('DELETE FROM role_practice_drafts WHERE owner=? AND id=?',owner,id).run();
    },
    async remove(owner, id) {
      await statement("DELETE FROM role_attempts WHERE owner = ? AND id = ?", owner, id).run();
    },
  };
}
