// "What else is in the report" on the introduction page: the sample's score with the formula behind it, one fix and
// one interview question, drawn like their counterparts on the result screen.

import { StatusMark } from "@/components/StatusMark";
import { scoreSegments } from "@/features/analysis-result/view-model";
import type { Dictionary } from "@/i18n/dictionaries";
import { interpolate } from "@/i18n/format";
import type { MatchStatus } from "@/lib/api/types";

import type { Demo, DemoRequirement } from "./landing-demo";

const SEGMENT_TONE: Record<MatchStatus, string> = {
  matched: "bg-ok-mark",
  partial: "bg-partial-mark",
  missing: "bg-marker-mark",
};

// The line icon the result screen uses for a change to a CV section, on a 16px grid.
const CV_SECTION_ICON = "M4 1.8h5.2L12.5 5v9.2H4z M9 1.8V5.3h3.5";

// The fix and the question both follow up the sample's partly covered deployment requirement.
const FOLLOWED_UP_REQUIREMENT = "deployment";

interface LandingReportProps {
  demo: Demo;
  labels: Dictionary["landing"]["report"];
  resultLabels: Dictionary["result"];
}

/** A requirement named in a fix or question, drawn like the result screen's requirement link but not clickable. */
function RequirementTag({ requirement }: { requirement: DemoRequirement }) {
  return (
    <span className="inline-flex max-w-full items-start gap-1.5 rounded-lg border border-rule bg-desk py-1 pr-2.5 pl-1.5 text-[14px] leading-[1.4] font-medium text-ink">
      <span className="mt-px">
        <StatusMark status={requirement.status} size={16} />
      </span>
      {requirement.text}
    </span>
  );
}

export function LandingReport({ demo, labels, resultLabels }: LandingReportProps) {
  const followedUp =
    demo.requirements.find((requirement) => requirement.id === FOLLOWED_UP_REQUIREMENT) ?? demo.requirements[0];

  return (
    <section aria-labelledby="report-title" className="pt-20 sm:pt-24">
      <h2 id="report-title" className="text-[28px] leading-tight font-bold tracking-[-0.02em] sm:text-[32px]">
        {labels.title}
      </h2>
      <p className="mt-2.5 max-w-[62ch] text-[16px] leading-[1.6] text-ink-soft sm:text-[17px]">{labels.lead}</p>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <article className="rounded-card border border-rule bg-paper p-5 shadow-sheet sm:p-7">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <p className="flex items-baseline gap-1" aria-hidden="true">
              <span className="text-[48px] leading-[0.95] font-bold tracking-[-0.03em] text-accent tabular-nums">
                {labels.score.value}
              </span>
              <span className="text-[20px] font-semibold text-mute">/100</span>
            </p>
            <span className="sr-only">{interpolate(resultLabels.score, { score: labels.score.value })}</span>
            {/* 71 falls in the moderate band of the server's fit levels. */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-partial-tint py-1 pr-3 pl-1.5 text-[15px] font-semibold text-partial">
              <StatusMark status="partial" size={17} />
              {resultLabels.fit.moderate}
            </span>
          </div>
          <h3 className="mt-6 text-[21px] leading-tight font-bold tracking-[-0.015em]">{labels.score.title}</h3>
          <p className="mt-2 max-w-[62ch] text-[16px] leading-[1.6] text-ink-soft">{labels.score.body}</p>
          <div aria-hidden="true" className="mt-6 flex h-3.5 gap-[3px]">
            {scoreSegments(demo.requirements).map((segment) => (
              <span
                key={segment.id}
                style={{ flexGrow: segment.width }}
                className={`basis-0 rounded-[3px] ${SEGMENT_TONE[segment.status]}`}
              />
            ))}
          </div>
          <p className="mt-2 text-[13px] text-mute">{labels.score.barNote}</p>
          <p className="mt-5 border-t border-rule pt-4 text-[15.5px] leading-[1.5] font-medium text-ink tabular-nums">
            {labels.score.sum}
          </p>
        </article>

        <div className="grid gap-5">
          <article className="flex flex-col items-start rounded-card border border-rule bg-paper p-5 shadow-sheet sm:p-6">
            <h3 className="text-[19px] leading-tight font-bold tracking-[-0.01em]">{resultLabels.fixesTitle}</h3>
            <span className="mt-4 rounded-md bg-accent px-2 py-0.5 text-[12.5px] leading-[1.5] font-bold text-white">
              {resultLabels.priority.high}
            </span>
            <p className="mt-2.5 text-[17.5px] leading-[1.4] font-semibold tracking-[-0.005em]">{labels.fix.title}</p>
            <p className="mt-1.5 text-[15.5px] leading-[1.55] text-ink-soft">{labels.fix.body}</p>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-mute">
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                  <path
                    d={CV_SECTION_ICON}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {resultLabels.target.cv_section}
              </span>
              <RequirementTag requirement={followedUp} />
            </div>
          </article>

          <article className="rounded-card border border-rule bg-paper p-5 shadow-sheet sm:p-6">
            <h3 className="text-[19px] leading-tight font-bold tracking-[-0.01em]">{resultLabels.questions.title}</h3>
            <p className="mt-3.5 text-[16.5px] leading-[1.5] font-medium text-ink">{labels.question.text}</p>
            <p className="mt-2 text-[15px] leading-[1.5] text-ink-soft">
              <span className="font-semibold text-ink">{resultLabels.questions.why}: </span>
              {labels.question.why}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-desk-deep px-2 py-0.5 text-[12.5px] leading-[1.5] font-semibold text-ink-soft">
                {resultLabels.questions.category.project}
              </span>
              <RequirementTag requirement={followedUp} />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
