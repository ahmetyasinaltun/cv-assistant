// Shown once after an account is deleted: says so and leads back to the home page. The session is already gone.

import type { Metadata } from "next";
import Link from "next/link";

import { primaryButtonClass } from "@/components/button-styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).meta.titles.accountDeleted };
}

export default async function AccountDeletedPage() {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const labels = dictionary.account.deleted;

  return (
    <main id="main" className="mx-auto max-w-[1280px] px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <section className="max-w-[760px] rounded-card border border-rule bg-paper px-6 py-8 shadow-sheet sm:px-8">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{labels.title}</h1>
        <p className="mt-2 max-w-[60ch] text-ink-soft">{labels.body}</p>
        <Link href={`/${locale}`} className={`${primaryButtonClass} mt-6`}>
          {labels.home}
        </Link>
      </section>
    </main>
  );
}
