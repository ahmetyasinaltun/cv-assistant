"use client";

// Working sample on the introduction page: choosing a requirement shows the CV words that support it, with the
// status marks, pinned note and highlighter of the result screen, on fictional content. As on the result screen,
// wide screens show the CV beside the list and smaller ones open the evidence under the chosen row.

import { useId, useState, type MouseEvent } from "react";

import { SampleNotice } from "@/components/SampleNotice";
import { StatusChip, StatusMark } from "@/components/StatusMark";
import type { TextSegment } from "@/features/analysis-result/view-model";
import type { Importance, MatchStatus } from "@/lib/api/types";

import { citedLines, supportingSegments, type Demo, type DemoRequirement } from "./landing-demo";

const NOTE_TONE: Record<MatchStatus, string> = {
  matched: "bg-ok-tint",
  partial: "bg-partial-tint",
  missing: "bg-marker-tint",
};

const IMPORTANCE_ORDER: Importance[] = ["must_have", "nice_to_have"];

export interface LandingDemoLabels {
  label: string;
  context: string;
  hint: string;
  requirementsTitle: string;
  cvTitle: string;
  cvMeta: string;
  supportingLines: string;
  status: Record<MatchStatus, string>;
  importance: Record<Importance, string>;
}

interface LandingDemoProps {
  demo: Demo;
  labels: LandingDemoLabels;
}

interface HighlightedProps {
  segments: TextSegment[];
  status: MatchStatus;
  /** Remounts the marks on a new selection, so the sweep plays again. */
  selectionKey: string;
  instant: boolean;
}

function Highlighted({ segments, status, selectionKey, instant }: HighlightedProps) {
  return segments.map((segment, index) =>
    segment.highlighted ? (
      <mark
        key={`${selectionKey}-${index}`}
        className="highlight"
        data-tone={status}
        data-instant={instant || undefined}
      >
        {segment.text}
      </mark>
    ) : (
      <span key={index}>{segment.text}</span>
    ),
  );
}

export function LandingDemo({ demo, labels }: LandingDemoProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const [selectedId, setSelectedId] = useState(demo.requirements[0].id);
  // Keyboard selection shows the highlight at once instead of sweeping it in, as on the result screen.
  const [instantHighlight, setInstantHighlight] = useState(false);
  const selected = demo.requirements.find((requirement) => requirement.id === selectedId) ?? demo.requirements[0];

  function select(requirement: DemoRequirement, event: MouseEvent<HTMLButtonElement>) {
    // A click made with Enter or Space carries no pointer press count.
    setInstantHighlight(event.detail === 0);
    setSelectedId(requirement.id);
  }

  const groups = IMPORTANCE_ORDER.map((importance) => ({
    importance,
    items: demo.requirements.filter((requirement) => requirement.importance === importance),
  })).filter((group) => group.items.length > 0);

  return (
    <section aria-labelledby={headingId} className="rounded-card border border-rule bg-paper shadow-sheet">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-rule px-5 py-4 sm:px-7">
        <h2 id={headingId} className="text-[15px] leading-[1.7] text-ink-soft">
          <SampleNotice as="span" className="mr-2.5 align-middle">
            {labels.label}
          </SampleNotice>
          {labels.context}
        </h2>
        <p className="w-full text-[14px] text-mute lg:ml-auto lg:w-auto">{labels.hint}</p>
      </div>

      {/* Side by side only from 1024px: narrower, the rows' chips and the CV lines both wrap too much. */}
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="px-2 pt-2 pb-3 sm:px-4 lg:border-r lg:border-rule lg:pt-3 lg:pb-5">
          <h3 className="sr-only">{labels.requirementsTitle}</h3>
          {groups.map((group) => (
            <div key={group.importance}>
              <p className="flex justify-between px-3 pt-3 pb-1.5 text-[14px] font-semibold text-ink-soft">
                {labels.importance[group.importance]}
                <span className="font-medium text-mute">{group.items.length}</span>
              </p>
              <ul className="space-y-0.5">
                {group.items.map((requirement) => {
                  const isSelected = requirement.id === selected.id;
                  const detailsId = `${baseId}-${requirement.id}`;
                  return (
                    <li
                      key={requirement.id}
                      data-selected={isSelected || undefined}
                      className="rounded-[10px] data-selected:bg-accent-tint data-selected:shadow-[inset_0_0_0_1px_rgb(15_118_109/0.35)]"
                    >
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        aria-controls={isSelected ? detailsId : undefined}
                        onClick={(event) => select(requirement, event)}
                        className="group grid w-full grid-cols-[18px_minmax(0,1fr)_auto_16px] items-start gap-x-3 rounded-[10px] px-3 py-2.5 text-left transition-colors duration-150 hover:bg-desk active:bg-desk-deep aria-pressed:hover:bg-transparent lg:grid-cols-[18px_minmax(0,1fr)_auto]"
                      >
                        <span className="flex h-[22px] items-center">
                          <StatusMark status={requirement.status} />
                        </span>
                        <span className="text-[15.5px] leading-[1.42] text-ink">{requirement.text}</span>
                        <span className="pt-px">
                          <StatusChip status={requirement.status}>{labels.status[requirement.status]}</StatusChip>
                        </span>
                        <svg
                          aria-hidden="true"
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          className="mt-[3px] text-mute transition-transform duration-150 group-aria-pressed:rotate-180 lg:hidden"
                        >
                          <path
                            d="M4 6l4 4 4-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      {isSelected && (
                        <div id={detailsId} className="px-3 pb-4 text-[15px] sm:pl-[42px] lg:hidden">
                          <p className="text-ink-soft">{requirement.note}</p>
                          {requirement.evidence.length > 0 && (
                            <>
                              <h4 className="mt-3.5 text-[13.5px] font-semibold text-ink-soft">
                                {labels.supportingLines}
                              </h4>
                              <ul className="mt-2 space-y-2">
                                {citedLines(demo, requirement).map((line) => (
                                  <li
                                    key={line.id}
                                    className="rounded-lg border border-rule bg-paper px-3 py-2.5 leading-[1.5] text-ink"
                                  >
                                    <Highlighted
                                      segments={line.segments}
                                      status={requirement.status}
                                      selectionKey={requirement.id}
                                      instant={instantHighlight}
                                    />
                                    <span className="mt-0.5 block text-[12.5px] text-mute">{line.section}</span>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="hidden px-7 pt-5 pb-6 lg:block">
          <h3 className="text-[19px] leading-tight font-bold tracking-[-0.01em]">{labels.cvTitle}</h3>
          <p className="mt-1 text-[14px] text-mute">{labels.cvMeta}</p>
          <div
            role="status"
            className={`mt-4 flex gap-2.5 rounded-[10px] px-3.5 py-3 text-[15px] leading-[1.5] ${NOTE_TONE[selected.status]}`}
          >
            <span className="mt-0.5">
              <StatusMark status={selected.status} />
            </span>
            <p className="text-ink">
              <span className="font-semibold">
                {selected.text} · {labels.status[selected.status]}.
              </span>{" "}
              {selected.note}
            </p>
          </div>

          {demo.sections.map((section) => (
            <section key={section.title} className="mt-5">
              <h4 className="text-[14px] font-semibold text-ink-soft">{section.title}</h4>
              <ul className="mt-1">
                {section.lines.map((line) => {
                  const segments = supportingSegments(line, selected);
                  return (
                    <li
                      key={line.id}
                      className={`py-[5px] text-[15.5px] leading-[1.55] transition-colors duration-200 ${
                        segments ? "text-ink" : "text-mute"
                      }`}
                    >
                      {segments ? (
                        <Highlighted
                          segments={segments}
                          status={selected.status}
                          selectionKey={selected.id}
                          instant={instantHighlight}
                        />
                      ) : (
                        line.text
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
