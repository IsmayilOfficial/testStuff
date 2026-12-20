'use client';

import { useActionState } from 'react';
import { createWhateverAction, type AddFormState } from './actions';

const initialState: AddFormState = {};

export function AddForm() {
  const [state, formAction, isPending] = useActionState(
    createWhateverAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <p className="text-xs text-red-500" role="alert">
          {state.error}
        </p>
      ) : null}

      <div>
        <label
          htmlFor="id_title"
          className="block text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2] mb-1.5"
        >
          Title
        </label>
        <input
          id="id_title"
          maxLength={200}
          name="title"
          type="text"
          required
          placeholder="Entry title"
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40"
        />
      </div>

      <div>
        <label
          htmlFor="id_body"
          className="block text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2] mb-1.5"
        >
          Body
        </label>
        <textarea
          cols={40}
          id="id_body"
          name="body"
          rows={8}
          required
          placeholder="Write your note content…"
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          id="submit"
          type="submit"
          name="submit"
          disabled={isPending}
          className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white disabled:opacity-60 transition-colors"
        >
          {isPending ? 'Saving…' : 'Create Entry'}
        </button>
      </div>
    </form>
  );
}
