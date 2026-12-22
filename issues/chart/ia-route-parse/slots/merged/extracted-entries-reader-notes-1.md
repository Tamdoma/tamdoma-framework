# Merged: extracted-entries-reader-notes-1

Skipped batch (one consultant return, no relabelling): seat B, address t6tm, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-42-08-661Z_21b5d96b-1cba-4ba1-8f5e-f8d936512590.jsonl, collected 2026-12-18T22:45Z. Points tagged B (slots/extracted-entries-reader-notes-1-B.md) and A (slots/extracted-entries-reader-notes-1-A-note.md). origin/main e7a086156c. Paths start at `.claude/`.

## Q1 options

- N1 1a, switch `check-extracted-entries.js` to the contract reader in the same leaf and convert the 48 fixture `ia.md` files (seven distinct contents) to `## Page Hierarchy` rows. Reason: one meaning of an IA route in every checker; the regex copy goes (signpost 3a). Cost: 48 small fixture rewrites; a caller supplying a flat table must fix its file. [A, B]
- N2 1b, leave its scan. Rejected: a supplied IA gets opposite answers across checkers; today a link present only in a Notes section passes (B's scratch negative on `pass-full` and `fail-missing-unit`: stock checker passes, the trial reports `cta#link-1`, `ctaHref`, `disclaimer#link-1`). [A, B]
- N3 1c, delete `--ia`. Rejected: 17 fixture cases fail without it, including a secondary link; `coverage.md:24-26` declares it as input and the example command is not the input contract. [A, B]

## Mechanism

- N4 one routes-only reader owned by `skills/arch-create-ia/scripts`, built on `parseIaRows`; both CLIs and the spine consume route strings, never tree rows. [B]
- N5 routes are normalised before the union, once per IA, outside the unit loop; in extraction they seed the shared route set before the loop and each unit's own frontmatter route stays per unit. [B; A in map M12]
- N6 the `.js` checkers can require the `.ts` reader: the documented commands run them with `bun` and `check-extracted-entries.js:103-105` already requires `.ts` modules. [A]
- N7 B's scratch replacement of the scan with one normalised parse plus converted five-cell rows matched baseline output on all 52 fixture cases, with both route spellings. [B]

## Pitfalls

- N8 parser ownership: `hooks/tests/page-identity.test.ts:371-378` forbids skill `.ts` modules outside arch-create-ia from naming `parseIaRows`, `arch-create-ia/scripts/ia-tree` or `Page Hierarchy`. It scans `.ts` only; the `.js` callers escape it by extension, not by design. Removed by: N4, the owner exports routes and callers import only that. Checked by A 2026-12-18. [B]
- N9 secondary links normalise the target but not the set (`check-extracted-entries.js:783,1059-1062`). Removed by: reuse `normalizeRouteValue` exported from `skills/design-create-compositions/scripts/lib/candidate-binding.js:1170` (same body as the local copies); a trailing-slash link resolves against both policy spellings, and a Notes-only link stays unresolved. Export checked by A. [B]
- N10 convert the fixtures themselves, not a runner shim; direct test callers pass their own route lists (`hooks/tests/extracted-entries-regressions.test.ts`, `joint-step-order.test.ts`, `thin-composition-gates.test.ts`, `landing-label-coverage.test.ts`) and are untouched; `producer-routing/ia.md` keeps its rootless route list. [B]
- N11 converted fixtures keep each file's route set, and the fixture runner stays green with unchanged expectations. [A]
- N12 input states: omitted IA, `-` and a missing file give no IA routes as today; a supplied IA without `## Page Hierarchy` or with a recognised short row surfaces `IaTreeError`; a non-row line inside the hierarchy (the reported backtick-and-dash line) is skipped, so no promise that every malformed line throws. [A, B]

## A's leaning

1a with N4-N12.

## Not carried

- none

## Open questions

- none

## Where positions differ

- none

## Rebuttal: extracted-entries-reader-rebuttal-1 (2026-12-18)

Skipped rebuttal batch (one return): seat B, address t6tm, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-42-08-661Z_21b5d96b-1cba-4ba1-8f5e-f8d936512590.jsonl, collected 2026-12-18T22:46Z. Source: slots/extracted-entries-reader-rebuttal-1-B.md.

- B: no disagreement. No defence recorded.
