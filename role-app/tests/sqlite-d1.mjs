// Use production SQL and transactions; adapt only the D1 response format.
export function createSqliteD1(sql) {
  return {
    prepare(query) {
      const prepared = sql.prepare(query);
      return {
        bind(...args) {
          return {
            first() { return prepared.get(...args) ?? null; },
            all() { return { results: prepared.all(...args) }; },
            run() {
              if (prepared.columns().length) return { results: prepared.all(...args), meta: { changes: 0 } };
              return { results: [], meta: { changes: prepared.run(...args).changes } };
            },
          };
        },
      };
    },
    batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.run());
        sql.exec("COMMIT");
        return results;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
