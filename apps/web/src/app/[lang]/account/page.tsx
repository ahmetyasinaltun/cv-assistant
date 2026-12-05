// Account page route: the signed-in user's details and deleting the account.

import type { Metadata } from "next";
import { Suspense } from "react";

import { AccountPage } from "@/features/account/AccountPage";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).meta.titles.account };
}

export default function AccountRoute() {
  return (
    <Suspense fallback={<main id="main" aria-busy="true" className="min-h-[60vh]" />}>
      <AccountPage />
    </Suspense>
  );
}
