import { NextRequest, NextResponse } from 'next/server';
import { deleteTask, getVaultSnapshot, updateTask } from '@/lib/vault-store';
import { updateTaskSchema } from '@/lib/validation';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }
  try {
    const raw = await request.json();
    const parsed = updateTaskSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid task update.' },
        { status: 400 }
      );
    }
    const updated = updateTask(numericId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }
    return NextResponse.json({ task: updated, snapshot: getVaultSnapshot() });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }
  const ok = deleteTask(numericId);
  if (!ok) {
    return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, snapshot: getVaultSnapshot() });
}
