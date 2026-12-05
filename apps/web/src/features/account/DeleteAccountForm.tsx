"use client";

// The account page's delete form: the password confirms the request, a wrong one is shown on the field and
// focused, and the other failures appear above the button.

import { useActionState, useEffect } from "react";

import { dangerButtonClass } from "@/components/button-styles";
import { FormAlert } from "@/components/form/FormAlert";
import { TextField } from "@/components/form/TextField";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

import { initialDeleteAccountState, isPasswordError } from "./account-model";
import { deleteAccountAction } from "./actions";

interface DeleteAccountFormProps {
  locale: Locale;
  labels: Dictionary["account"]["delete"];
}

export function DeleteAccountForm({ locale, labels }: DeleteAccountFormProps) {
  const [state, action, pending] = useActionState(deleteAccountAction, initialDeleteAccountState);
  const message = state.error ? labels.errors[state.error] : null;
  const onField = isPasswordError(state.error);

  useEffect(() => {
    if (isPasswordError(state.error)) document.getElementById("delete-password")?.focus();
  }, [state]);

  return (
    <form action={action} className="mt-5 flex max-w-[420px] flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <TextField
        id="delete-password"
        name="password"
        type="password"
        label={labels.passwordLabel}
        autoComplete="current-password"
        required
        error={onField ? message : null}
      />
      <FormAlert message={onField ? null : message} />
      <button type="submit" disabled={pending} className={`${dangerButtonClass} self-start`}>
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
