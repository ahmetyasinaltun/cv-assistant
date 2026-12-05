// Unit tests for the introduction page's sample: both languages' content is valid and highlights the cited words.

import { describe, expect, it } from "vitest";

import en from "@/i18n/dictionaries/en.json";
import tr from "@/i18n/dictionaries/tr.json";

import { citedLines, readDemo, supportingSegments } from "./landing-demo";

describe("readDemo", () => {
  it.each([
    ["en", en],
    ["tr", tr],
  ])("accepts the %s sample, where every quote is found in its line", (_, dictionary) => {
    const demo = readDemo(dictionary.landing.demo);
    expect(demo.requirements.length).toBeGreaterThan(0);
  });

  it("keeps the requirements in the same order and states in both languages", () => {
    const shape = (dictionary: typeof en) =>
      readDemo(dictionary.landing.demo).requirements.map(({ id, status, importance }) => [id, status, importance]);
    expect(shape(tr)).toEqual(shape(en));
  });

  it("refuses an unknown status", () => {
    const raw = structuredClone(en.landing.demo);
    raw.requirements[0].status = "great";
    expect(() => readDemo(raw)).toThrow(/Unknown status/);
  });

  it("refuses a quote that is not in its line", () => {
    const raw = structuredClone(en.landing.demo);
    raw.requirements[0].evidence[0].quote = "never written in this CV";
    expect(() => readDemo(raw)).toThrow(/is not in line/);
  });

  it("refuses evidence that points at a line the sample does not show", () => {
    const raw = structuredClone(en.landing.demo);
    raw.requirements[0].evidence[0].line = "missing-line";
    expect(() => readDemo(raw)).toThrow(/unknown line/);
  });
});

describe("supportingSegments", () => {
  const demo = readDemo(en.landing.demo);
  const [restApi, , deployment] = demo.requirements;
  const composeLine = demo.sections[1].lines[1];

  it("marks only the quoted words of a cited line", () => {
    const segments = supportingSegments(composeLine, deployment);
    expect(segments?.filter((segment) => segment.highlighted).map((segment) => segment.text)).toEqual([
      "Containerised with Docker Compose so the whole app starts with one command",
    ]);
  });

  it("returns null for a line the requirement does not cite", () => {
    expect(supportingSegments(composeLine, restApi)).toBeNull();
  });
});

describe("citedLines", () => {
  const demo = readDemo(en.landing.demo);
  const [, testing, , queue] = demo.requirements;

  it("lists the cited lines in CV order with their section", () => {
    expect(citedLines(demo, testing).map(({ id, section }) => [id, section])).toEqual([
      ["intern-coverage", "Experience"],
      ["inventory-compose", "Projects"],
    ]);
  });

  it("is empty for a missing requirement", () => {
    expect(citedLines(demo, queue)).toEqual([]);
  });
});
