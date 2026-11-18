# Plan — architecture-source-checks

Delete the unverifiable architecture checks, keep the ones with a named contract source, replace the two retired hard-floors with printed numbers plus model records, and make the framework emit a contract-compliant default 404. Mechanical gates stay mechanical; semantic obligations stay advisory.

## Decisions

- **D1 verdicts** (per-check, named source or no-source):
  - Check 10 (`checkContentTruncation`, `.substring(0,`/`.slice(0,`/`blocks[0]`/`.split()[0]` in `.astro`): REMOVE. No contract names a literal string; content loss is semantic; `.slice()` partitioning is explicitly licensed by `libraries/prohibitions.md` line ~156, so the literal scan flags licensed code and cannot be bounded to content contexts.
  - Check 11 (`checkBlockTypeFiltering`, `.filter(b =>` in `*PageContent*.astro`): REMOVE. Filter-to-partition is the prescribed pattern; no source names the literal.
  - Check 12 (`checkContentAreaClasses`, map/legacy prose-class pin on `md()` containers): REMOVE. `proseClasses` is a map literal, not a contract class name; the `contentAreaClasses` name is a convention, not a contract.
  - Check 13 (`checkBareProseInterpolation`, `markdownFields` through `md()`/`mdInline()`): REMOVE. The product consequence — raw markdown on a built page — is owned by the `markdown-leak-dist` gate (`verify-markdown-leak.js`, own `--self-test`, fixtures `scripts/fixtures/markdown-leak/`). The `// plain-text` escape convention existed only for check 13 and goes with it.
  - Check 17 (`checkOverflowCompliance`): KEEP, trim. Named contract `subroutines/phases/page-assembly.md:204` — accordion requires `<details>/<summary>`; readmore requires a toggle (`aria-expanded`/`aria-controls` minimum). Remove the `.split` arm (literal pin), the `overflowHtml`/`overflowContent` arm (variable-name proxy; real sanitization coverage is markdown-leak + design contract), the `subsection` arm (no mechanical bound; stays advisory), and PAGE_MAP_MISSING stays.
  - Check 24 (`checkInlineUrlSynthesis` + `url-synthesis-check.js` + `verify-route-source-fixtures.js` + `test/route-source-fixtures/`): REMOVE. Named contract exists (`post-build-gate.md:101`, `component-build.md` checklist) but sibling-slug derivation cannot be bounded — the detector only catches `.replace`/template+slug operands, a proxy. Contract text stays advisory; broken sibling hrefs are caught by `href-gate` on built dist.
  - Check 7 (`checkComponentCoverage`): KEEP, floor removed. The 0.8 threshold has no source; the ratio keeps printing ([PASS] line now carries it unconditionally).
  - 200 KB cap (`verify-astro-data-granularity.js`): REMOVE. No source; `build-verify.md` mentions it as an example. Keep bad-bundle list, `index.ts` warn, and keep printing the largest dist JSON files (number as evidence, never compared). `--max-json-kb` flag and gate arg go away.
  - Checks 1, 4, 9: KEEP. Literal contracts: `libraries/prohibitions.md` (`pages.json` centralized bundle, `index.ts` bulk re-exports, `RichBlocks` removal).
  - Check 2/3 (page contract): KEEP — the 404 fix conforms to them, not the reverse.
- **D2** Removed checks leave numbering gaps. `--- Check N` headers are asserted by number in `composition-page-map.test.ts` and `deferred-gates-enable.test.ts`; `post-build-gate.md` prose rewords to name surviving checks rather than "checks 1-29".
- **D3** `generate-status-pages.mjs` emits the default 404 unconditionally (new `kind: 'not-found'` target + `STATUS_COPY['not-found']`). The emitted page binds `noIndex={true}` on the layout, imports `src/data/pages/404.json`, renders only `<StatusPanel>` — satisfying checks 2, 3 and `verify-404.js` by the same mechanism as thank-you/form-error. A project-authored `404.astro` is preserved by the existing fileExists guard with a `STATUS_PAGE_REPAIR` finding.
- **D4** `page-assembly-finalize.md` Steps 2-3 collapse into the Step-8 generator call (it now owns all status-page emission); Step 11 keeps appending the `/404` binding; Step 10 keeps excluding `/404` from `.indexability-intent.json` (the route's indexability is already carried by `noIndex` on its layout invocation).
- **D5** `component-build.md` gains one Output line: a low built-component/mockup-section ratio is recorded as `COMPONENT-CHOICE <component> choice=<keep|merge|drop> reason=... evidence=...` in the execution log the build already writes. Function checks only; no consumer exists — the reviewing seat reads the log on a run the leaf makes anyway, or the report states it is unproven.
- **D6** `whole-skill-default.md` Step 5 keeps the coverage report and `<90%` WARN, drops the `<50%` HALT. For any page below 100%, the extraction model appends `EVIDENCE-CHOICE <page> choice=... reason=... evidence=...` to the extraction log at `handoff.outputs.log_path` — the same record `subroutines/finalize/coverage.md` writes and `check-extracted-entries.js --coverage-log` validates (shape already enforced; only the writer changes).
- **D7** `check-extracted-entries.js` is untouched: it already EVIDENCE-lines and validates the record shape. `verification-gates.json` `data-granularity` drops `--max-json-kb 200` (script drops the flag in the same commit — a dangling arg is not a crash, but dead config).
- **D8** `verify-astro-data-granularity.js` keeps `--dist-root` and the largest-files printout (informational evidence); only the `[OVER BUDGET]` comparison and FAIL arm go away.
- **D9** The test commit lands first and is red: 5 failing removal/record cases in `--self-test-source-checks`, 6 failing assertions in `generate-status-pages --self-test`, 1 in granularity `--self-test`. Kept-check fail-cases pass at HEAD and were shown red under temporary violation edits (reverted; output kept below).
- **D10** Rule-text: deleted checks lose their mechanical rule text; semantic obligations ("render all blocks", "parse markdown before set:html", `md()`+`contentAreaClasses` guidance, accordion/readmore markup, RichBlocks prohibition) stay — each either names a kept check, a kept gate (markdown-leak, href-gate), or is design contract a model must follow anyway. Per-line dispositions in the B3 checklist.

## Sources of truth / read-first paths

- `issues/open/architecture-proxies/architecture-source-checks/{brief,design}.md` (open design is authoritative — wider owned list than the chart draft)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — checks 1-29 dispatch ~:909-1358, `runMarkdownFieldSelfTest` :89, `runSourceChecksSelfTest` (new), `runArchitectureSelfTest` flag table ~:810, CLI arg parsing :870-895, summary block ~:1360
- `scripts/lib/architecture/rendering-checks.js` — `checkRichBlocksRemoved` :47, `checkContentTruncation` :76, `checkBlockTypeFiltering` :123, `checkContentAreaClasses` :165, `checkBareProseInterpolation` :447
- `scripts/lib/architecture/structure-checks.js` — `checkProhibitedFiles` :15, `checkInlineHtmlInPages` :39, `checkPageImports` :75, `checkIndexReexports` :165, `checkComponentCoverage` :269 (0.8 floor at `minRequired`)
- `scripts/lib/architecture/composition-checks.js` — `checkOverflowCompliance` :226 (split arm ~:348, strategy arms ~:354-368, `overflowHtml` arm ~:370)
- `scripts/lib/architecture/url-synthesis-check.js` — whole file is check 24
- `scripts/verify-route-source-fixtures.js` + `test/route-source-fixtures/` — check-24 fixture runner, deleted with the check
- `scripts/verify-astro-data-granularity.js` — cap at :75-110 (`tooBig` FAIL), `--max-json-kb` parse :158-170, `selfTest` :120
- `scripts/generate-status-pages.mjs` — `STATUS_COPY` :53, targets list :265-283, emission loop :286-420, `routeOf`/`dataRelOf`, self-test :469+
- `scripts/verify-404.js` + `scripts/fixtures/verify-404/` — built-404 contract (bare `noindex`, no canonical/og:url/twitter:url); unchanged
- `subroutines/finalize/page-assembly-finalize.md` — Step 3 hand-written 404 template :113-152 (breaks checks 2/3: `<p>`/`<h1>` in page body, no JSON import), Step 7 note :201, Step 8 generator contract :215-263, Step 11 bindings :317
- `subroutines/phases/whole-skill-default.md` — Step 5 coverage report + `<50%` HALT :625, `:870`/`:1333` 80% rows, `:1271-1277` checklist lines
- `subroutines/phases/component-build.md` — `// plain-text` clauses :106,:125,:168, "no inline URL synthesis" checklist, Output section (COMPONENT-CHOICE line)
- `subroutines/phases/page-assembly.md` — `:204` overflow strategies (kept contract), `:212,:309` `blocks[0]` clauses, `:418,:430` checklist
- `kit/contracts.md` — §D :108-110 (keep "render all entries"/"parse before set:html"; drop `blocks[0]` "contract violation" wording)
- `libraries/prohibitions.md` — :155-169 (drop literal-token bullets + truncation grep; keep RichBlocks bullet+grep, keep `md()`+`contentAreaClasses` line)
- `subroutines/phases/post-build-gate.md` — :91, :101 (check-24 paragraph), :107, :234, :242, :300 (check list)
- `subroutines/finalize/coverage.md` — EVIDENCE-CHOICE record shape + `log_path` consumer (`check-extracted-entries.js --coverage-log`)
- `verification-gates.json` — `architecture-compliance` (adds `--strict`), `data-granularity` (drop `--max-json-kb 200`), `markdown-leak-dist` (`verify-markdown-leak.js`), `href-gate`, `default-404` (`verify-404.js`)
- `test/composition-page-map.test.ts` — `materialize()` + `runArchitecture()` CLI boundary precedent; `Check N` block slicing
- `.claude/hooks/tests/deferred-gates-enable.test.ts` — `liveFour` reads shipped `verification-gates.json` live; `breakArch` now injects `import RichBlocks`
- `learnings/LESSONS.md` — nothing contradicting this plan

## Waves and file/criterion checklist

### Wave A — T1 `test: architecture-source-checks criterion tests (fail-first)` — committed, `Test-Change` trailers

Owns: `verify-astro-architecture.js` (self-test runner only), `generate-status-pages.mjs` (self-test only), `verify-astro-data-granularity.js` (selfTest only), `test/composition-page-map.test.ts`, `.claude/hooks/tests/deferred-gates-enable.test.ts`, `package.json`.

- `runSourceChecksSelfTest` + `--self-test-source-checks` flag + `test:sb-arch-source-checks` package entry (+`test:sb-arch-selftests` list; `test:sb-route-source` entry and its `framework:verify:rest-c` reference removed).
- Cases (CLI boundary on `fixtures/raster-gate/project` + per-case overlay): `truncation-and-filter-pass`, `prose-class-and-markdown-field-pass`, `url-synthesis-passes`, `coverage-ratio-{normal,strict}`, `pages-json-fails`, `index-reexport-fails`, `richblocks-fails`, `check17-accordion-fails`, `contract-page-fails`, `404-emitted-passes`.
- `generate-status-pages` self-test: `D` case now expects `['src/pages/404.astro']`; new `N` fixture block (written page, produced data, `noIndex`+StatusPanel binding, own-data import, seeded copy).
- Granularity `selfTest`: `over-budget` → `large-json-passes` expecting 0.
- `deferred-gates-enable.test.ts`: `breakArch` injects `import RichBlocks` (kept check 9); expected finding `RichBlocks`.
- `composition-page-map.test.ts`: deleted `split` break test (the `.split` arm is removed).

Recorded reds (HEAD, logs kept under `implementation/`):
- `check source-checks-selftest: 1` — `[FAIL] truncation-and-filter-pass`, `[FAIL] prose-class-and-markdown-field-pass`, `[FAIL] url-synthesis-passes`, `[FAIL] coverage-ratio-strict` (`[FAIL] Component coverage: 0/4 (0.0%, need 4)`), `[FAIL] 404-emitted-passes` (`emitted=false`).
- `check status-pages-selftest: 1` — `[FAIL] D: empty entries emit only the default 404` + five `[FAIL] N:` lines.
- `check granularity-selftest: 1` — `[FAIL] fixture large-json-passes: expected exit 0, got 1`.

Condition-violation proofs (temporary edits, reverted; `check source-checks-violation-proof: 1`):
- `pages-json-fails` → `[PASS] No prohibited centralized files` (check-1 list emptied).
- `index-reexport-fails` → `[PASS] No prohibited re-export patterns` (check-4 arm off).
- `richblocks-fails` → `[PASS] No RichBlocks references` (check-9 arm off).
- `check17-accordion-fails` → block lost the `<details>/<summary>` finding (accordion arm off; only the legacy split finding remained — also confirms the trim removes that noise).
- `contract-page-fails` → `exit 0`, checks 2 and 3 `[PASS]`/`skipped` (both arms off).
- Green-at-HEAD runs of the adaptation files: `check composition-page-map: 0`, `check deferred-gates: 0`, `check markdown-fields-selftest: 0`.

### Wave B — 3 parallel units (disjoint owned paths, no shared resource, no intra-wave dependency)

**B1 `feat: architecture-source-checks verifier deletions and verdict trims (U1)`**
Owns: `verify-astro-architecture.js` (check dispatch, imports, summary, module.exports), `rendering-checks.js`, `structure-checks.js`, `composition-checks.js`, `url-synthesis-check.js` (delete), `verify-route-source-fixtures.js` (delete), `test/route-source-fixtures/` (delete), `verify-astro-data-granularity.js` (cap + flag removal), `verification-gates.json` (`data-granularity` args), `test/markdown-field-fixtures/` (fixtures for removed checks only).

- Delete check 10/11/12/13/24 blocks + imports + summary lines + `checkInlineUrlSynthesis` export; drop `markdownFieldMap`/`classesCheck`/`proseCheck` plumbing.
- `checkComponentCoverage`: delete `minRequired`/floor; `[PASS]`/`message` always prints the ratio; `!mockupPath` keeps the skip message.
- `checkOverflowCompliance`: delete `.split` arm, `overflowHtml` arm; drop the `subsection` default path — only `accordion`/`readmore` strategy arms survive.
- `runMarkdownFieldSelfTest`: drop check-13 and check-12 cases + their fixture dirs (`pass`, `fail`, `fail-missing-map`, `check12-*`); keep `fail-nested-md`/`fail-nested-mdinline` (check 8).
- `verify-astro-data-granularity.js`: delete `--max-json-kb` parse + `verifyGranularity` param + `[OVER BUDGET]`/FAIL arm; keep bad-bundle, index.ts warn, largest-files print.
- `verification-gates.json`: `data-granularity` args → `['${project_path}', '--dist-root', '${dist_root}']`.
- Criterion tests: `test:sb-arch-source-checks`, `test:sb-arch-markdown-fields`, `test:sb-arch-selftests`, `test:sb-route-source` removal (dead runner gone).

**B2 `feat: architecture-source-checks generated default 404 (U2)`**
Owns: `generate-status-pages.mjs` (targets, `STATUS_COPY`), `subroutines/finalize/page-assembly-finalize.md`.

- `targets` gains `{ rel: 'src/pages/404.astro', kind: 'not-found' }` unconditionally (first in order); `STATUS_COPY['not-found']` = Page-Not-Found copy; `fileExists` guard reuses `STATUS_PAGE_REPAIR` semantics; update emitted-pages list assertions left in self-test (A `written pages` gains `404.astro`, `G: both routes emitted` gains it, `B:`/`H:`/`I:` lists unchanged because they assert subsets — verify each).
- `page-assembly-finalize.md`: Steps 2-3 replaced by "the generator (Step 8) emits `src/pages/404.astro` + `src/data/pages/404.json` when no project-authored `404.astro` exists; `noIndex={true}` bound on the layout"; delete the hand-written template and its Required-properties block (it is the #656 failure: `<p>`/`<h1>` in page body, no JSON import); Step 7 note keeps the carve-out; Step 8 text gains the 404 target + "runs even when `form_entries` is empty"; Step 11 keeps the `404` binding row; frontmatter output description updated.
- Criterion tests: `generate-status-pages.mjs --self-test` (N fixture), arch self-test `404-emitted-passes`, `verify-404.js --self-test` unchanged.

**B3 `docs: architecture-source-checks rule-text alignment (U3)`**
Owns: `kit/contracts.md`, `libraries/prohibitions.md`, `subroutines/phases/page-assembly.md`, `subroutines/phases/component-build.md`, `subroutines/phases/post-build-gate.md`, `subroutines/phases/whole-skill-default.md`, `SKILL.md`, `verification-gates.json` (description text only).

- Per D10 dispositions + `COMPONENT-CHOICE` line (D5) + `EVIDENCE-CHOICE` Step-5 line (D6).
- `verification-gates.json` descriptions: `architecture-compliance` loses "content truncation/component coverage" phrasing; `data-granularity` loses the budget sentence (args already fixed in B1).
- Criterion tests: none mechanical — reviewed seat reads the diffs; `test:sb-arch-source-checks` doc asserts none exist for this file set.

Dependency note: B1/B2/B3 land in any order against T1; the leaf only turns green when all land. `deferred-gates-enable` needs B1+B3 both (args drop + check-9 break).

## Criterion observations

| # | Behavior | Observation | Command (runner) | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | removed checks pass formerly-failing source; leak still fails | `truncation-and-filter-pass`, `prose-class-and-markdown-field-pass`, `url-synthesis-passes` exit 0; `fail` fixture of markdown-leak exits non-zero | `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks`; `node scripts/verify-markdown-leak.js --self-test` (existing, unchanged) | seconds | any edit to `verify-astro-architecture.js`, the check libs, or scan-helpers |
| 2 | <80% exits 0 strict+non-strict, ratio prints; COMPONENT-CHOICE record exists | `coverage-ratio-{normal,strict}` cases; record = instruction text in `component-build.md`, function checks only; unproven value stated if no run | same self-test; reviewing seat reads the diff + any build log | seconds / n/a | check-7 edit; component-build.md edit |
| 3 | no <50% halt; EVIDENCE-CHOICE recorded | halt text absent (review); record shape validated by existing `--coverage-log` consumer | `git grep '< 50%'` on the file + `check-extracted-entries.js --coverage-log` on a run's extraction log | seconds | whole-skill-default.md edit; coverage.md shape change |
| 4 | emitted 404 passes checks 2/3; contract-breaking page fails | `404-emitted-passes`, `contract-page-fails`, `N:` fixture block | same self-test + `generate-status-pages.mjs --self-test` | seconds | generator or check 2/3 edits |
| 5 | verdicts + kept checks still fail | `pages-json-fails`, `index-reexport-fails`, `richblocks-fails`, `check17-accordion-fails`; `large-json-passes`; verdict table read by reviewer | same self-test + `verify-astro-data-granularity.js --self-test` | seconds | per-check edits; granularity edits |
| 6 | name what catches truncation | nothing mechanical does — `markdown-leak-dist` catches raw markdown, not dropped content; the gap is stated in report.md | reviewing seat reads report.md | n/a | none |

Model-choice readings recorded beside criteria 2 and 3: the 80%/50% floors are counts with no named source — read as model choices. The ratio keeps printing (kept function check); the choice records are `COMPONENT-CHOICE`/`EVIDENCE-CHOICE` lines taking function checks only (present, keys, non-blank reason — `EVIDENCE-CHOICE` shape is mechanically enforced by `--coverage-log`; `COMPONENT-CHOICE` has no consumer, matching the record's review-by-seat form).

## Affected docs

`kit/contracts.md`, `libraries/prohibitions.md`, `subroutines/phases/{page-assembly,component-build,post-build-gate,whole-skill-default}.md`, `subroutines/finalize/page-assembly-finalize.md`, `SKILL.md`, `verification-gates.json` (descriptions), `generate-status-pages.mjs` header comment. No other agent or human doc names the removed checks (`grep` over `.claude/docs`, `.claude/workflow`, `README.md` empty). Not owned but left stale — recorded here for the report: `build-verify.md` `max_json_kb`/200KB/example rows, `content-rendering-helpers.md` proseClasses guidance (kept deliberately, design contract), `apply-change.md` proseClasses note (unrelated plugin wiring), `markdown-field-coverage.md` (map-side validator, unaffected).

## Env

`env: []` — `akrogon status` shows no `Missing:` lines; no paid call granted or needed.

## Implementation notes

- 2026-11-19: Branch refreshed onto `origin/main` `e8ba3d4cd9` (T1 replayed as `33ee200cef`); `AKROGON_BASE` now `e8ba3d4cd9`. Intended reds re-verified identical on the new base.
- 2026-11-19: All `verification-gates.json` edits (args AND descriptions) moved into B1 — one file, one owner; B3 is `.md` + `SKILL.md` only. The raster self-test asserts `architecture-compliance`'s description still contains `raster` and `site-media-map`; B1 must keep those tokens.
- 2026-11-19: `generate-status-pages.mjs` header comment owned by B2 (same file as the targets change), not B3.
- 2026-11-19: Model-choice readings restated for the record: check 7's 0.8 floor and the <50% halt are counts with no named source → model-choice reading; the number prints as evidence, the choice records (`COMPONENT-CHOICE`, `EVIDENCE-CHOICE`) take function checks only. The 200 KB cap, the literal-token scans (10/11/12/13/24), the `.split`/`overflowHtml`/`subsection` arms of 17 are removed as sourceless proxies under the same reading — not a locked-decision change.
- 2026-11-19: B1's Test-Change obligations: deleted test surfaces (`test/route-source-fixtures/`, `verify-route-source-fixtures.js`, removed markdown-field fixture dirs) each get a `Test-Change: <exact path> <source and reason>` trailer on the commit that deletes them.
- 2026-11-17: check.repair aligns the whole-build extraction record with finalize/coverage.md and removes the remaining build-verify JSON-budget instructions, as required by brief criterion 3 and design Leaf architecture’s instruction that removed rules leave the text; the existing coverage-log consumer and granularity self-test prove these repairs.
