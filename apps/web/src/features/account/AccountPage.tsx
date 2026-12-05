// Account page: the signed-in user's details and the way to delete the account with all its data.

import Link from "next/link";

import { BandPage } from "@/components/BandPage";
import { inlineLinkClass } from "@/components/form/field-styles";
import { needsVerification } from "@/features/auth/verification-model";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/current-user";

import { DeleteAccountForm } from "./DeleteAccountForm";

const cardClass = "rounded-card border border-rule bg-paper px-5 py-6 shadow-sheet sm:px-8 sm:py-7";

export async function AccountPage() {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const user = await requireUser(locale, `/${locale}/account`);
  const labels = dictionary.account;
  const unverified = needsVerification(user);

  return (
    <BandPage width="narrow" title={labels.title} meta={labels.meta}>
      <div className="grid gap-6">
        <section aria-labelledby="details-title" className={cardClass}>
          <h2 id="details-title" className="text-[21px] leading-tight font-bold tracking-[-0.015em]">
            {labels.details.title}
          </h2>
          <dl className="mt-4 divide-y divide-rule border-y border-rule text-[15px]">
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
              <dt className="text-mute">{labels.details.name}</dt>
              <dd translate="no" className="font-medium break-words text-ink">
                {user.full_name}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
              <dt className="text-mute">{labels.details.email}</dt>
              <dd className="flex min-w-0 flex-col items-end gap-1">
                <span translate="no" className="font-medium break-all text-ink">
                  {user.email}
                </span>
                {/* Plain words: green and amber marks are kept for how a CV meets a requirement. */}
                <span className="text-[14px] text-ink-soft">
                  {unverified ? labels.details.notVerified : labels.details.verified}
                  {unverified && (
                    <>
                      {" · "}
                      <Link
                        href={`/${locale}/verify-email?next=${encodeURIComponent(`/${locale}/account`)}`}
                        className={inlineLinkClass}
                      >
                        {labels.details.verifyLink}
                      </Link>
                    </>
                  )}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="delete-title" className={cardClass}>
          <h2 id="delete-title" className="text-[21px] leading-tight font-bold tracking-[-0.015em]">
            {labels.delete.title}
          </h2>
          <p className="mt-2 max-w-[60ch] text-ink-soft">{labels.delete.body}</p>
          <DeleteAccountForm locale={locale} labels={labels.delete} />
        </section>
      </div>
    </BandPage>
  );
}
