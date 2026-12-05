"use server";

// Server Action of the analyses list: deletes one analysis through the API with the session token.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { defaultLocale, isLocale } from "@/i18n/config";
import { deleteAnalysis } from "@/lib/api/backend";
import { ApiError } from "@/lib/api/client";

export async function deleteAnalysisFromList(localeValue: string, analysisId: string): Promise<{ ok: boolean }> {
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  try {
    await deleteAnalysis(analysisId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/analyses`)}`);
    }
    // Already gone (deleted in another tab): the list refreshes without it, which is what the user asked for.
    const alreadyGone = error instanceof ApiError && error.status === 404;
    if (!alreadyGone) return { ok: false };
  }
  revalidatePath(`/${locale}/analyses`);
  return { ok: true };
}
