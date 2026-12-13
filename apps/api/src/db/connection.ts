import Database from "better-sqlite3";
import { SYSTEM_ACCOUNT_NUMBER, SYSTEM_BRANCH_CODE } from "@bank/shared/constants";
import { SCHEMA } from "./schema.js";

export type Db = Database.Database;

// Opens (or creates) the database, creates the tables and makes sure the system account exists.
// Pass ":memory:" in tests to get a fresh empty database.
export function createDb(path: string): Db {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  db.prepare(
    `INSERT OR IGNORE INTO accounts (user_id, branch_code, account_number, balance_yen, is_system)
     VALUES (NULL, ?, ?, 0, 1)`,
  ).run(SYSTEM_BRANCH_CODE, SYSTEM_ACCOUNT_NUMBER);
  return db;
}
