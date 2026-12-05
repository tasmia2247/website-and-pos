import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type QueryParam = string | number | null | boolean | Buffer;

let sqliteDb: Database.Database | null = null;

function openSqlite(): Database.Database {
  if (sqliteDb) return sqliteDb;
  const p = path.resolve(__dirname, '../../', env.SQLITE_PATH);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const dbi = new Database(p);
  dbi.pragma('journal_mode = WAL');
  dbi.pragma('foreign_keys = ON');
  sqliteDb = dbi;
  return dbi;
}

// Simple DB abstraction. Postgres support is stubbed out for later; sqlite
// is the default for a zero-install dev experience.
export const db = {
  all<T = unknown>(sql: string, params: QueryParam[] = []): T[] {
    return openSqlite().prepare(sql).all(...params) as T[];
  },
  get<T = unknown>(sql: string, params: QueryParam[] = []): T | undefined {
    return openSqlite().prepare(sql).get(...params) as T | undefined;
  },
  run(sql: string, params: QueryParam[] = []): Database.RunResult {
    return openSqlite().prepare(sql).run(...params);
  },
  exec(sql: string): void {
    openSqlite().exec(sql);
  },
  transaction<T>(fn: () => T): T {
    return openSqlite().transaction(fn)();
  },
  raw(): Database.Database {
    return openSqlite();
  },
};
