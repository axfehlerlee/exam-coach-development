import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createSqliteD1 } from './sqlite-d1.mjs';

import { createMemoryService } from '../application.mjs';
import { createD1Repository } from '../d1.mjs';
import { LONG_LIMIT, SHORT_LIMIT, SHORT_LIFETIME_MS } from '../domain.mjs';

const migration = readFileSync(new URL('../hosting/drizzle/0000_role_workspace.sql', import.meta.url), 'utf8');
const start = Date.parse('2026-12-01T00:00:00.000Z');
const alice = { owner: 'alice', session: 's1' };
const otherSession = { owner: 'alice', session: 's2' };
const bob = { owner: 'bob', session: 's1' };

// Exercise the production queries and migration with SQLite. Adapt only the D1
// statement/result protocol, including atomic rollback of the whole batch.
function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(migration);
  let timestamp = start;
  const db = createSqliteD1(sql);
  const service = () => createMemoryService({ repository: createD1Repository(db), now: () => new Date(timestamp) });
  return { service: service(), restart: service, setTime: time => { timestamp = time; }, sql };
}

function record(scope, kind, id, text = id) {
  return { ...scope, kind, id, text };
}

test('short notes stay in one session and long notes follow the authenticated owner', async t => {
  const { service, restart } = fixture(t);
  await service.write(record(alice, 'short', 'same', 'alice session one'));
  await service.write(record(otherSession, 'short', 'same', 'alice session two'));
  const remembered = await service.write(record(alice, 'long', 'same', 'alice long'));
  await service.write(record(bob, 'short', 'same', 'bob session one'));
  await service.write(record(bob, 'long', 'same', 'bob long'));
  assert.deepEqual(remembered, { id: 'same', text: 'alice long', createdAt: new Date(start).toISOString(), expiresAt: null });
  const resumed = await restart().read(otherSession);
  assert.equal(resumed.short[0].text, 'alice session two');
  assert.deepEqual(resumed.long, [remembered]);
  assert.equal((await service.read(bob)).long[0].text, 'bob long');
  assert.deepEqual(await service.read({ owner: 'someone-else', session: 's1' }), { short: [], long: [] });
});

test('server timestamps, newest-first ordering, immutable ids and retries', async t => {
  const { service, setTime } = fixture(t);
  const input = { ...record(alice, 'short', 'retry', '  focus  '), createdAt: '2099', expiresAt: null };
  const first = await service.write(input);
  assert.deepEqual(first, { id: 'retry', text: 'focus', createdAt: new Date(start).toISOString(), expiresAt: new Date(start + SHORT_LIFETIME_MS).toISOString() });
  setTime(start + 1000);
  assert.deepEqual(await service.write(input), first);
  await assert.rejects(service.write({ ...input, text: 'changed' }), { code: 'id_conflict', status: 409 });
  await service.write(record(alice, 'short', 'later'));
  await service.write(record(alice, 'short', 'same-millisecond'));
  assert.deepEqual((await service.read(alice)).short.map(note => note.id), ['same-millisecond', 'later', 'retry']);
});

test('reads exclude and physically delete expired short notes at the exact deadline', async t => {
  const { service, setTime, sql } = fixture(t);
  await service.write(record(alice, 'short', 'expired'));
  await service.write(record(alice, 'long', 'keep'));
  setTime(start + SHORT_LIFETIME_MS - 1);
  assert.equal((await service.read(alice)).short.length, 1);
  setTime(start + SHORT_LIFETIME_MS);
  const entries = await service.read(alice);
  assert.deepEqual(entries.short, []);
  assert.deepEqual(entries.long.map(note => note.id), ['keep']);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM role_memory WHERE kind = 'short'").get().n, 0);
  await service.write(record(bob, 'short', 'another'));
  setTime(start + SHORT_LIFETIME_MS * 2);
  assert.equal(await service.purgeExpired(), 1);
  assert.equal(await service.purgeExpired(), 0);
});

test('deletions scope short ids by session, long ids by account and tolerate a retry', async t => {
  const { service } = fixture(t);
  const ephemeral = record(alice, 'short', 'x');
  const persistent = record(alice, 'long', 'x');
  await service.write(ephemeral);
  await service.write(persistent);
  assert.equal(await service.remove({ ...ephemeral, ...otherSession }), false);
  assert.equal(await service.remove({ ...persistent, ...bob }), false);
  assert.equal((await service.read(alice)).short.length, 1);
  assert.equal(await service.remove({ ...persistent, ...otherSession }), true);
  assert.equal(await service.remove(persistent), false);
  assert.equal(await service.remove(ephemeral), true);
  assert.deepEqual(await service.read(alice), { short: [], long: [] });
});

test('rolling short quota spans sessions; long quota preserves saved entries and permits retries', async t => {
  const { service } = fixture(t);
  await service.write(record(bob, 'short', 'keep'));
  await service.write(record(otherSession, 'short', 'old'));
  for (let i = 0; i < SHORT_LIMIT; i++) await service.write(record(alice, 'short', 's' + i));
  assert.deepEqual((await service.read(otherSession)).short, []);
  assert.equal((await service.read(alice)).short.length, SHORT_LIMIT);
  assert.equal((await service.read(bob)).short.length, 1);
  for (let i = 0; i < LONG_LIMIT; i++) await service.write(record(alice, 'long', 'L' + i));
  assert.equal((await service.write(record(otherSession, 'long', 'L0'))).id, 'L0');
  await assert.rejects(service.write(record(alice, 'long', 'max')), { code: 'memory_full', status: 409 });
  await service.remove(record(otherSession, 'long', 'L0'));
  assert.equal((await service.write(record(alice, 'long', 'max'))).id, 'max');
  assert.equal((await service.write(record(bob, 'long', 'max'))).id, 'max');
});

test('validates boundaries before storage and accepts 2,000 Unicode characters', async t => {
  const { service } = fixture(t);
  const input = record(alice, 'long', 'id');
  for (const patch of [{ session: '' }, { owner: ' ' }, { kind: 'other' }, { id: '../id' }, { text: ' ' }, { text: 'a\0b' }, { text: '📝'.repeat(2001) }]) {
    await assert.rejects(service.write({ ...input, ...patch }), { status: 400 });
  }
  assert.deepEqual(await service.read(alice), { short: [], long: [] });
  assert.equal((await service.write({ ...input, text: '📝'.repeat(2000) })).text.length, 4000);
});

test('application depends only on its repository port and server clock', async () => {
  let saved;
  const service = createMemoryService({
    now: () => new Date(start),
    repository: {
      async insert(entry, limit) {
        assert.equal(limit, LONG_LIMIT);
        saved = entry;
        return entry;
      },
    },
  });
  await service.write(record(alice, 'long', 'math', 'review'));
  assert.deepEqual(saved, { owner: 'alice', session: '', kind: 'long', id: 'math', text: 'review', createdAt: start, expiresAt: null });
  await assert.rejects(service.read(null), { code: 'invalid_scope', status: 400 });
});
