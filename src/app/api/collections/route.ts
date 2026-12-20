import { NextRequest, NextResponse } from 'next/server';
import { createCollection, getVaultSnapshot } from '@/lib/vault-store';
import { createCollectionSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ collections: getVaultSnapshot().collections });
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = createCollectionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid collection payload.' },
        { status: 400 }
      );
    }
    const collection = createCollection(parsed.data);
    return NextResponse.json({ collection, snapshot: getVaultSnapshot() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
