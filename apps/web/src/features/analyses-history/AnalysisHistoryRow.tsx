"use client";

// One row of the analyses list: the posting title's link covers the row, so the whole row opens the result, and
// "Delete" asks in place before removing the analysis, as deleting a saved CV does.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";

import { dangerButtonClass } from "@/components/button-styles";
import { textActionClass } from "@/components/form/field-styles";
import { StatusMark } from "@/components/StatusMark";
import type { Dictionary } from "@/i18n/dictionaries";
import { interpolate } from "@/i18n/format";

import { deleteAnalysisFromList } from "./actions";

export interface HistoryRowData {
  id: string;
  href: string;
  title: string;
  company: string | null;
  resumeTitle: string;
  createdAt: string;
  /** Formatted on the server, so the server and the browser print the same text. */
  dateLabel: string;
}

interface AnalysisHistoryRowProps {
  row: HistoryRowData;
  /** The fit, score or progress at a glance, drawn by the list. */
  outcome: ReactNode;
  locale: string;
  labels: Dictionary["history"];
}

export function AnalysisHistoryRow({ row, outcome, locale, labels }: AnalysisHistoryRowProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  const deleteButton = useRef<HTMLButtonElement>(null);
  const confirmationId = useId();

  function confirmDelete() {
    setFailed(false);
    startDelete(async () => {
      const result = await deleteAnalysisFromList(locale, row.id);
      if (result.ok) router.refresh();
      else setFailed(true);
    });
  }

  function cancel() {
    setConfirming(false);
    setFailed(false);
    // Focus goes back to where the confirmation started.
    requestAnimationFrame(() => deleteButton.current?.focus());
  }

  return (
    <li className="relative border-b border-rule transition-colors duration-150 last:border-b-0 hover:bg-desk">
      <div className="history-row px-5 py-4 sm:px-6">
        <span className="min-w-0 text-[16px] [grid-area:posting]">
          <Link
            href={row.href}
            className="rounded-[3px] font-semibold text-ink after:absolute after:inset-0 after:content-['']"
          >
            {row.title}
          </Link>
          {row.company && <span className="text-mute"> · {row.company}</span>}
        </span>
        <span className="min-w-0 truncate text-[14px] text-ink-soft [grid-area:resume]">
          <span className="sr-only">{labels.columns.resume}: </span>
          {row.resumeTitle}
        </span>
        <span className="justify-self-end [grid-area:outcome] lg:justify-self-start">{outcome}</span>
        <time dateTime={row.createdAt} className="text-[14px] text-mute [grid-area:date] lg:text-right">
          {row.dateLabel}
        </time>
        <span className="relative justify-self-end [grid-area:actions]">
          <button
            ref={deleteButton}
            type="button"
            aria-label={interpolate(labels.deleteLabel, { title: row.title })}
            aria-expanded={confirming}
            aria-controls={confirming ? confirmationId : undefined}
            onClick={() => setConfirming(true)}
            className={textActionClass}
          >
            {labels.delete}
          </button>
        </span>
      </div>

      {confirming && (
        <div
          id={confirmationId}
          role="group"
          aria-label={labels.deleteAction}
          className="reveal-in relative mx-5 mb-4 rounded-[10px] bg-marker-tint p-3 sm:mx-6"
        >
          <p className="text-[14px] text-ink">
            {interpolate(labels.deleteQuestion, { title: row.title })}{" "}
            <span className="text-ink-soft">{labels.deleteKeeps}</span>
          </p>
          {failed && (
            <p role="alert" className="mt-2 flex items-center gap-1.5 text-[14px] text-marker">
              <StatusMark status="missing" size={15} />
              {labels.deleteFailed}
            </p>
          )}
          <div className="mt-3 flex items-center gap-4">
            <button
              type="button"
              autoFocus
              onClick={confirmDelete}
              disabled={isDeleting}
              className={`${dangerButtonClass} h-10`}
            >
              {isDeleting ? labels.deleting : labels.deleteAction}
            </button>
            <button type="button" onClick={cancel} className={textActionClass}>
              {labels.cancel}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
