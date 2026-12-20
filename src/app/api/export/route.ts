import { NextRequest, NextResponse } from 'next/server';
import {
  exportVaultAsMarkdown,
  getVaultSnapshot,
  recordExportActivity,
} from '@/lib/vault-store';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get('format') === 'markdown' ? 'markdown' : 'json';
  recordExportActivity(format);

  if (format === 'markdown') {
    const md = exportVaultAsMarkdown();
    return new NextResponse(md, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="idea-vault-export.md"',
      },
    });
  }

  const snapshot = getVaultSnapshot();
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="idea-vault-export.json"',
    },
  });
}
