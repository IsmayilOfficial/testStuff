import { NextRequest, NextResponse } from 'next/server';
import { createProject, getVaultSnapshot } from '@/lib/vault-store';
import { createProjectSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ projects: getVaultSnapshot().projects });
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = createProjectSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid project payload.' },
        { status: 400 }
      );
    }
    const project = createProject(parsed.data);
    return NextResponse.json({ project, snapshot: getVaultSnapshot() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
