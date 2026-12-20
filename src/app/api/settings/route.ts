import { NextRequest, NextResponse } from 'next/server';
import { getVaultSnapshot, updateUserSettings } from '@/lib/vault-store';
import { updateSettingsSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ user: getVaultSnapshot().user });
}

export async function PATCH(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = updateSettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid settings update.' },
        { status: 400 }
      );
    }
    const user = updateUserSettings(parsed.data);
    return NextResponse.json({ user, snapshot: getVaultSnapshot() });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
