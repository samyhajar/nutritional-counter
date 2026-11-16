/** Shared shape for useActionState results. Kept out of "use server" modules, which may only export async functions. */
export interface ActionState {
  ok: boolean;
  errors?: Record<string, string>;
  message?: string;
}

export const initialActionState: ActionState = { ok: false };
