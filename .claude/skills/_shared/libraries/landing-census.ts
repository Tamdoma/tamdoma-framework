// Landing census: the one reader of a landing copy deliverable folder
// (.spec/workspaces/<workspace>/deliverables/writing/landing-page-copy/<project>/).
// Returns the base page, the declared legal pages (each SECONDARY) and the
// ordered section names from prep/section-sequence.md, the single section
// authority written by prep/section-sequence-planner. Variant pages are out of
// scope: the landing writer produces none, so variantPages is always [].
// A missing base page, legal page or section sequence fails by name.

import { readFileSync } from "node:fs";
import { join } from "node:path";

export type LandingCensusErrorCode = "MISSING_LANDING_FILE" | "EMPTY_SECTION_SEQUENCE";

export class LandingCensusError extends Error {
  readonly code: LandingCensusErrorCode;
  readonly file: string;

  constructor(code: LandingCensusErrorCode, file: string) {
    super(
      code === "EMPTY_SECTION_SEQUENCE"
        ? `${file} declares no ordered sections in the landing deliverable`
        : `${file} is absent or unreadable in the landing deliverable`,
    );
    this.name = "LandingCensusError";
    this.code = code;
    this.file = file;
  }
}

export interface LandingPage {
  file: string;
  membership: "SECONDARY";
}

export interface LandingCensus {
  basePage: string;
  legalPages: ReadonlyArray<LandingPage>;
  sections: readonly string[];
  variantPages: readonly string[];
}

const BASE_PAGE = "landing-page.md";
const LEGAL_PAGES = ["disclaimer.md", "privacy-policy.md"] as const;
const SECTION_SEQUENCE = "prep/section-sequence.md";

const requireFile = (dir: string, relative: string): string => {
  const absolute = join(dir, relative);
  try {
    return readFileSync(absolute, "utf8");
  } catch {
    throw new LandingCensusError("MISSING_LANDING_FILE", relative);
  }
};

const SECTION_NAME_STOP = /[.,:—–]/;
const SECTION_NAME_BOLD = /^\s*\*\*(.+?)\*\*/;

const parseSectionSequence = (markdown: string): string[] =>
  markdown
    .split("\n")
    .map((line) => /^\s*\d+\.\s+(.+)$/.exec(line)?.[1])
    .filter((head): head is string => head !== undefined)
    .map((head) => {
      // A bold run is the whole name; qualifiers after it ("(page title, ...)")
      // are not part of the identity. A non-bold head ends at its first
      // punctuation stop.
      const bold = SECTION_NAME_BOLD.exec(head)?.[1];
      if (bold !== undefined) return bold.trim();
      const stop = head.search(SECTION_NAME_STOP);
      return (stop === -1 ? head : head.slice(0, stop)).trim();
    })
    .filter((name) => name.length > 0);

export const readLandingCensus = (deliverablesDir: string): LandingCensus => {
  requireFile(deliverablesDir, BASE_PAGE);
  for (const legal of LEGAL_PAGES) {
    requireFile(deliverablesDir, legal);
  }
  const sequence = requireFile(deliverablesDir, SECTION_SEQUENCE);
  const sections = parseSectionSequence(sequence);
  if (sections.length === 0) {
    throw new LandingCensusError("EMPTY_SECTION_SEQUENCE", SECTION_SEQUENCE);
  }
  return {
    basePage: BASE_PAGE,
    legalPages: LEGAL_PAGES.map((file) => ({ file, membership: "SECONDARY" as const })),
    sections,
    variantPages: [],
  };
};
