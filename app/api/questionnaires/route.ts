import { NextRequest, NextResponse } from 'next/server';
import { db, initDb } from '@/lib/db';
import { questionnaires } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

initDb();

export async function POST(req: NextRequest) {
  const { title, description, settings } = await req.json();
  
  const id = nanoid(10);
  const now = Date.now();
  
  await db.insert(questionnaires).values({
    id,
    title,
    description,
    settings: JSON.stringify(settings),
    createdAt: now,
    updatedAt: now,
  });
  
  return NextResponse.json({ id, title, description, settings });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  
  if (id) {
    const questionnaire = await db.select().from(questionnaires).where(eq(questionnaires.id, id)).get();
    if (questionnaire) {
      return NextResponse.json({
        ...questionnaire,
        settings: JSON.parse(questionnaire.settings),
      });
    }
    return NextResponse.json({ error: 'Questionnaire not found' }, { status: 404 });
  }
  
  const allQuestionnaires = await db.select().from(questionnaires).all();
  return NextResponse.json(allQuestionnaires.map(q => ({
    ...q,
    settings: JSON.parse(q.settings),
  })));
}

export async function PUT(req: NextRequest) {
  const { id, title, description, settings } = await req.json();
  
  await db.update(questionnaires).set({
    title,
    description,
    settings: JSON.stringify(settings),
    updatedAt: Date.now(),
  }).where(eq(questionnaires.id, id));
  
  return NextResponse.json({ id, title, description, settings });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  
  if (id) {
    await db.delete(questionnaires).where(eq(questionnaires.id, id));
    return NextResponse.json({ success: true });
  }
  
  return NextResponse.json({ error: 'ID required' }, { status: 400 });
}
