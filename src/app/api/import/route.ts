import { NextRequest, NextResponse } from 'next/server';
import { getVaultSnapshot, importVaultData } from '@/lib/vault-store';
import { importVaultSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: 'Backup file exceeds the 5 MB size limit.' },
        { status: 413 }
      );
    }

    const rawText = await request.text();
    if (rawText.length > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: 'Backup file exceeds the 5 MB size limit.' },
        { status: 413 }
      );
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: 'Uploaded file is not valid JSON.' }, { status: 400 });
    }

    const parsed = importVaultSchema.safeParse(rawJson);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue
            ? `Invalid backup schema at ${firstIssue.path.join('.') || 'root'}: ${firstIssue.message}`
            : 'Invalid backup JSON structure.',
        },
        { status: 400 }
      );
    }

    const summary = importVaultData(parsed.data.mode, parsed.data.data);
    return NextResponse.json({ summary, snapshot: getVaultSnapshot() }, { status: 200 });
  } catch (error) {
    console.error('Vault import failed:', error);
    return NextResponse.json({ error: 'Unable to import backup data.' }, { status: 500 });
  }
}
