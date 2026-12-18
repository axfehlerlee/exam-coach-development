const sessionSeconds = 30 * 86400;
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

async function hash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return hex(new Uint8Array(digest));
}

export function createSessionRepository(db) {
  return {
    async resolve(owner, token) {
      if (!/^[0-9a-f]{64}$/.test(token ?? "")) return null;
      const digest = await hash(token);
      const stored = await db.prepare(
        "SELECT token_hash FROM role_study_sessions WHERE owner = ? AND token_hash = ? AND expires_at > ?"
      ).bind(owner, digest, Date.now()).first();
      return stored?.token_hash ?? null;
    },
    async issue(owner, previousDigest = null) {
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const digest = await hash(token);
      const now = Date.now();
      const statements = [
        db.prepare("DELETE FROM role_study_sessions WHERE expires_at <= ?").bind(now),
        db.prepare("INSERT INTO role_study_sessions (token_hash,owner,expires_at) VALUES (?,?,?)")
          .bind(digest, owner, now + sessionSeconds * 1000),
      ];
      if (previousDigest) statements.push(db.prepare(
        "DELETE FROM role_study_sessions WHERE owner = ? AND token_hash = ?"
      ).bind(owner, previousDigest));
      await db.batch(statements);
      return { token, digest, maxAge: sessionSeconds };
    },
  };
}
