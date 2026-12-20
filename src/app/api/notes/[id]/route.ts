import { NextRequest, NextResponse } from 'next/server';
import { deleteNote, getNoteById, getVaultSnapshot, updateNote } from '@/lib/vault-store';
import { updateNoteSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }
  const note = getNoteById(numericId);
  if (!note) {
    return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
  }
  return NextResponse.json({ note });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }

  try {
    const raw = await request.json();
    const parsed = updateNoteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
        { status: 400 }
      );
    }

    const updated = updateNote(numericId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }
    return NextResponse.json({ note: updated, snapshot: getVaultSnapshot() });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }

  const ok = deleteNote(numericId);
  if (!ok) {
    return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, snapshot: getVaultSnapshot() });
}
