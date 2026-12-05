// Session-aware parts of the top bar: which sections are offered, and sign-in or the account with sign-out.

import Link from "next/link";

import { primaryButtonClass } from "@/components/button-styles";
import { signOut } from "@/features/auth/actions";
import { needsVerification } from "@/features/auth/verification-model";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { User } from "@/lib/api/types";

import { MainNav } from "./MainNav";
import { VerifyNoticeBar } from "./VerifyNotice";

interface SessionPartProps {
  locale: Locale;
  labels: Dictionary["shell"];
}

const barActionClass =
  "flex h-10 items-center rounded-lg px-3 text-[14px] font-medium whitespace-nowrap text-ink-soft transition-colors duration-150 hover:bg-desk hover:text-ink";

/** The bar must render even when the API is down; pages report that failure themselves. */
async function userOrNull(): Promise<User | null> {
  try {
    return await getCurrentUser();
  } catch {
    return null;
  }
}

/** The two tools, for signed-in users only: a visitor has nothing to open yet, so the bar offers sign-up instead. */
export async function SessionNav({ locale, labels }: SessionPartProps) {
  const user = await userOrNull();
  if (!user) return null;

  const items = [
    { href: "/analyses", excludes: ["/analyses/sample"], label: labels.nav.analyses },
    { href: "/cvs", label: labels.nav.cvs },
  ];
  return <MainNav locale={locale} label={labels.navLabel} items={items} />;
}

/** Shown only while the signed-in account's email address waits for its code. */
export async function VerifyNotice({ locale, labels }: SessionPartProps) {
  const user = await userOrNull();
  if (!user || !needsVerification(user)) return null;
  return <VerifyNoticeBar locale={locale} text={labels.verifyNotice.text} link={labels.verifyNotice.link} />;
}

export async function AccountControls({ locale, labels }: SessionPartProps) {
  const user = await userOrNull();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href={`/${locale}/sign-in`} className={barActionClass}>
          {labels.signIn}
        </Link>
        <Link href={`/${locale}/register`} className={primaryButtonClass}>
          {labels.register}
        </Link>
      </div>
    );
  }

  return (
    <div role="group" aria-label={labels.accountLabel} className="flex items-center gap-1">
      {/* The name opens the account page; below 768px it sits in the menu panel. */}
      <Link
        href={`/${locale}/account`}
        className="flex h-10 max-w-[18ch] items-center rounded-lg px-3 text-[14px] text-mute transition-colors duration-150 hover:bg-desk hover:text-ink"
      >
        <span className="sr-only">{labels.accountLabel}: </span>
        <span translate="no" className="min-w-0 truncate">
          {user.full_name}
        </span>
      </Link>
      <form action={signOut}>
        <input type="hidden" name="locale" value={locale} />
        <button type="submit" className={barActionClass}>
          {labels.signOut}
        </button>
      </form>
    </div>
  );
}
