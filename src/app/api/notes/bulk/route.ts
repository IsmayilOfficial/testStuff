import { NextRequest, NextResponse } from 'next/server';
import { bulkUpdateNotes, getVaultSnapshot } from '@/lib/vault-store';
import { bulkNotesSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = bulkNotesSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid bulk action payload.' },
        { status: 400 }
      );
    }

    const result = bulkUpdateNotes(parsed.data);
    return NextResponse.json({
      affected: result.affected,
      action: parsed.data.action,
      snapshot: getVaultSnapshot(),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
