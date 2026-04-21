import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { responses } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export async function POST(req: NextRequest) {
  const { questionnaireId, answers } = await req.json();
  const respondentIp = req.headers.get('x-forwarded-for') || req.ip;
  
  const id = nanoid(10);
  const now = Date.now();
  
  await db.insert(responses).values({
    id,
    questionnaireId,
    answers: JSON.stringify(answers),
    respondentIp,
    submittedAt: now,
  });
  
  return NextResponse.json({ id, success: true });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const questionnaireId = url.searchParams.get('questionnaireId');
  
  if (questionnaireId) {
    const responsesList = await db.select().from(responses)
      .where(eq(responses.questionnaireId, questionnaireId))
      .all();
    
    return NextResponse.json(responsesList.map(r => ({
      ...r,
      answers: JSON.parse(r.answers),
    })));
  }
  
  return NextResponse.json({ error: 'Questionnaire ID required' }, { status: 400 });
}
