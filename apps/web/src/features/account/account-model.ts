// Rules of the account deletion form: its state, and how an API failure maps to the message the form shows.

import { ApiError, NETWORK_ERROR_STATUS } from "@/lib/api/client";

export type DeleteAccountErrorKey = "passwordMissing" | "wrongPassword" | "tooManyAttempts" | "unavailable" | "generic";

export interface DeleteAccountState {
  error: DeleteAccountErrorKey | null;
}

export const initialDeleteAccountState: DeleteAccountState = { error: null };

/** A wrong password belongs to the field; the other failures are about the request as a whole. */
export function isPasswordError(key: DeleteAccountErrorKey | null): boolean {
  return key === "passwordMissing" || key === "wrongPassword";
}

export function deleteAccountErrorKey(error: unknown): DeleteAccountErrorKey {
  if (!(error instanceof ApiError)) return "generic";
  if (error.code === "wrong_password") return "wrongPassword";
  // Wrong passwords here count towards the same limit as failed sign-ins.
  if (error.status === 429) return "tooManyAttempts";
  if (error.status === NETWORK_ERROR_STATUS || error.status >= 500) return "unavailable";
  return "generic";
}
