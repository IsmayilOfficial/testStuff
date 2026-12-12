import { NextRequest, NextResponse } from 'next/server';
import { createWhatever, listWhatever, type WhateverItem } from '@/lib/store';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serializeObject(item: WhateverItem) {
  return {
    body: item.body,
    created_at: item.created_at,
    id: item.id,
    resource_uri: `/api/whatever/${item.id}/`,
    title: item.title,
  };
}

function filterItems(items: WhateverItem[], searchParams: URLSearchParams): WhateverItem[] {
  let result = items;

  const exact = searchParams.get('title') ?? searchParams.get('title__exact');
  if (exact !== null) {
    result = result.filter((item) => item.title === exact);
  }

  const iexact = searchParams.get('title__iexact');
  if (iexact !== null) {
    const lower = iexact.toLowerCase();
    result = result.filter((item) => item.title.toLowerCase() === lower);
  }

  const contains = searchParams.get('title__contains');
  if (contains !== null) {
    result = result.filter((item) => item.title.includes(contains));
  }

  const icontains = searchParams.get('title__icontains');
  if (icontains !== null) {
    const lower = icontains.toLowerCase();
    result = result.filter((item) => item.title.toLowerCase().includes(lower));
  }

  const startswith = searchParams.get('title__startswith');
  if (startswith !== null) {
    result = result.filter((item) => item.title.startsWith(startswith));
  }

  const istartswith = searchParams.get('title__istartswith');
  if (istartswith !== null) {
    const lower = istartswith.toLowerCase();
    result = result.filter((item) => item.title.toLowerCase().startsWith(lower));
  }

  const endswith = searchParams.get('title__endswith');
  if (endswith !== null) {
    result = result.filter((item) => item.title.endsWith(endswith));
  }

  const iendswith = searchParams.get('title__iendswith');
  if (iendswith !== null) {
    const lower = iendswith.toLowerCase();
    result = result.filter((item) => item.title.toLowerCase().endsWith(lower));
  }

  return result;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const filtered = filterItems(listWhatever(), searchParams);

  const rawLimit = Number(searchParams.get('limit') ?? 20);
  const rawOffset = Number(searchParams.get('offset') ?? 0);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 1000) : 20;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

  const pageItems = filtered.slice(offset, offset + limit).map(serializeObject);
  const totalCount = filtered.length;
  const next =
    offset + limit < totalCount
      ? `/api/whatever/?limit=${limit}&offset=${offset + limit}`
      : null;
  const previous =
    offset > 0
      ? `/api/whatever/?limit=${limit}&offset=${Math.max(0, offset - limit)}`
      : null;

  const format = searchParams.get('format');
  const accept = request.headers.get('accept') ?? '';
  if (format === 'xml' || (!format && accept.includes('application/xml'))) {
    const xmlObjects = pageItems
      .map(
        (obj) =>
          `<object><body>${escapeXml(obj.body)}</body><created_at>${escapeXml(
            obj.created_at
          )}</created_at><id type="integer">${obj.id}</id><resource_uri>${escapeXml(
            obj.resource_uri
          )}</resource_uri><title>${escapeXml(obj.title)}</title></object>`
      )
      .join('');
    const xml = `<?xml version='1.0' encoding='utf-8'?><response><meta><limit type="integer">${limit}</limit><next>${
      next ? escapeXml(next) : ''
    }</next><offset type="integer">${offset}</offset><previous>${
      previous ? escapeXml(previous) : ''
    }</previous><total_count type="integer">${totalCount}</total_count></meta><objects type="list">${xmlObjects}</objects></response>`;
    return new NextResponse(xml, {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    });
  }

  return NextResponse.json({
    meta: {
      limit,
      next,
      offset,
      previous,
      total_count: totalCount,
    },
    objects: pageItems,
  });
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
    const body = typeof payload?.body === 'string' ? payload.body.trim() : '';

    if (!title || !body) {
      return NextResponse.json(
        { error: 'Both title and body are required.' },
        { status: 400 }
      );
    }

    const created = createWhatever(title, body);
    return NextResponse.json(serializeObject(created), { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
}
