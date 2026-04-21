import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const questionnaires = sqliteTable('questionnaires', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  settings: text('settings').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(),
  questionnaireId: text('questionnaire_id').notNull(),
  type: text('type').notNull(),
  content: text('content').notNull(),
  options: text('options'),
  required: integer('required').notNull().default(0),
  position: integer('position').notNull(),
  conditions: text('conditions'),
  createdAt: integer('created_at').notNull(),
});

export const responses = sqliteTable('responses', {
  id: text('id').primaryKey(),
  questionnaireId: text('questionnaire_id').notNull(),
  answers: text('answers').notNull(),
  respondentIp: text('respondent_ip'),
  submittedAt: integer('submitted_at').notNull(),
});
