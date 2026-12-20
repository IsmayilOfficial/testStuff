import { NextResponse } from 'next/server';
import { getVaultSnapshot } from '@/lib/vault-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(getVaultSnapshot());
  } catch (error) {
    console.error('Failed to load vault snapshot:', error);
    return NextResponse.json({ error: 'Unable to load workspace data.' }, { status: 500 });
  }
}
