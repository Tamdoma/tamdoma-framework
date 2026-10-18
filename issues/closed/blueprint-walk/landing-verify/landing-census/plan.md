# Plan: landing-census

## Decisions

- D1 (answers design "Open for the plan"): the reader lives at `.claude/skills/_shared/libraries/landing-census.ts` with its test beside it at `landing-census.test.ts`, the `satellite-review-records.ts`/`satellite-review-records.test.ts` flat-file precedent. `_shared` is the neutral shared surface every named consumer (test-verify, design-create-compositions, dev-build-astro) already imports with `../../_shared/...` specifiers; the banned path is a sibling-skill path such as `../dev-build-astro/`, which no consumer needs.
- D2: interface is one pure function `readLandingCensus(deliverablesDir: string): LandingCensus` plus `LandingCensusError` (code union `MISSING_LANDING_FILE | EMPTY_SECTION_SEQUENCE` with a `file` field), mirroring `PageMapError` in `_shared/libraries/page-map/index.ts`. `LandingCensus` is `{ basePage: 'landing-page.md', legalPages: ReadonlyArray<{ file: string; membership: 'SECONDARY' }>, sections: readonly string[], variantPages: readonly string[] }`. Entries carry deliverable-relative filenames; `legalPages` is `disclaimer.md` then `privacy-policy.md`, each fixed `membership: 'SECONDARY'` per landing-source item 2; `variantPages` is always `[]`, the explicit report of the landing-source correction that variant pages leave this chart. `field-mapping.md` and other prep files are not census surface.
- D3: `sections` comes from `prep/section-sequence.md` (the single section authority, `write-draft-landing-copy/subroutines/prep/section-sequence-planner.md:48-52`). Lines matching `^\d+\.\s` are entries in file order; the name is the bold-stripped head segment before the first `.`, `,`, `:`, `—`, or `–` (yields `Hero`, `Problem`, `Solution`, `Benefits`, `Mechanism`, `Social proof`, `Form (CTA)`, `FAQ`, `Final CTA` on the recorded deliverable). A present file yielding zero sections fails `EMPTY_SECTION_SEQUENCE` naming `prep/section-sequence.md`: the sequence is required evidence, and a zero-section pass would let verify check nothing (system rule 2).
- D4: missing `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, or `prep/section-sequence.md` each throws `LandingCensusError` with code `MISSING_LANDING_FILE` and `file` naming the deliverable-relative path (brief criterion 2). No other file probes, no fallbacks.
- D5: synthetic missing-file cases copy the real recorded deliverable folder with `cpSync` into a `mkdtemp` under `os.tmpdir()` and remove one file per case — real producer output minus one file, labelled synthetic, outside any git repository (lesson 2026-09-30-git-fixture-temp-parent).
- D6: one wave, one unit — serial-solo. The planned test is committed in this pass before product code; implement adds only `landing-census.ts` and the `package.json` registration.
- D7: register the test as `test:landing-census` in `package.json` and wire it into `framework:verify:rest-a` beside `test:file-route`, the repo's registration convention for shared-library tests; an unwired committed test would drift silently.

## Read-first

- `.claude/skills/_shared/libraries/page-map/index.ts` — error-class and pure-reader precedent.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` + `.test.ts` — flat library/test placement precedent.
- `.claude/skills/write-draft-landing-copy/SKILL.md:296-303` — deliverable file names.
- `.claude/skills/write-draft-landing-copy/subroutines/prep/section-sequence-planner.md:43-52` — numbered section list contract.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` — the real deliverable (meta.json revision 50babe6894).
- `package.json:84` (`test:file-route`), `:174` (`framework:verify:rest-a`) — registration targets.

## Needed interfaces

- `bun:test`, `node:fs` (`existsSync`, `readFileSync`, `cpSync`, `rmSync`, `mkdtempSync`), `node:os` (`tmpdir`), `node:path` (`join`) — all present; no new dependency.

## Checklist

### Wave 1 (serial-solo; A implements itself — every wave holds one unit)

- U1: create `.claude/skills/_shared/libraries/landing-census.ts` per D2–D4; add `test:landing-census` script and its `framework:verify:rest-a` entry in `package.json` per D7. Owns: `landing-census.ts`, `package.json`. Uses the committed test; no shared test resource; no prerequisite.
- Test file `.claude/skills/_shared/libraries/landing-census.test.ts` is written and committed in this pass (below).
- Docs: no agent or human doc is affected — `_shared/libraries/` has no registry or index doc, and consumer wiring belongs to the sibling leaves.

## Criterion → proof

### C1: happy deliverable returns base page, legal pages and ordered sections (criterion 1)

- Boundary: `readLandingCensus` on the committed real deliverable folder `month-end-close-review/` (revision 50babe6894).
- Before: module absent. After: returns `basePage` `landing-page.md`, `legalPages` `[disclaimer.md, privacy-policy.md]` each `SECONDARY`, `variantPages` `[]`, and `sections` `[Hero, Problem, Solution, Benefits, Mechanism, Social proof, Form (CTA), FAQ, Final CTA]` in order.
- Catches: a reader that misses a legal page or scrambles section order lets verify/composition drift from the writer's deliverable.
- Command: `bun test ./.claude/skills/_shared/libraries/landing-census/landing-census.test.ts` (planned: also `bun run test:landing-census` after D7). Size: seconds. Rerun trigger: any edit to `landing-census.ts` or the fixture deliverable.

### C2: each missing required file fails naming it (criterion 2)

- Boundary: `readLandingCensus` on tmpdir copies of the real deliverable minus `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md` respectively (synthetic, D5), plus an emptied `prep/section-sequence.md` for D3.
- Before: no reader exists. After: each case throws `LandingCensusError` whose `file`/message names the removed file's relative path.
- Catches: a reader that tolerates or misnames a missing deliverable lets verify/composition read a partial set as complete.
- Command: same `bun test` invocation as C1 (one file proves both criteria). Size: seconds. Rerun trigger: any edit to `landing-census.ts`.

## Planned test

- `.claude/skills/_shared/libraries/landing-census.test.ts` — happy case plus five failure cases above. Shown red this pass (C1, C2): `bun test ./.claude/skills/_shared/libraries/landing-census.test.ts` → `error: Cannot find module './landing-census'` (`check landing-census-red: 1 .../implementation/check-landing-census-red-1792270625711-721923.log`). Committed with a `Test-Change:` trailer before product code.

## Notes

- Brief/design conflict: none open. The design's literal interface list names `field-mapping.md`; the census does not read it (D2) — recorded for review.
- Variant pages are excluded by the landing-source correction; `variantPages: []` is the census's report of that.
- No env values are named by the design; `akrogon status` shows no `Missing:` lines.
