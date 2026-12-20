import { NextRequest, NextResponse } from 'next/server';
import { createNote, getVaultSnapshot, listAllNotes } from '@/lib/vault-store';
import { createNoteSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const q = (params.get('q') ?? '').trim().toLowerCase();
    const type = params.get('type');
    const categoryId = params.get('categoryId');
    const collectionId = params.get('collectionId');
    const tagId = params.get('tagId');
    const favorite = params.get('favorite');
    const archived = params.get('archived');
    const legacy = params.get('legacy');

    let items = listAllNotes();

    if (q) {
      items = items.filter(
        (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
      );
    }
    if (type && ['note', 'idea', 'link', 'snippet'].includes(type)) {
      items = items.filter((n) => n.type === type);
    }
    if (categoryId) {
      const id = Number(categoryId);
      if (Number.isInteger(id)) items = items.filter((n) => n.categoryId === id);
    }
    if (collectionId) {
      const id = Number(collectionId);
      if (Number.isInteger(id)) items = items.filter((n) => n.collectionId === id);
    }
    if (tagId) {
      const id = Number(tagId);
      if (Number.isInteger(id)) items = items.filter((n) => n.tagIds.includes(id));
    }
    if (favorite === 'true') items = items.filter((n) => n.isFavorite);
    if (archived === 'true') items = items.filter((n) => n.isArchived);
    if (archived === 'false') items = items.filter((n) => !n.isArchived);
    if (legacy === 'true') items = items.filter((n) => n.legacySource);

    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return NextResponse.json({ notes: items, total: items.length });
  } catch (error) {
    console.error('Failed to list notes:', error);
    return NextResponse.json({ error: 'Unable to fetch notes.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = createNoteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid note payload.' },
        { status: 400 }
      );
    }
    const created = createNote(parsed.data);
    return NextResponse.json({ note: created, snapshot: getVaultSnapshot() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
