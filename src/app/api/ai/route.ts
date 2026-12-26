import { NextRequest, NextResponse } from 'next/server';
import { runVaultAi } from '@/lib/gemini';
import { aiRequestSchema } from '@/lib/validation';
import { getVaultSnapshot, recordAiActivity } from '@/lib/vault-store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = aiRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid AI request.' },
        { status: 400 }
      );
    }

    const snapshot = getVaultSnapshot();
    const selectedNotes =
      parsed.data.noteIds && parsed.data.noteIds.length > 0
        ? snapshot.notes.filter((n) => parsed.data.noteIds!.includes(n.id))
        : snapshot.notes.filter((n) => !n.isArchived);

    const result = await runVaultAi({
      mode: parsed.data.mode,
      prompt: parsed.data.prompt,
      notes: selectedNotes,
      categories: snapshot.categories,
      tags: snapshot.tags,
      projects: snapshot.projects,
      tone: snapshot.user.aiTone,
      includeContext: snapshot.user.aiIncludeContext,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    recordAiActivity(
      `Ran AI ${parsed.data.mode.replace('_', ' ')} across ${selectedNotes.length} saved note${
        selectedNotes.length === 1 ? '' : 's'
      }.`
    );

    return NextResponse.json({
      text: result.text,
      referencedNoteIds: result.referencedNoteIds,
      structured: result.structured,
      snapshot: getVaultSnapshot(),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
