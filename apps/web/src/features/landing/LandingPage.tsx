// Introduction page for signed-out visitors: the offer on the teal band, a working sample of the result screen
// overlapping it, what else a report holds, the CV Maker, and a closing call to start.

import Image from "next/image";
import Link from "next/link";

import { onBrandPrimaryButtonClass } from "@/components/button-styles";
import { inlineLinkClass, onBrandLinkClass } from "@/components/form/field-styles";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

import { readDemo } from "./landing-demo";
import { LandingDemo } from "./LandingDemo";
import { LandingReport } from "./LandingReport";

const SOURCE_URL = "https://github.com/ahmetyasinaltun/cv-assistant";
// The sample CV's first page, rendered by the API's own Modern template (A4 at 144 ppi).
const CV_IMAGE_SIZE = { width: 1191, height: 1684 };

interface LandingPageProps {
  locale: Locale;
  dictionary: Dictionary;
}

function Hero({ landing, registerHref, sampleHref }: { landing: Dictionary["landing"]; registerHref: string; sampleHref: string }) {
  return (
    <div className="bg-brand text-on-brand">
      <div className="mx-auto grid max-w-[1280px] gap-9 px-4 pt-9 pb-[108px] sm:px-8 sm:pt-12 sm:pb-[124px] lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 lg:pt-14">
        <div>
          {/* The question and the answer are separate lines, so the question never breaks before its last word. */}
          <h1 className="text-[36px] leading-[1.06] font-bold tracking-[-0.03em] text-balance sm:text-[46px] lg:text-[52px]">
            {landing.title.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.55] text-on-brand-soft sm:text-[18px]">{landing.lead}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href={registerHref} className={onBrandPrimaryButtonClass}>
              {landing.start}
            </Link>
            <Link href={sampleHref} className={`${onBrandLinkClass} text-[15px] font-semibold`}>
              {landing.sampleLink}
            </Link>
          </div>
        </div>
        <section aria-labelledby="steps-title" className="lg:pt-2">
          <h2 id="steps-title" className="sr-only">
            {landing.stepsLabel}
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-1 lg:gap-5">
            {landing.steps.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-7 place-items-center rounded-full border border-white/40 text-[13px] font-semibold tabular-nums"
                >
                  {index + 1}
                </span>
                <p className="text-[15px] leading-[1.45] text-on-brand-soft">
                  <span className="block font-semibold text-on-brand">{step.title}</span>
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function CvMakerSection({ labels, locale }: { labels: Dictionary["landing"]["cvMaker"]; locale: Locale }) {
  return (
    <section
      aria-labelledby="cv-maker-title"
      className="grid items-center gap-10 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16"
    >
      <div>
        <h2 id="cv-maker-title" className="text-[28px] leading-tight font-bold tracking-[-0.02em] sm:text-[32px]">
          {labels.title}
        </h2>
        <p className="mt-3 max-w-[58ch] text-[16px] leading-[1.6] text-ink-soft sm:text-[17px]">{labels.body}</p>
        <ul className="mt-6 max-w-[58ch] border-t border-rule">
          {labels.points.map((point) => (
            <li key={point} className="border-b border-rule py-3 text-[15.5px] font-medium text-ink">
              {point}
            </li>
          ))}
        </ul>
      </div>
      <figure className="relative h-[380px] overflow-hidden rounded-card border border-rule bg-paper shadow-sheet sm:h-[500px]">
        <Image
          src={`/landing/sample-cv-modern-${locale}.png`}
          alt={labels.imageAlt}
          width={CV_IMAGE_SIZE.width}
          height={CV_IMAGE_SIZE.height}
          sizes="(min-width: 1024px) 600px, 100vw"
          className="h-auto w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-paper to-transparent"
        />
      </figure>
    </section>
  );
}

export function LandingPage({ locale, dictionary }: LandingPageProps) {
  const landing = dictionary.landing;
  const demo = readDemo(landing.demo);
  const registerHref = `/${locale}/register`;

  return (
    <>
      <main id="main">
        <Hero landing={landing} registerHref={registerHref} sampleHref={`/${locale}/analyses/sample`} />
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
          <div className="relative -mt-[76px] sm:-mt-[84px]">
            <LandingDemo
              demo={demo}
              labels={{
                label: landing.demo.label,
                context: landing.demo.context,
                hint: landing.demo.hint,
                requirementsTitle: landing.demo.requirementsTitle,
                cvTitle: landing.demo.cvTitle,
                cvMeta: landing.demo.cvMeta,
                supportingLines: dictionary.result.supportingLines,
                status: dictionary.result.status,
                importance: dictionary.result.importance,
              }}
            />
          </div>
          <LandingReport demo={demo} labels={landing.report} resultLabels={dictionary.result} />
          <CvMakerSection labels={landing.cvMaker} locale={locale} />
        </div>
        <section aria-labelledby="close-title" className="mt-24 bg-brand text-on-brand sm:mt-28">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-12 sm:px-8 sm:py-14 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="close-title" className="text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[30px]">
                {landing.close.title}
              </h2>
              <p className="mt-2 text-[16px] text-on-brand-soft">{landing.close.body}</p>
            </div>
            <Link href={registerHref} className={`${onBrandPrimaryButtonClass} self-start md:self-auto`}>
              {landing.start}
            </Link>
          </div>
        </section>
      </main>
      <footer className="bg-paper">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-[14px] text-mute sm:px-8">
          <p>
            <span translate="no" className="font-semibold text-ink">
              {dictionary.shell.product}
            </span>{" "}
            · {landing.footer.tagline}
          </p>
          <a href={SOURCE_URL} className={inlineLinkClass}>
            {landing.footer.source}
          </a>
        </div>
      </footer>
    </>
  );
}
