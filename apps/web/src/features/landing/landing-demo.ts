// Rules of the introduction page's sample: turns the fictional requirements and CV lines from the dictionary into
// typed values and says which words of a CV line support the selected requirement.

import { splitByQuote, type TextSegment } from "@/features/analysis-result/view-model";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Importance, MatchStatus } from "@/lib/api/types";

type RawDemo = Dictionary["landing"]["demo"];

export interface DemoRequirement {
  id: string;
  importance: Importance;
  status: MatchStatus;
  text: string;
  /** The reason shown in the pinned note, as the result screen shows the model's reasoning. */
  note: string;
  evidence: { line: string; quote: string }[];
}

export interface DemoLine {
  id: string;
  text: string;
}

export interface DemoSection {
  title: string;
  lines: DemoLine[];
}

export interface Demo {
  requirements: DemoRequirement[];
  sections: DemoSection[];
}

const STATUSES: readonly string[] = ["matched", "partial", "missing"] satisfies MatchStatus[];
const IMPORTANCES: readonly string[] = ["must_have", "nice_to_have"] satisfies Importance[];

/**
 * The dictionary holds plain strings, so a mistyped status or a quote that is not in its line would only show as a
 * missing highlight. Checking here makes such a mistake fail in the tests instead of quietly on the page.
 */
export function readDemo(raw: RawDemo): Demo {
  const lines = new Map(raw.sections.flatMap((section) => section.lines).map((line) => [line.id, line.text]));
  if (raw.requirements.length === 0) throw new Error("The sample needs at least one requirement.");

  const requirements = raw.requirements.map((requirement): DemoRequirement => {
    if (!STATUSES.includes(requirement.status)) throw new Error(`Unknown status "${requirement.status}".`);
    if (!IMPORTANCES.includes(requirement.importance)) {
      throw new Error(`Unknown importance "${requirement.importance}".`);
    }
    for (const { line, quote } of requirement.evidence) {
      const text = lines.get(line);
      if (text === undefined) throw new Error(`Requirement "${requirement.id}" cites an unknown line "${line}".`);
      if (!splitByQuote(text, quote).some((segment) => segment.highlighted)) {
        throw new Error(`The quote "${quote}" is not in line "${line}".`);
      }
    }
    return {
      ...requirement,
      status: requirement.status as MatchStatus,
      importance: requirement.importance as Importance,
    };
  });

  return { requirements, sections: raw.sections };
}

/** The line split around the words that support the requirement, or null when the requirement does not cite it. */
export function supportingSegments(line: DemoLine, requirement: DemoRequirement): TextSegment[] | null {
  const quote = requirement.evidence.find((evidence) => evidence.line === line.id)?.quote;
  return quote === undefined ? null : splitByQuote(line.text, quote);
}

export interface CitedLine {
  id: string;
  section: string;
  segments: TextSegment[];
}

/** The lines a requirement cites, in CV order with their section, for the small-screen detail under its row. */
export function citedLines(demo: Demo, requirement: DemoRequirement): CitedLine[] {
  return demo.sections.flatMap((section) =>
    section.lines.flatMap((line) => {
      const segments = supportingSegments(line, requirement);
      return segments ? [{ id: line.id, section: section.title, segments }] : [];
    }),
  );
}
