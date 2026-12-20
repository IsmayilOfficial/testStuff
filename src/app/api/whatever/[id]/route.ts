import { NextRequest, NextResponse } from 'next/server';
import { getNoteById } from '@/lib/vault-store';
import { escapeXml } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  const item = Number.isInteger(numericId) ? getNoteById(numericId) : undefined;

  if (!item) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const serialized = {
    body: item.body,
    created_at: item.createdAt,
    id: item.id,
    resource_uri: `/api/whatever/${item.id}/`,
    title: item.title,
  };

  const format = request.nextUrl.searchParams.get('format');
  const accept = request.headers.get('accept') ?? '';
  if (format === 'xml' || (!format && accept.includes('application/xml'))) {
    const xml = `<?xml version='1.0' encoding='utf-8'?><object><body>${escapeXml(
      serialized.body
    )}</body><created_at>${escapeXml(
      serialized.created_at
    )}</created_at><id type="integer">${serialized.id}</id><resource_uri>${escapeXml(
      serialized.resource_uri
    )}</resource_uri><title>${escapeXml(serialized.title)}</title></object>`;
    return new NextResponse(xml, {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    });
  }

  return NextResponse.json(serialized);
}
