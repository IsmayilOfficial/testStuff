import { NextRequest, NextResponse } from 'next/server';
import { deleteCollection, getVaultSnapshot, updateCollection } from '@/lib/vault-store';
import { updateCollectionSchema } from '@/lib/validation';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid collection ID.' }, { status: 400 });
  }

  try {
    const raw = await request.json();
    const parsed = updateCollectionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
        { status: 400 }
      );
    }
    const updated = updateCollection(numericId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Collection not found.' }, { status: 404 });
    }
    return NextResponse.json({ collection: updated, snapshot: getVaultSnapshot() });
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
    return NextResponse.json({ error: 'Invalid collection ID.' }, { status: 400 });
  }
  const ok = deleteCollection(numericId);
  if (!ok) {
    return NextResponse.json({ error: 'Collection not found.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, snapshot: getVaultSnapshot() });
}
