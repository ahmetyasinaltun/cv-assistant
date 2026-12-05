"use server";

// Server Actions of the account: the language switch saves a signed-in user's choice on the account, so signing in
// on another device or in the mobile app opens in the same language (signed-out visitors keep only the cookie),
// and the account page deletes the account, then ends the session.

import { redirect } from "next/navigation";

import { defaultLocale, isLocale } from "@/i18n/config";
import { deleteAccount, updatePreferredLanguage } from "@/lib/api/backend";
import { ApiError } from "@/lib/api/client";
import { clearSession, getSessionToken } from "@/lib/auth/session";

import { deleteAccountErrorKey, type DeleteAccountState } from "./account-model";

export async function saveLanguagePreference(localeValue: string): Promise<void> {
  if (!isLocale(localeValue) || !(await getSessionToken())) return;
  try {
    await updatePreferredLanguage(localeValue);
  } catch (error) {
    // The switch itself already happened through the URL. An expired session just skips the save;
    // anything else is logged, because the next sign-in would open in the old language.
    if (!(error instanceof ApiError && error.status === 401)) {
      console.error("Saving the language preference failed", error);
    }
  }
}

export async function deleteAccountAction(
  _previous: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  const localeValue = formData.get("locale");
  const locale = typeof localeValue === "string" && isLocale(localeValue) ? localeValue : defaultLocale;
  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) return { error: "passwordMissing" };

  try {
    await deleteAccount(password);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/account`)}`);
    }
    return { error: deleteAccountErrorKey(error) };
  }
  // The token now names an account that no longer exists, so the cookie goes too.
  await clearSession();
  redirect(`/${locale}/account/deleted`);
}
