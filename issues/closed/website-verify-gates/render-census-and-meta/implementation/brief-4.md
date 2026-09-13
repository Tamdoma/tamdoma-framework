# Brief 4 (check.fix round 1): repair review findings

## 1. Goal

Repair the three Fix findings from `../review-B.md` plus the overlapping nits, without weakening any acceptance criterion or failing test.

## 2. Acceptance criteria

1. **F1 fixed:** data-JSON content never triggers `mockup-skip` marker semantics. HTML comment lines are stripped from data content before paragraph splitting (mirroring `extractMockupCorpus`'s `<!--...-->` removal). A data `content` string containing `<!-- mockup-skip: x -->\n\n<para>` is censused normally (MATCHED/MISSING, never `SKIPPED:MOCKUP_SKIP`, never a MARKER halt). `run-coverage.ts` no longer needs the mockup `CoverageHalt` catch — remove it if dead, or keep it only if a real path still throws it and document the codes.
2. **F2 fixed:** `stripInlineMarkdown` also removes single-marker emphasis (`*italic*`, `_italic_`) without corrupting intra-word underscores (`snake_case` keeps its `_`). A data paragraph `We offer *same-day* service.` matches rendered `<p>We offer same-day service.</p>`.
3. **F3 fixed:** the `kit/section-content.ts` → `src/utils/section-content.ts` copy step moves from `page-assembly.md` (unexecutable — batch workers can't read kit files) to `finalize/page-assembly-finalize.md` (single-writer, reads kit files already). `page-assembly.md` keeps naming the five helpers as the mandated API (injected context carries it); add one validation bullet in finalize for the copy.
4. **N1 fixed:** `collectContentStrings` narrowed to documented scope — `content` strings inside `blocks[]` arrays (any depth) plus top-level `content` only. Update code, not docs.
5. **N2 fixed:** missing `<project>/src/data` halts `MISSING_INPUT` instead of crashing raw ENOENT.
6. **N2(B)/N3(B) fixed:** `meta-plan-summary.js` exits 2 with the extractor's stderr verbatim on any `extract-meta-slice.js` failure; `meta-content-coverage.md` documents exit 2 → `META_PLAN_UNREADABLE:<path>` for mapping failures and exit 2 with extractor code on stderr for dist failures, and orders the script invocation after `dist_path` resolution.
7. **N4(B) fixed:** `route-pairing.ts` `normalizeRoute` lowercases.
8. **N6(B) fixed:** `test-verify/SKILL.md` subroutine table row for `verify/render-coverage` drops `previous_phase_handoff_path` (no longer read).
9. New fixture coverage: extend `verify-fixtures.ts` + fixtures to prove criteria 1, 2, 5 (e.g. a fixture whose data content carries a `mockup-skip` comment and italic markdown, asserting the paragraph is MATCHED not SKIPPED/MISSING; a missing-src-data halt case). Existing fixtures stay green.

## 3. Read-first list

- `issues/open/website-verify-gates/render-census-and-meta/review-B.md` (Fix findings) and `review-A.md` (nits) — in the registered checkout at `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-verify-gates/render-census-and-meta/`; the worktree copy of review-B is the same content
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/{data-extractor,route-pairing,coverage-core,types}.ts` and `scripts/{run-coverage,verify-fixtures}.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{writer-extractor,mockup-extractor,skip-marker}.ts` — marker semantics to bypass
- `.claude/skills/test-verify/scripts/meta-plan-summary.js`, `subroutines/verify/meta-content-coverage.md`, `SKILL.md` table row
- `.claude/skills/dev-build-astro/subroutines/{phases/page-assembly.md,finalize/page-assembly-finalize.md}`
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list

- `data-extractor.ts`: strip `<!--...-->` comments from content before splitting; extend `stripInlineMarkdown` for single `*`/`_` emphasis (paired markers only — do not strip intra-word `_`); narrow `collectContentStrings` to `blocks[].content` (recursive) + top-level `content`; guard `walkFiles` entry with `existsSync` → `RenderCoverageHalt('MISSING_INPUT', ...)`.
- `run-coverage.ts`: drop the mockup `CoverageHalt` catch if no path throws it after the comment-strip; otherwise keep and add the codes to `render-coverage.md` + INDEX.md halt list.
- `route-pairing.ts`: `normalizeRoute` → `.toLowerCase()`.
- `render-coverage.md` + `INDEX.md`: halt-code list matches reality after the change.
- `meta-plan-summary.js`: extractor failure → stderr verbatim + exit 2.
- `meta-content-coverage.md`: document both exit-2 meanings; move the script invocation text after `dist_path` resolution.
- `page-assembly.md`: remove the copy step (keep the reader mandate text); `finalize/page-assembly-finalize.md`: add the copy step + validation bullet.
- `test-verify/SKILL.md`: fix the `verify/render-coverage` row.
- `verify-fixtures.ts` + `kit/fixtures/`: new cases per criterion 9.

## 5. Do-not, reasons and exceptions

- Do NOT change `extractParagraphsFromLines` or the mockup library — marker semantics are correct there; bypass them in the render extractor instead.
- Do NOT weaken `render-coverage.md` FAIL/PASS thresholds or drop any `meta-content-coverage.md` code.
- Do NOT strip `_` inside words (`snake_case` must survive) or strip `*`/`_` inside URLs/code spans beyond what the current stripper already does.
- Do NOT restructure `section-content.ts` — F3 is a docs/copy-step fix only.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from B.

## 6. Ordered steps

1. `data-extractor.ts`: comment-strip + emphasis-strip + narrowed collection + missing-dir halt.
2. `route-pairing.ts` lowercase; `run-coverage.ts` catch cleanup; sync `render-coverage.md` + `INDEX.md` halt lists.
3. `meta-plan-summary.js` exit-2 propagation; `meta-content-coverage.md` ordering + exit-code doc.
4. Move copy step to `page-assembly-finalize.md`; adjust `page-assembly.md`; `test-verify/SKILL.md` row.
5. New fixtures + verifier assertions; run render + mockup fixture suites → green.
6. Run the changed-tests command.

Advisory size: ~10 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity && bun run contracts:verify`

Targeted: `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`, `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts`, `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`

## 8. Done-when, evidence and report

All criteria pass with pasted output; new fixtures demonstrate the F1/F2/N2 repairs; no existing fixture regresses.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
