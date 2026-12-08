# satellite-render-trim-area — implementation report

Seat: A, inline serial-solo, no plan.md per the operator order of 2026-12-07
(watch t1xw / c-framework correction, commit `38692cd833`).

Implementation-opening base: `38692cd833`. Final diff base: `ab23974682`.
Repaired code head: `721c49f63b` (F1 `2f399da8a9`, F2 `721c49f63b`).
Proof form per the order: named-file `akrogon run-check` rounds plus cheap,
never a full verify in the seat. Rebase onto main before merge with the
required reader fixes.

## Operator-required pre-merge reader fixes (recorded up front)

- `package.json` `test:audit-satellite-network:unit` must still execute after
  trims. Check: the line runs `bun test` over the audit unit directory; no
  deleted file is named in it. The lane passes with the trimmed set
  (run-check `audit-after-trim`, 139 pass / 0 fail).
- `.claude/hooks/tests/verify-on-demand.txt` — grepped: none of the deleted
  files is listed; no edit needed.
- `.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts` — grepped:
  names none of the deleted files; no edit needed.

## Scope routing

Every file on the `satellite-render-heavy-out` list is outside this leaf's
judgment per `lean-tests` chart commit `38692cd833` ("no-lifecycle route for
the remaining cuts") and the `cut-heavy-satellite` sibling leaf. Those files
are handed on unchanged in the working tree — this leaf never judged, ran,
fixed, or reran them.

## Protected regression cases

`page-measure.test.ts` and `run-render-sites.test.ts` are heavy-out, so their
catching cases ride with the hand-on. The leaf's own in-scope files holding
recorded fails (`photo-carry.test.ts`, `photo-verdicts.test.ts` — criterion-4
files) are kept whole: their catching cases are unchanged.

Six further protected regression cases are retained: the favicon cmap case, the photo approval-summary CLI case, three repair-routing cases and the omitted worker capture-binding case. Their named-defect/red-probe sources and fresh scratch replays are recorded in `../review-B.md`, F1 and check.repair. The seven risk-boundary files listed as kept whole use the criterion-2 retention option. Their original cases are not claimed redundant.

A sweep of `issues/verify-runs.jsonl` for recorded failing titles among the
leaf's in-scope files found none outside the heavy-out set. The one full-verify
fail line matching an audit file path (`session-ended close refuses while a
launched shell output file is held` next to `favicon-e2e.test.ts`) is cross-file
attribution inside a full-verify log — that title belongs to a hooks test, not
to the audit file.

## Test-data and harness sweep (criterion 5)

Inventory of the three skills' test directories plus `_shared`:

- No tracked test-data file in the area exceeds 512 KB (checked every file).
- `dev-render-satellite/test/fixtures/photos/*.jpg` — read by heavy-out
  `photo-display-bound`/`site-dist-photos`/`package-output-signatures`: kept.
- `dev-render-satellite/test/fixtures/renderer-expectations/**` — read by
  `run-render-sites`/`record-expectations` heavy-out surface: kept.
- `dev-render-satellite/test/fixtures/photo-generate/*.json` — read by the
  kept `photo-generate.test.ts`: kept.
- `dev-render-satellite/test/favicon-draw.ts` — DELETED: its sole reader was
  the deleted `favicon-marks.test.ts`; zero remaining readers (grep proof).
- `dev-render-satellite/test/photo-fixtures.ts`, `render-fixture-run.ts`,
  `text-gate-fixture.ts`, `fixture-ctx.ts`, `record-expectations.ts` — read
  by kept or heavy-out tests: kept.
- `test-audit-satellite-network/test/{transient-fs.ts,run-fixtures.ts,
  dilutor-liveness-stub.ts,asserters/byte-identical.ts,fixtures/*}` — read by
  kept tests or cross-area harnesses (hooks tests consume
  `run-fixtures.ts`): kept. The deleted `transient-fs.test.ts` tested the
  helper; the helper itself is harness machinery, not a test.
- `design-satellite-homepage/test/fixtures/fontsource-*` — read by the kept
  `fetch-font.test.ts`: kept.
- `package.json` lines: `test:photo-relevance-rule` invokes the script's own
  `--check-subroutines` self-test (independent of the deleted test file):
  kept. No script line named a deleted file.

## Per-file dispositions

### Deleted whole — no keep reason (8 files)

| File | Why nothing kept |
|---|---|
| `.claude/skills/dev-render-satellite/test/body-h1.test.ts` | h1-in-markdown detection detail; an agent judges headings; drift is loud where body-h1 is consumed (content-weaver contract cases still halt on RAW_HTML). |
| `.claude/skills/dev-render-satellite/test/fixture-ctx.test.ts` | self-test of a test-harness helper; `embedRankedClientLink` has no production consumer; harness failures are loud. |
| `.claude/skills/dev-render-satellite/test/render-page.test.ts` | markdown rendering details; the one protection leg (RAW_HTML halt) is duplicated by write-satellite-content contract cases. |
| `.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` | redundant: the frozen-renderer sweep loads every pinned bundle on the running Bun — the exact behavior this case pins. |
| `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` | verbatim wording pins; wording is agent-judgeable. |
| `.claude/skills/test-audit-satellite-network/test/package-audit.test.ts` | favicon byte-consistency small detail; drift is loud at audit/assignment. |
| `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` | verbatim wording pin of the rule text (the script's own `--check-subroutines` self-test in package.json is untouched). |
| `.claude/skills/test-audit-satellite-network/test/transient-fs.test.ts` | fs-tolerance helper behavior; a regression is loud in the fixture runner that uses it. |

### Kept whole (25 files)

| File | Keep reason |
|---|---|
| `.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts` | P11 repeat protection across an audit network; a regression silently corrupts repeated-client evidence. |
| `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` | criterion 4: holds recorded fail titles in verify history (rule-version carry regression); money-adjacent (carrying wrong verdicts suppresses needed photo regeneration). |
| `.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` | criterion 4 sibling of photo-carry; verdict persistence decides whether generation reruns (spend). |
| `.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` | link-graph payload correctness; wrong payloads silently break the interlink network (SEO contract with outside measurement). |
| `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | ranked-client ordering contract feeding link placement. |
| `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` | probe identity correctness against outside-service probing. |
| `.claude/skills/dev-render-satellite/test/text-gate.test.ts` | network text gates criteria 1–5 and 8 over the real fixture network; a regression silently passes empty/garbled client-visible text. |
| `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` | distinct refusal arms (VARIANT_ASSIGNMENT_INVALID/SPREAD_EXHAUSTED/migration halts); wrong assignment silently collides variants across a paid network. |
| `.claude/skills/dev-render-satellite/test/photo-gate-completion.test.ts` | photo-gate dispatch completion through the real posttool path; a regression silently stalls paid photo generation. |
| `.claude/skills/dev-render-satellite/test/profile-assignment.test.ts` | contact/profile assignment contract; distinct refusal arms. |
| `.claude/skills/dev-render-satellite/test/record-expectations.test.ts` | aggregation must name every failing check; a regression silently hides failures behind a non-zero exit (expect-count reporting). |
| `.claude/skills/design-satellite-homepage/test/fetch-font.test.ts` | outside-service (fontsource) fetch contract with committed recordings. |
| `.claude/skills/design-satellite-homepage/test/log-outputs.test.ts` | step-6/7 output contract the close machinery reads; wrong rows silently corrupt the design ledger. |
| `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` | #919/#F5 regression proofs: repair units must survive rebinds; a regression loops paid redesigns. |
| `.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` | license/provenance objective existence check on vendored frontend-design. |
| `.claude/skills/_shared/libraries/homepage-design.test.ts` | homepage design record parsing boundaries. |
| `.claude/skills/_shared/libraries/site-design-constraint.test.ts` | constraint propagation contract. |
| `.claude/skills/_shared/scripts/check-site-design-network.test.ts` | network-wide repeated-text detection (P11-flavored) plus read-only proof. |
| `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` | Outside HTTP probing, attestation TTL and malformed-input boundaries, allocator/finalize manifest compatibility, and shared-stub lifetime across processes. Original cases retained under criterion 2. |
| `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | Worker capture-binding regression and deterministic gate-input boundaries. Original cases retained under criteria 2 and 4. |
| `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` | Repair recipient/scope/pooled-member regressions, missing-stamp allowance and legacy-record migration. Original cases retained under criteria 2 and 4. |
| `.claude/skills/dev-render-satellite/test/photo-generate.test.ts` | Money/spend approval, resume/retry and request-contract boundaries, including false treatment_visible and the CLI approval-summary regression. Original cases retained under criteria 2 and 4. |
| `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | Design launch admission, repair allowance, migration/re-entry and phase-close boundaries. Original cases retained under criterion 2. |
| `.claude/skills/design-satellite-homepage/test/replay-no-design.test.ts` | Prevents paid design preparation/dispatch without a current package/request, including legacy homepage-only records. Original cases retained under criterion 2. |
| `.claude/skills/_shared/libraries/satellite-review-records.test.ts` | Worker-record schema, freshness and legacy/default-state migration boundaries. Original cases retained under criterion 2. |

### Kept and trimmed (5 files, per-case dispositions)

#### `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — kept (every refusing and allowing client/client-name/domain case: P11 repeat protection)

Removed cases:
- `refuses a kinds entry naming a page kind the sitemap does not use` — input variant of the kept sitemap-kind refusal.
- `refuses duplicate directions` — duplicate-input variant of the kept non-covering-site-set refusal family.
- `refuses an entry whose arrangements map misses one sitemap kind, naming site and kind` — variant of the kept missing-arrangements-map refusal.
- `lists a repeat and a missing site in one refusal` — aggregation variant of the kept repeat-refusal case.
- `a repeated site the config does not list keeps only its unknown-site line` — variant of the kept unknown-site line.
- `one complete row per configured site passes in any row order` — positive control redundant with the spine pass over the fixture network.

#### `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — kept (spec schema-gate refusals)

Removed cases:
- `the three subroutines carry the exported constraint rule and override text verbatim` — verbatim wording pin.
- `network-plan carries the spread note text the directions gate exports` — verbatim wording pin.
- `network-plan carries the arrangement spread note text verbatim beside the axis note` — verbatim wording pin.

#### `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — kept (handoff classification boundary, malformed-refusal, effort-evidence refusal)

Removed cases:
- `names the missing network field before looking for effort evidence` — ordering detail variant of the kept malformed-handoff refusal.
- `any argument shape other than --handoff exits 2 with the usage line` — usage-shape detail.

#### `.claude/skills/_shared/libraries/site-design.test.ts` — kept whole-protection file (P11 injection/contact/CSS/nav guards); light trims

Removed cases:
- `the committed dark-only package converts to tokens accepted by the shared loader` — redundant positive control beside the kept `a valid package validates clean`.
- `the early returns parse no source: missing stylesheet or unresolved header yields no finding` — absent-input detail.
- `checkPackageCssContent reports nothing for a package holding only a refused photo property` — cross-rule interaction detail; both rules' positive refusal rows survive.

#### `.claude/skills/dev-render-satellite/test/favicon-marks.test.ts` — kept and trimmed (criterion 4 regression)

Kept unchanged: `the letter is drawn from the character's cmap glyph, not a glyph id`. Its recorded red/fix pair is in `issues/closed/satellite-favicon/favicon-render/implementation/report.md`, check.fix F3. The supporting imports/helpers remain; the unused PNG/catalog imports leave with their cases.

Removed cases:
- `catalog is 6 shapes x 4 accents in fixed shape-major order` — small catalog-order detail with no keep reason.
- `different shape, accent, letter or colours give different bytes` — small drawing-variation detail with no keep reason.

### Heavy-out — handed on unchanged, never judged here (42 files)

`page-measure-full-id.test.ts`, `page-measure-lifecycle.test.ts`,
`page-measure-runtime.test.ts`, `page-measure-text-style.test.ts`,
`page-measure.test.ts`, `satellite-site-capture.test.ts`,
`check-site-design-header-fit.test.ts`, `check-site-design-reachability.test.ts`,
`check-site-design-state-contrast.test.ts`, `check-site-design.test.ts`,
`dilutor-liveness-prepass.test.ts`, `favicon-e2e.test.ts`, `fixture-once.test.ts`,
`frozen-contact-package.test.ts`, `home-display-freshness.test.ts`,
`home-display-render.test.ts`, `jsonld-slot-fill.test.ts`,
`link-states-stylesheet.test.ts`, `local-qa-answer-attribution.test.ts`,
`menu-photo-release.test.ts`, `new-pooled-refusal.test.ts`,
`operator-photos-e2e.test.ts`, `package-desktop-nav.test.ts`,
`package-freeze.test.ts`, `package-menu.test.ts`, `package-nav-groups.test.ts`,
`package-output-signatures.test.ts`, `package-scriptless-menu.test.ts`,
`page-measure-case-browser.test.ts`, `persona-bounds.test.ts`,
`photo-display-bound.test.ts`, `photo-gate.test.ts`, `render-frozen-nav.test.ts`,
`render-frozen-tight-list.test.ts`, `render-frozen-titles.test.ts`,
`renderer-pair-release.test.ts`, `run-render-sites.test.ts`,
`site-address-binding.test.ts`, `site-dist-client-link.test.ts`,
`site-dist-frontmatter.test.ts`, `site-dist-photos.test.ts`,
`site-package-render.test.ts` — all owned by `cut-heavy-satellite`.

## Rebase and merge-readiness

Rebased onto `origin/main` (`ab23974682` chart(lean-tests): O1 addendum) before
merge as ordered. Post-rebase reader sweep:

- `package.json` `test:audit-satellite-network:unit` runs the audit test
  directory plus `_shared` libraries — every named file still exists; the
  lane passes post-rebase (final-audit: 178 pass / 0 fail, 11 files).
- `.claude/hooks/tests/verify-on-demand.txt` — no deleted file referenced.
- `.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts` — no
  satellite entries at all; nothing to fix.
- Tree-wide grep for every deleted test filename: zero readers. Two comments
  naming `site-package-rules-context.test.ts` (in
  `check-design-instructions.ts` and `design-instructions.test.ts`) were
  rewritten in commit `94bbdd68ce`; the coverage itself already lived in the
  kept first case of `design-instructions.test.ts`.

## Proof log

- baseline-audit (before trims): 160 pass / 0 fail across 12 files
- baseline-designhp: 256 pass / 0 fail across 15 files
- baseline-devrender: 105 pass / 0 fail across 11 files
- audit-after-trim: 139 pass / 0 fail across 9 files
- devrender-after-trim: 87 pass / 0 fail across 6 files
- designhp-after-trim2 (after all trims): 220 pass / 0 fail across 13 files
- biome lint over all touched trees: clean
- cheap-proof-full (framework:verify:cheap, full capture): exit 0, zero
  failures across all lanes (lint, typechecks, scans, wiring, spine tests)
- final-audit (post-rebase): 178 pass / 0 fail across 11 files
- final-devrender (post-rebase): 87 pass / 0 fail across 6 files
- final-designhp (post-rebase): 220 pass / 0 fail across 13 files

## Final yield (criterion 7)

All counts compare `ab23974682` with `721c49f63b`.

| Item | Deleted | Kept unchanged | Trimmed | Handed off unchanged |
| --- | ---: | ---: | ---: | ---: |
| Owned test files | 8 | 25 | 5 | 42 |
| Fixture data files in the three owned test trees | 0 | 72 | 0 | Included in kept count |
| Direct package script lines | 0 | 5 | 0 | Included in kept count |
| Area wrapper/stub package lines | 0 | 2 | 0 | Included in kept count |

One standalone harness helper, favicon-draw.ts, is deleted. Other helpers are unchanged.

Cases: 521 before trimming, 478 kept, 43 deleted (27 in deleted files and 16 in trimmed files), zero added and zero surviving expectations edited. The 42 handed-off files/cases are excluded from those case totals. The baseline is the three original area runs (160 + 256 + 105), and the final run executes every surviving in-scope file once (30 files, 478 cases). The deletion diff independently contains 43 removed direct test declarations and no added declaration. No parameterized declaration is deleted.

The 72 fixture data files are tracked files under fixtures/recordings/snapshots/testdata/goldens in the three skill test trees. None changed. Shared fixtures are unchanged. The five direct script lines are `test:photo-relevance-rule`, `test:audit-satellite-network:integration`, `test:homepage-design`, `test:render-satellite` and `test:audit-satellite-network:unit`. The two unchanged area wrapper/stub lines are `test:audit-satellite-network` and `test:audit-satellite-network:fixtures`. No package.json line changes in the leaf.

Inventory evidence: `check b-final-counts: 0 implementation/check-b-final-counts-1796630336067-2412651.log` and `check b-case-yield: 0 implementation/check-b-case-yield-1796630389381-2429494.log`.

Final area command: the following reproducible expansion of the owned-file selector. The selector reads the design's owned paths, excludes the report's 42 handed-off basenames and absent files, asserts 30 surviving files, then runs `bun test --isolate --parallel=1` on all 30 explicit paths. It changes no runner configuration or test cases. Result: `check b-area-green: 0 implementation/check-b-area-green-1796630357378-2404474.log`, 478 pass, 0 fail, 3951 expect calls, 57.67 seconds.

Before/after report evidence for F3: the rejected report said 9 trimmed files while listing 10 and counted design-step-log in both whole and trimmed. The current disjoint table accounts for all 80 paths. This repair changes lifecycle artifacts only, so it has no branch commit.

Configured verification on repaired head: `akrogon verify` returned setup 0 and cheap 0, `verify leaf 721c49f63bd9d53ecd3a4f0d8a522320b41c7659: green`. Kept logs: `implementation/check-setup-1796630444310-2449614.log` and `implementation/check-cheap-1796630454063-2449614.log`. F1/F2 red/green plants and cleanup are recorded in `../review-B.md`, check.repair.

```bash
akrogon run-check --name b-area-green -- python -c 'import pathlib,re,subprocess
leaf=pathlib.Path("/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-render-trim-area")
report=(leaf/"implementation/report.md").read_text()
heavy=set(re.findall(r"`([^`]+\.test\.ts)`",report.split("### Heavy-out")[1].split("## Rebase")[0]))
owned=re.findall(r"^- `([^`]+\.test\.ts)`",(leaf/"design.md").read_text(),re.M)
files=[p for p in owned if pathlib.Path(p).exists() and pathlib.Path(p).name not in heavy]
assert len(files)==30,(len(files),files)
print("Running "+str(len(files))+" surviving in-scope test files",flush=True)
raise SystemExit(subprocess.run(["bun","test","--isolate","--parallel=1"]+["./"+p for p in files]).returncode)
'
```
