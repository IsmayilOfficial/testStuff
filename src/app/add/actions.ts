'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createWhatever } from '@/lib/store';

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

  createWhatever(title, body);
  revalidatePath('/');
  redirect('/');
}
