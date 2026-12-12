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
    <form action={formAction}>
      {state.error ? (
        <ul className="errorlist">
          <li>{state.error}</li>
        </ul>
      ) : null}
      <ul>
        <li>
          <label htmlFor="id_title">Title:</label>
          <input
            id="id_title"
            maxLength={200}
            name="title"
            type="text"
            required
          />
        </li>
        <li>
          <label htmlFor="id_body">Body:</label>
          <textarea
            cols={40}
            id="id_body"
            name="body"
            rows={10}
            required
          />
        </li>
      </ul>

      <input
        id="submit"
        type="submit"
        name="submit"
        value={isPending ? 'Creating...' : 'Create Whatever'}
        disabled={isPending}
      />
    </form>
  );
}
