import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, primaryKey, check, index } from "drizzle-orm/sqlite-core";

export const memory = sqliteTable("role_memory", {
  owner: text("owner").notNull(),
  kind: text("kind").notNull(),
  sessionKey: text("session_key").notNull(),
  id: text("id").notNull(),
  text: text("text").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at"),
}, row => [
  primaryKey({columns:[row.owner,row.kind,row.sessionKey,row.id]}),
  check("owner_bounds", sql`length(${row.owner}) BETWEEN 1 AND 256`),
  check("kind_values", sql`${row.kind} IN ('short', 'long')`),
  check("id_bounds", sql`length(${row.id}) BETWEEN 1 AND 128`),
  check("text_bounds", sql`length(${row.text}) BETWEEN 1 AND 2000`),
  check("valid_retention", sql`(${row.kind} = 'short' AND length(${row.sessionKey}) BETWEEN 1 AND 256 AND ${row.expiresAt} IS NOT NULL AND ${row.expiresAt} > ${row.createdAt}) OR (${row.kind} = 'long' AND ${row.sessionKey} = '' AND ${row.expiresAt} IS NULL)`),
  index("role_memory_scope_order").on(row.owner,row.kind,row.sessionKey,sql`${row.createdAt} DESC`),
  index("role_memory_expiry").on(row.expiresAt).where(sql`${row.expiresAt} IS NOT NULL`),
]);

export const sessions = sqliteTable("role_study_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  owner: text("owner").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, row => [index("role_study_sessions_expiry").on(row.expiresAt)]);

export const attempts = sqliteTable("role_attempts", {
  retries: text("retries"),
  owner: text("owner").notNull(),
  id: text("id").notNull(),
  value: text("value").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, row => [
  primaryKey({columns:[row.owner,row.id]}),
  index("role_attempts_owner").on(row.owner,row.createdAt),
  index("role_attempts_expiry").on(row.expiresAt),
]);

export const packs = sqliteTable("role_question_sets", {
  version: text("version").notNull(),
  subject: text("subject").notNull(),
  setNo: integer("set_no").notNull(),
  items: text("items").notNull(),
}, row => [primaryKey({columns:[row.version,row.subject,row.setNo]})]);

export const drafts = sqliteTable("role_practice_drafts", {
  owner: text("owner").notNull(),
  id: text("id").notNull(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, row => [
  primaryKey({columns:[row.owner,row.id]}),
  index("role_drafts_expiry").on(row.expiresAt),
]);
