// Localized home: the introduction page for signed-out visitors. The proxy sends signed-in visitors to their analyses.

import type { Metadata } from "next";

import { LandingPage } from "@/features/landing/LandingPage";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

// The layout's "%s · product" template only reaches child routes, so the home page names the product itself.
export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getDictionary();
  return { title: { absolute: `${meta.title} · ${meta.titles.home}` } };
}

export default async function LocalizedHome() {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  return <LandingPage locale={locale} dictionary={dictionary} />;
}
