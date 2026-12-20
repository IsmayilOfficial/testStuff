import { NextRequest, NextResponse } from 'next/server';
import { createCategory, getVaultSnapshot } from '@/lib/vault-store';
import { createCategorySchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ categories: getVaultSnapshot().categories });
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = createCategorySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid category payload.' },
        { status: 400 }
      );
    }
    const category = createCategory(parsed.data);
    return NextResponse.json({ category, snapshot: getVaultSnapshot() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
