import { NextRequest, NextResponse } from 'next/server';
import { createTask, getVaultSnapshot } from '@/lib/vault-store';
import { createTaskSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = createTaskSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid task payload.' },
        { status: 400 }
      );
    }
    const task = createTask(parsed.data);
    if (!task) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }
    return NextResponse.json({ task, snapshot: getVaultSnapshot() }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}
