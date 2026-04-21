import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { questions } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export async function POST(req: NextRequest) {
  const { questionnaireId, type, content, options, required, position, conditions } = await req.json();
  
  const id = nanoid(10);
  const now = Date.now();
  
  await db.insert(questions).values({
    id,
    questionnaireId,
    type,
    content,
    options: options ? JSON.stringify(options) : null,
    required: required ? 1 : 0,
    position,
    conditions: conditions ? JSON.stringify(conditions) : null,
    createdAt: now,
  });
  
  return NextResponse.json({ id, questionnaireId, type, content, options, required, position, conditions });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const questionnaireId = url.searchParams.get('questionnaireId');
  
  if (questionnaireId) {
    const questionsList = await db.select().from(questions)
      .where(eq(questions.questionnaireId, questionnaireId))
      .orderBy(questions.position)
      .all();
    
    return NextResponse.json(questionsList.map(q => ({
      ...q,
      options: q.options ? JSON.parse(q.options) : null,
      conditions: q.conditions ? JSON.parse(q.conditions) : null,
      required: q.required === 1,
    })));
  }
  
  return NextResponse.json({ error: 'Questionnaire ID required' }, { status: 400 });
}

export async function PUT(req: NextRequest) {
  const { id, type, content, options, required, position, conditions } = await req.json();
  
  await db.update(questions).set({
    type,
    content,
    options: options ? JSON.stringify(options) : null,
    required: required ? 1 : 0,
    position,
    conditions: conditions ? JSON.stringify(conditions) : null,
  }).where(eq(questions.id, id));
  
  return NextResponse.json({ id, type, content, options, required, position, conditions });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  
  if (id) {
    await db.delete(questions).where(eq(questions.id, id));
    return NextResponse.json({ success: true });
  }
  
  return NextResponse.json({ error: 'ID required' }, { status: 400 });
}
