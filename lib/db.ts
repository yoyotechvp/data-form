import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import * as schema from './schema';

const sqlite = new Database('./data.db');
export const db = drizzle(sqlite, { schema });

export function initDb() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS questionnaires (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      settings TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      questionnaire_id TEXT NOT NULL,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      options TEXT,
      required INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL,
      conditions TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS responses (
      id TEXT PRIMARY KEY,
      questionnaire_id TEXT NOT NULL,
      answers TEXT NOT NULL,
      respondent_ip TEXT,
      submitted_at INTEGER NOT NULL,
      FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id) ON DELETE CASCADE
    )`
  ];

  statements.forEach((stmt) => {
    sqlite.exec(stmt);
  });
}
