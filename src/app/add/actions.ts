'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createNote } from '@/lib/vault-store';

export interface AddFormState {
  error?: string;
}

export async function createWhateverAction(
  _prevState: AddFormState,
  formData: FormData
): Promise<AddFormState> {
  const title = String(formData.get('title') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();

  if (!title || !body) {
    return { error: 'Both title and body are required.' };
  }
  if (title.length > 200) {
    return { error: 'Title must be 200 characters or fewer.' };
  }

  createNote({ title, body, type: 'note' });
  revalidatePath('/');
  redirect('/');
}
