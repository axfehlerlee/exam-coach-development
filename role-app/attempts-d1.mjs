const fields = "id, value, created_at AS createdAt";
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
    async remove(owner, id) {
      await statement("DELETE FROM role_attempts WHERE owner = ? AND id = ?", owner, id).run();
    },
  };
}
