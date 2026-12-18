const columns = 'id, text, created_at AS createdAt, expires_at AS expiresAt';
const keyPredicate = 'owner = ? AND kind = ? AND session_key = ? AND id = ?';

export function createD1Repository(db) {
  const statement = (sql, ...args) => db.prepare(sql).bind(...args);
  const purge = (now) => statement('DELETE FROM role_memory WHERE expires_at <= ?', now);
  const byKey = (sql, key) => statement(sql, key.owner, key.kind, key.session, key.id);
  const list = (owner, kind, session, now) => statement(
    `SELECT ${columns} FROM role_memory
     WHERE owner = ? AND kind = ? AND session_key = ? AND (expires_at IS NULL OR expires_at > ?)
     ORDER BY created_at DESC, rowid DESC`, owner, kind, session, now,
  );

  return {
    async list({ owner, session }, now) {
      const [, short, long] = await db.batch([purge(now), list(owner, 'short', session, now), list(owner, 'long', '', now)]);
      return { short: short.results, long: long.results };
    },

    async insert(entry, limit) {
      const { owner, kind, session, id, text, createdAt, expiresAt } = entry;
      const commands = [
        purge(createdAt),
        statement(
          `INSERT INTO role_memory (owner, kind, session_key, id, text, created_at, expires_at)
           SELECT ?, ?, ?, ?, ?, ?, ?
           WHERE ? = 'short' OR (SELECT count(*) FROM role_memory WHERE owner = ? AND kind = 'long') < ?
           ON CONFLICT(owner, kind, session_key, id) DO NOTHING`,
          owner, kind, session, id, text, createdAt, expiresAt, kind, owner, limit,
        ),
        byKey(`SELECT ${columns} FROM role_memory WHERE ${keyPredicate}`, entry),
      ];
      if (kind === 'short') {
        // Bound total short storage across all sessions of this owner, keeping
        // the last accepted entries even when different requests share a timestamp.
        commands.push(statement(
          `DELETE FROM role_memory WHERE rowid IN (
             SELECT rowid FROM role_memory WHERE owner = ? AND kind = 'short'
             ORDER BY rowid DESC LIMIT -1 OFFSET ?
           )`, owner, limit,
        ));
      }
      const results = await db.batch(commands);
      return results[2].results[0] ?? null;
    },

    async remove(key) {
      const result = await byKey(`DELETE FROM role_memory WHERE ${keyPredicate}`, key).run();
      return result.meta.changes > 0;
    },

    async purgeExpired(now) {
      return (await purge(now).run()).meta.changes;
    },
  };
}
