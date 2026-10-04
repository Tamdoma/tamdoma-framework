# Verdicts — W2-U4 test-content-quality + test-verify

Unit: W2-U4 (leaf test-cleanup-content-design). Owned surface:
`.claude/skills/test-content-quality/**`, `.claude/skills/test-verify/**`,
script lines `test:content-quality`, `test:report-coverage`,
`test:proper-noun-consistency`. Shared-owned and judged-but-not-edited:
`verify-redirect-continuity{,-fixtures}.ts` (step `test:redirect-continuity`).

## Baseline (step 1, D12)

All owned scripts and runnable unwired files green at worktree base:

- `bun run test:content-quality` → exit 0, 64 scenarios PASS
- `bun run test:report-coverage` → exit 0, 3 fixtures PASS
- `bun run test:proper-noun-consistency` → exit 0, 8 fixtures PASS
- `bun run test:redirect-continuity` (shared-owned step; judged) → exit 0,
  tsc clean + 26 fixtures PASS
- `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts`
  (unwired) → exit 0, 7 cases PASS
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`
  (unwired) → exit 0, "PASS meta-content-coverage smoke"

## D7 runner check

- `test-content-quality/test/run-fixtures.ts` — already I2 (collects every
  CaseResult, prints each PASS/FAIL, throws naming all failures). No conversion.
- `verify-proper-noun-consistency-fixtures.ts` — already I2 (collect-all loop,
  non-zero exit). No conversion.
- `verify-report-coverage-fixtures.ts` — already I2; rewritten as the
  contract check (RC rows), still collect-all.
- `verify-invariant-adherence-fixtures.ts` — deleted (INV rows).
- `test-meta-content-coverage.ts` — self-rolled runner that threw on its own
  first failure. Surviving checks converted to `bun:test` cases in
  `test/meta-content-coverage.test.ts` (bun:test collects all failures — the
  W1-U2 precedent). Criterion-3 proof added:
  `test/runner-aggregation.test.ts` seeds a file with two failing bun:test
  cases, runs `bun test`, asserts non-zero exit and both names.
- `verify-redirect-continuity{,-fixtures}.ts` — judged not edited; fixtures
  runner is already I2 (test() helper accumulates, exit 1 on any fail).

## Verdict table (D4 schema)

### test-content-quality — `test:content-quality` (test/run-fixtures.ts, 64 scenarios)

Every scenario calls production code (`runContentQuality`, `buildSpecIndex`,
`validateContentDepth`, `loadRules`, `generateAllowedSurfaceForms`,
`deriveSourceRecordKey`, or the real CLI via spawnSync). Expected answers are
hand-authored in the runner or fixture files, never derived from the code
under test.

| id | file | scenario | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|---|
| CQ-1 | test/run-fixtures.ts | clean-deliverable → pass, no violations | keep | required-behavior | baseline green; guards content-quality gate behavior |  | n/a | |
| CQ-2 | test/run-fixtures.ts | humanizer-violations → fail [chatbot-artifacts, em-dash] | keep | required-behavior | baseline green |  | n/a | |
| CQ-3 | test/run-fixtures.ts | paragraph-violations → fail [paragraph-structure] | keep | required-behavior | baseline green |  | n/a | |
| CQ-4 | test/run-fixtures.ts | mixed-with-safe-skip → pass | keep | required-behavior | baseline green |  | n/a | pv-skip honored |
| CQ-5 | test/run-fixtures.ts | orphan-skip-marker → fail [skip-marker-no-target] | keep | required-behavior | baseline green |  | n/a | |
| CQ-6 | test/run-fixtures.ts | render-ready-clean → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-7 | test/run-fixtures.ts | render-ready-authoring-label-leak → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-8 | test/run-fixtures.ts | render-ready-taxonomy-particle-leak → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-9 | test/run-fixtures.ts | render-ready-taxonomy-particle-leak-multi-word → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-10 | test/run-fixtures.ts | render-ready-h1-equals-primary-service → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-11 | test/run-fixtures.ts | render-ready-ambiguous-positive → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-12 | test/run-fixtures.ts | render-ready-conventional-title-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-13 | test/run-fixtures.ts | render-ready-conventional-title-wrong-route → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-14 | test/run-fixtures.ts | render-ready-conventional-title-nonlisted → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-15 | test/run-fixtures.ts | render-ready-conventional-title-terms → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-16 | test/run-fixtures.ts | meta-jargon-clean → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-17 | test/run-fixtures.ts | meta-jargon-body-fail → fail, six violations named with exact excerpts | keep | required-behavior | baseline green; excerpts name the violating surface for the repairs consumer |  | n/a | verbatim paragraph_excerpt asserted — contract is findings items rule:line:excerpt (run-content-quality.md step 13) |
| CQ-18 | test/run-fixtures.ts | meta-jargon-containing-word-pass → pass | keep | required-behavior | baseline green |  | n/a | containing-word not a term hit |
| CQ-19 | test/run-fixtures.ts | meta-jargon-metadata-boundary-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-20 | test/run-fixtures.ts | meta-jargon-pv-skip-fail → fail [meta-jargon] | keep | required-behavior | baseline green |  | n/a | skipped body still checked on seo surface |
| CQ-21 | test/run-fixtures.ts | meta-jargon-preserved-fail → fail [meta-jargon] | keep | required-behavior | baseline green |  | n/a | |
| CQ-22 | test/run-fixtures.ts | proper-noun-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-23 | test/run-fixtures.ts | proper-noun-bold-field-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-24 | test/run-fixtures.ts | proper-noun-frontmatter-table-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-25 | test/run-fixtures.ts | proper-noun-sentence-boundary-pass → pass | keep | required-behavior | baseline green |  | n/a | Japan non-record noun not flagged |
| CQ-26 | test/run-fixtures.ts | proper-noun-fail-name → fail [proper-noun-source] | keep | required-behavior | baseline green |  | n/a | |
| CQ-27 | test/run-fixtures.ts | proper-noun-fail-credential → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-28 | test/run-fixtures.ts | proper-noun-fail-affiliation → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-29 | test/run-fixtures.ts | proper-noun-ambiguous-positive → pass | keep | required-behavior | baseline green |  | n/a | alias resolves |
| CQ-30 | test/run-fixtures.ts | proper-noun-missing-data → HALT MISSING_INPUT | keep | required-behavior | baseline green |  | n/a | |
| CQ-31 | test/run-fixtures.ts | proper-noun-unreadable-evidence-halt → MISSING_INPUT naming accepted evidence formats | keep | required-behavior | baseline green; consumer: agent self-repair needs the accepted-formats list (proper-noun-source.md Evidence Formats) |  | n/a | halt-message content asserted |
| CQ-32 | test/run-fixtures.ts | proper-noun-suppression-marker → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-33 | test/run-fixtures.ts | proper-noun-ner-augmenter-hit → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-34 | test/run-fixtures.ts | proper-noun-multi-record-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-35 | test/run-fixtures.ts | proper-noun-multi-record-leak → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-36 | test/run-fixtures.ts | proper-noun-esq-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-37 | test/run-fixtures.ts | proper-noun-brand-honorific-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-38 | test/run-fixtures.ts | proper-noun-preserved-scope-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-39 | test/run-fixtures.ts | proper-noun-authored-scope-fail → fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-40 | test/run-fixtures.ts | content-table-paragraph-pass → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-41 | test/run-fixtures.ts | integration-content-conventions → pass | keep | required-behavior | baseline green |  | n/a | |
| CQ-42 | test/run-fixtures.ts | proper-noun-esq-normalization → key smith\|jane, forms include Esq. once | keep | required-behavior | baseline green |  | n/a | |
| CQ-43 | test/run-fixtures.ts | content-depth-core-fixtures → floors, fallbacks, out-of-scope | keep | required-behavior | baseline green |  | n/a | target=500→floor 300 etc. |
| CQ-44 | test/run-fixtures.ts | content-depth-directory-inference → per-directory floors | keep | required-behavior | baseline green |  | n/a | |
| CQ-45 | test/run-fixtures.ts | content-depth-advisory-run-pass → advisory counted, exit pass | keep | required-behavior | baseline green |  | n/a | advisories never block (spec) |
| CQ-46 | test/run-fixtures.ts | content-quality-missing-spec-match-halt → INVALID_UNIT_SPECS | keep | required-behavior | baseline green |  | n/a | |
| CQ-47 | test/run-fixtures.ts | content-depth-out-of-scope-no-advisory → no advisories | keep | required-behavior | baseline green |  | n/a | |
| CQ-48 | test/run-fixtures.ts | meta-description-fixtures → 150/160 pass, 161 fail, astral counts once | keep | required-behavior | baseline green |  | n/a | code-point cap |
| CQ-49 | test/run-fixtures.ts | meta-jargon-spec-fixtures → title/desc surfaces, voice exemption exactness | keep | required-behavior | baseline green |  | n/a | |
| CQ-50 | test/run-fixtures.ts | missing-seo-title-halt → INVALID_UNIT_SPECS | keep | required-behavior | baseline green |  | n/a | |
| CQ-51 | test/run-fixtures.ts | malformed-voice-halt → INVALID_UNIT_SPECS | keep | required-behavior | baseline green |  | n/a | |
| CQ-52 | test/run-fixtures.ts | missing-unit-specs-path-halt → MISSING_INPUT names unit_specs_path | keep | required-behavior | baseline green |  | n/a | |
| CQ-53 | test/run-fixtures.ts | content-depth-invalid-unit-specs-halt → INVALID_UNIT_SPECS | keep | required-behavior | baseline green |  | n/a | |
| CQ-54 | test/run-fixtures.ts | content-depth-invalid-content-origin-halt → INVALID_UNIT_SPECS | keep | required-behavior | baseline green |  | n/a | |
| CQ-55 | test/run-fixtures.ts | proper-noun-authored-no-candidate-no-evidence → pass, checked_rules carried | keep | required-behavior | baseline green |  | n/a | |
| CQ-56 | test/run-fixtures.ts | proper-noun-authored-candidate-no-evidence → MISSING_INPUT | keep | required-behavior | baseline green |  | n/a | |
| CQ-57 | test/run-fixtures.ts | content-depth-cli-exit-zero → exit 0 DONE pass | keep | required-behavior | baseline green; consumer: quickref exit-code contract |  | n/a | |
| CQ-58 | test/run-fixtures.ts | canonical-content-root-cli-pass → `/.spec/...` paths resolve via CLAUDE_PROJECT_DIR | keep | required-behavior | baseline green |  | n/a | |
| CQ-59 | test/run-fixtures.ts | absolute-report-dir-derived → reports land under testing/content-quality/<project> | keep | required-behavior | baseline green; consumer: quickref report path contract |  | n/a | |
| CQ-60 | test/run-fixtures.ts | spec-rooted-cli-derived → same derivation through CLI | keep | required-behavior | baseline green |  | n/a | |
| CQ-61 | test/run-fixtures.ts | explicit-report-dir-respected → outputs.report_dir wins | keep | required-behavior | baseline green |  | n/a | |
| CQ-62 | test/run-fixtures.ts | trailing-slash-nested-derived → trailing slash + nested root still derive | keep | required-behavior | baseline green |  | n/a | |
| CQ-63 | test/run-fixtures.ts | quarantine-derived-halt → exit 2, QUARANTINED, failed dir named | keep | required-behavior | baseline green; consumer: 08-content-quality.failed.* quarantine contract |  | n/a | |
| CQ-64 | test/run-fixtures.ts | quarantine-derived-validation-failure → exit 1, no quarantine on fail | keep | required-behavior | baseline green |  | n/a | |
| CQ-65 | test/run-fixtures.ts | empty-skip-reason → CLI exit 2 EMPTY_SKIP_REASON + quarantine | keep | required-behavior | baseline green |  | n/a | |
| CQ-66 | test/run-fixtures.ts | uncalibrated-blocking-rule → VALIDATOR_RUNTIME_FAIL | keep | required-behavior | baseline green |  | n/a | |
| CQ-67 | test/run-fixtures.ts | invalid-handoff-exit → exit 2 INVALID_HANDOFF, clean stderr | keep | required-behavior | baseline green |  | n/a | |
| CQ-68 | test/run-fixtures.ts | report-location → reports written under derived testing dir | keep | required-behavior | baseline green |  | n/a | |
| CQ-69 | test/run-fixtures.ts | report.md shape assertion | merge-or-replace | required-behavior | asserted exact methodology sentence + section names; rewritten to `## Summary` + `## Files` presence (parsed meaning of "grouped operator report", kit/quickref.md) | same expectRun assertion rewritten (this row) | I4-CQ1 | D6 rewrite |
| CQ-70 | test/fixtures/**/expected.json (11 files) | stale expected-answer files | delete | none | zero references in run-fixtures.ts, scripts, docs; expectations live in expectRun call sites |  | I4-DAT1 | leftover data from an earlier runner shape |

### test-verify — `test:report-coverage` (scripts/verify-report-coverage-fixtures.ts + kit corpus)

| id | file | scenario | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|---|
| RC-1 | scripts/verify-report-coverage-fixtures.ts | WHO rendered without audience layer → FAIL SOCIAL_LAYER_MISSING | merge-or-replace | required-behavior | old proof was a test-local reimplementation of the .md decision table; subroutine is agent-executed markdown so the check could never catch a real gate break (I4-RC1 red run) | rewritten file asserts the .md contract + corpus coherence (this file) | I4-RC1 | case lives on as corpus `fail/case.json` |
| RC-2 | scripts/verify-report-coverage-fixtures.ts | WHO rendered with audience layer → PASS | merge-or-replace | required-behavior | same | same | I4-RC1 | corpus `pass/case.json` |
| RC-3 | scripts/verify-report-coverage-fixtures.ts | WHO not rendered → PASS (vacuous) | merge-or-replace | required-behavior | same | same | I4-RC1 | corpus `pass-vacuous/case.json` |
| RC-4 | kit/fixtures/report-coverage/{fail,pass,pass-vacuous}/case.json | corpus inputs | keep | required-behavior | named by report-coverage.md "Fixture coverage:" and consumed by the new contract check |  | n/a | spec example material |

### test-verify — `test:proper-noun-consistency` (scripts/verify-proper-noun-consistency-fixtures.ts + kit corpus)

Runner imports production `deriveSourceRecordKey` + `generateAllowedSurfaceForms`
from test-content-quality/scripts/proper-noun-core.ts and exercises
surface→key resolution semantics the content-quality runner does not cover
(cross-phase key divergence, hyphen-variant brittleness, credential and
affiliation mismatch, silent-phase convergence).

| id | file | scenario | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|---|
| PN-1 | scripts/verify-proper-noun-consistency-fixtures.ts + kit case | pass — same record both phases, alias resolves | keep | required-behavior | baseline green; exercises production surface forms |  | n/a | |
| PN-2 | same | pass-convergence — display name vs alias converge on one key | keep | required-behavior | baseline green |  | n/a | |
| PN-3 | same | pass-design-silent — empty design side passes | keep | required-behavior | baseline green |  | n/a | |
| PN-4 | same | pass-writing-silent — empty writing side passes | keep | required-behavior | baseline green |  | n/a | |
| PN-5 | same | fail-name-mismatch — two records, one surface each → key mismatch | keep | required-behavior | baseline green |  | n/a | |
| PN-6 | same | fail-credential-mismatch — unresolvable credential surface → UNRESOLVED | keep | required-behavior | baseline green |  | n/a | |
| PN-7 | same | fail-affiliation-mismatch — unresolvable affiliation → UNRESOLVED | keep | required-behavior | baseline green |  | n/a | |
| PN-8 | same | fail-brittleness — hyphenated vs spaced display name resolves to same key; alias-side match catches divergence | keep | required-behavior | baseline green; unique coverage of hyphen normalization in generateAllowedSurfaceForms |  | n/a | |

### test-verify — shared-owned files (judged, not edited; step `test:redirect-continuity`)

| id | file | scenario | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|---|
| RD-1 | scripts/verify-redirect-continuity.ts | production verifier | keep | required-behavior | consumed by fixtures runner + `verify/redirect-continuity.md`; tsc + 26 tests green |  | n/a | never edited (D2) |
| RD-2 | scripts/verify-redirect-continuity-fixtures.ts | passing map classifies every 200 and lists exclusions | keep | required-behavior | green |  | n/a | |
| RD-3 | same | coverage report requires coverage_basis, census scope | keep | required-behavior | green |  | n/a | |
| RD-4 | same | unclassified crawled 200 fails | keep | required-behavior | green |  | n/a | |
| RD-5 | same | missing and stale dist redirects fail | keep | required-behavior | green |  | n/a | |
| RD-6 | same | nonterminal targets and absent live routes fail | keep | required-behavior | green |  | n/a | |
| RD-7 | same | missing required target fails schema validation | keep | required-behavior | green |  | n/a | |
| RD-8 | same | unresolved or unconfirmed exclusions never freeze | keep | required-behavior | green |  | n/a | |
| RD-9 | same | freeze decision evidence itemizes exclusions and unresolved | keep | required-behavior | green |  | n/a | |
| RD-10 | same | external HTTPS target passes without local terminal | keep | required-behavior | green |  | n/a | |
| RD-11 | same | duplicate normalized map sources rejected | keep | required-behavior | green |  | n/a | |
| RD-12 | same | chains and loops fail independently | keep | required-behavior | green |  | n/a | |
| RD-13 | same | non-301 rules and slash omissions fail | keep | required-behavior | green |  | n/a | |
| RD-14 | same | rules outside the approved map fail | keep | required-behavior | green |  | n/a | |
| RD-15 | same | noncanonical emitted sources fail closed, canonical pass | keep | required-behavior | green |  | n/a | |
| RD-16 | same | file-like sources emit no slash variant | keep | required-behavior | green |  | n/a | |
| RD-17 | same | dynamic Astro routes stay explicit proposal patterns | keep | required-behavior | green |  | n/a | |
| RD-18 | same | mapping decisions materialized once, proposal consumes canonical JSON | keep | required-behavior | green |  | n/a | |
| RD-19 | same | rule budget accepts 2000, rejects 2001+ | keep | required-behavior | green |  | n/a | |
| RD-20 | same | custom Worker routing covered paths fails closed | keep | required-behavior | green |  | n/a | |
| RD-21 | same | origin mismatch and missing Wrangler config fail closed | keep | required-behavior | green |  | n/a | |
| RD-22 | same | CSV parser preserves quoted commas and escaped quotes | keep | required-behavior | green |  | n/a | |
| RD-23 | same | SEO Spider inventory requires latest, manifest, raw export, keeps only 200 | keep | required-behavior | green |  | n/a | |
| RD-24 | same | query-bearing crawl URLs retain provenance, emit path-only rules | keep | required-behavior | green |  | n/a | |
| RD-25 | same | redirect inventory invokes old-origin crawl, uses URL-slugged root | keep | required-behavior | green |  | n/a | |
| RD-26 | same | inventory fails loudly when the old-origin crawl fails | keep | required-behavior | green |  | n/a | |
| RD-27 | same | inventory fails closed when crawl output incomplete | keep | required-behavior | green |  | n/a | |
| RD-28 | kit/schemas/redirect-coverage-report.schema.json | report schema consumed by validateCoverageReport | keep | required-behavior | exercised by RD-3 |  | n/a | |

### test-verify — unwired files

| id | file | scenario | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|---|
| INV-1 | scripts/verify-invariant-adherence-fixtures.ts | artifact-matrix passes when every target is an output | open | none | spec-local copy cannot prove criterion 2 (no live evaluator); restored and wired under `open` per B's F3 |  | I4-INV | restored + wired `test:invariant-adherence` |
| INV-2 | same | artifact-presence passes when target exists | open | none | same |  | I4-INV | |
| INV-3 | same | direct no-workspace run unchanged | open | none | same |  | I4-INV | |
| INV-4 | same | mini-blueprint carries invariant refs | open | none | same |  | I4-INV | |
| INV-5 | same | missing declaration fails | open | none | same |  | I4-INV | |
| INV-6 | same | superseded declaration yields to successor | open | none | same |  | I4-INV | |
| INV-7 | same | unsupported recipe kind fails | open | none | same |  | I4-INV | |
| INV-8 | kit/fixtures/invariant-adherence/** (7 case.json) | corpus inputs | open | none | consumer is the restored runner |  | I4-INV | |
| MC-1 | scripts/test-meta-content-coverage.ts | extractor JSONL baseline (byte-exact stdout) | merge-or-replace | required-behavior | exact stdout incl. key order; consumer `meta-content-coverage.md` parses JSON records | test/meta-content-coverage.test.ts `extract-meta-slice JSONL carries parsed meta fields per built route` | I4-MC1 | D6 rewrite to parsed meaning |
| MC-2 | same | meta-mapping overlay case | merge-or-replace | required-behavior | exercised shared parseMetaMapping | same test file, `meta-mapping parser reads primary keyword overlay` | I4-MC1 | |
| MC-3 | same | meta-plan-summary case | merge-or-replace | required-behavior | exercised real CLI | same test file, `meta-plan-summary emits plan rows, over-cap violations, and rendered rows` | I4-MC1 | |
| MC-4 | same | discovery paths (unresolved/ambiguous/found/nested) | open | none | spec-local procedure cases; no provable survivor — restored at scripts/test-meta-content-coverage-cases.ts, wired into `test:meta-content-coverage` |  | I4-MC2 | restored + wired |
| MC-5 | same | runCase duplicate description → META_DESCRIPTION_DUPLICATE | open | none | same |  | I4-MC2 | |
| MC-6 | same | runCase plan mismatch → META_PLAN_MISMATCH:title | open | none | same |  | I4-MC2 | |
| MC-7 | same | runCase missing h1 → META_H1_EMPTY | open | none | same |  | I4-MC2 | |
| MC-8 | same | runCase over-cap title → META_TITLE_OVERCAP:84 | open | none | same |  | I4-MC2 | |
| MC-9 | same | runCase indexable 404 → META_ERROR_PAGE_INDEXABLE | open | none | same |  | I4-MC2 | |
| MC-10 | same | runCase passing baseline → PASS | open | none | same |  | I4-MC2 | |
| MC-11 | test/meta-content-coverage.test.ts (new) + test/runner-aggregation.test.ts (new) | converted kept checks + D7 two-failures proof | keep | required-behavior | 3 tests green; aggregation test names both seeded failures, non-zero exit |  | n/a | conversion of MC-1..MC-3; wiring via I3-1 |
| JS-1 | scripts/extract-css-classes.js | production CLI | keep | required-behavior | consumer: css-output-coverage.md step 3 builds css_classes via this script |  | n/a | not a test file; survives as a tool |
| JS-2 | scripts/extract-meta-slice.js | production CLI | keep | required-behavior | consumers: meta-content-coverage.md step 72, meta-plan-summary.js, meta-slice.md |  | n/a | covered by MC-1 test |
| JS-3 | scripts/meta-plan-summary.js | production CLI | keep | required-behavior | consumers: meta-content-coverage.md + three test-audit-technical-seo planning subroutines |  | n/a | covered by MC-3 test |

## Seeded-break records (I4)

### I4-RC1 — report-coverage self-referential runner

- check: verify-report-coverage-fixtures.ts (old runFixture loop)
- guard: the WHO/social-layer gate declared in verify/report-coverage.md
- break: weakened the spec — "both sections 3 and 4 carry" → "either section 3
  or 4 carries"; "either section 3 or section 4 lacks" → "both sections 3 and
  4 lack" (gate semantics inverted)
- red-cmd: `bun run test:report-coverage` after the break
- red-output: `Results: 3 passed, 0 failed` — the spec break is invisible; the
  old check verified only its own copy
- green-cmd: `bun run test:report-coverage` on the rewritten contract check,
  same break applied → `[FAIL] spec requires both audience sections`,
  `[FAIL] spec fails when either audience section lacks the layer`, exit 1;
  after `git checkout` restore → `Results: all checks passed`, exit 0
- note: replacement landed green in the same commit before the old logic was
  removed (D5).

### I4-INV — invariant-adherence unwired self-runner

- check: verify-invariant-adherence-fixtures.ts
- guard: the recipe dispatch declared in verify/invariant-adherence.md
- break: "every declared target must appear" → "any declared target may
  appear"; "must hard-fail" → "should warn"
- red-cmd: `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts`
- red-output: `Results: 7 passed, 0 failed` — break invisible; file deleted
  with its kit corpus (its only consumer; the .md names no fixture coverage)
- green-cmd: `bun run test:report-coverage && bun run test:proper-noun-consistency && bun test ./.claude/skills/test-verify/test/` after deletion
- green-output: all green
- criterion-2 disposition (check.fix round 3, after B rejected token checks): the runner and corpus are RESTORED and wired (`test:invariant-adherence`), verdict `open` — the brief's missing-evidence verdict, since no live evaluator exists to prove a survivor. The spec-contract check on recipe-kind/code/reference integrity stays as an extra layer (does not satisfy criterion 2 by itself, per B's F3 round-2).

### I4-MC1 — extractor byte-exact baseline rewrite (D6)

- check: extract-meta-slice JSONL assertion
- guard: emitted records carry route/title/description/h1_count/
  h1_first_nonempty_text/robots_content per built route
- break: reordered keys in the emitted record inside
  _shared/libraries/meta-slice/index.js (title/description order swap)
- red-cmd (old assertion semantics): byte stdout compare → would fail on
  order drift while meaning is unchanged — the brittle part removed (D6)
- green-cmd: `bun test ./.claude/skills/test-verify/test/meta-content-coverage.test.ts`
  with the reorder applied → 3 pass (record equality is order-insensitive)
- second break: dropped `robots_content` from the record → 2 fail
  (extractor test + meta-plan-summary test both catch it)
- restored via `git checkout`; final run green

### I4-MC2 — spec-local meta-content assertions

- check: runCase*/assertDiscoveryPaths in test-meta-content-coverage.ts
- guard: the decision procedure declared in verify/meta-content-coverage.md
- break: "at or below 60 characters" → "600 characters"; "exact-string
  uniqueness" → "prefix uniqueness"
- red-cmd: `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`
- red-output: `PASS meta-content-coverage smoke` — break invisible; the cases
  verified only their own reimplementation; deleted
- green-cmd: `bun test ./.claude/skills/test-verify/test/` after rewrite
- green-output: 4 pass
- criterion-2 disposition (check.fix round 3): the spec-local procedure cases are RESTORED at `scripts/test-meta-content-coverage-cases.ts` (identical coverage: discovery paths + all runCase procedures), wired into `test:meta-content-coverage`, verdict `open`. The spec-contract layer (emitter codes ⊆ declared FAIL codes, repairs-mapping completeness) stays as reference integrity, not criterion-2 proof.

### I4-RC1-F2 — report-coverage spec contract rewritten for fixed references (B's F2)

- check: specChecks inside verify-report-coverage-fixtures.ts (W2-U4 rewrite)
- defect found by B: nine assertions pinned whole sentences, so a wording
  change preserving the rule failed — reintroducing the prose coupling the
  brief forbids. Proven: `both sections 3 and 4 carry` → `each of sections 3
  and 4 carries` flipped exit 0→1 while the rule stood.
- repair (check.fix): sentence assertions removed. The spec check keeps only
  fixed references — `SOCIAL_LAYER_MISSING`, `coverage_basis` line, corpus
  path — moved to `checkReportCoverageSpec` in verify-spec-contracts.ts;
  corpus coherence (parseable cases, declared sections within {3,4,11,15},
  `expect_code` known, at least one PASS and one FAIL case) moved to
  `checkReportCoverageCorpus`. The wording-equivalence seeded break above now
  PASSES (`equivalent wording change passes the check`), and a real contract
  break — renaming `SOCIAL_LAYER_MISSING`, dropping `coverage_basis` — fails.
- round-3 addition for F3: new corpus case `pass-single` (WHO rendered,
  audience_social_sections=["3"], expect FAIL/SOCIAL_LAYER_MISSING) pins the
  both-sections gate against an either-carries weakening — the exact semantic
  drift B demonstrated.
- round-4 survivor proof (B's F3 re-check): the gate quantifier is now
  declared as data in the spec frontmatter (`gate: both` | `either` |
  `vacuous-pass`). `checkReportCoverageCorpus` computes every corpus verdict
  under the declared gate, so a spec edit weakening the quantifier flips
  `pass-single` (and `fail`) red. Seeded breaks: `gate: both`→`gate: either`
  and removing the `gate:` field both fail (spec-contracts.test.ts, 15/15
  green on real spec). RC-1..RC-3 keep `merge-or-replace`; the survivor is
  the corpus evaluation under the declared gate plus the fixed-reference
  spec checks.
- wired: `test:verify-spec-contracts` added to package.json and to
  `framework:verify:core` after `test:meta-content-coverage`.

### I4-CQ1 — report.md methodology string (D6)

- check: reportHasShape inside expectRun (runs on every content-quality case)
- guard: report.md is the "grouped operator report" (kit/quickref.md)
- break: reworded the Methodology sentence in content-quality-core.ts
- red-cmd (old assertion): `bun run test:content-quality` → would fail on a
  prose-only reword — the brittle part removed
- green-cmd: `bun run test:content-quality` with the reword applied →
  all scenarios PASS (report still carries `## Summary`/`## Files`)
- green-cmd (restored): after `git checkout` → green

### I4-DAT1 — stale expected.json files

- check: none existed — 11 fixture-side expected.json files had no reader
- break: none applicable (data, not a check; per D-05 precedent)
- red-cmd: `grep -rn 'expected.json' .claude/skills/test-content-quality/`
- red-output: matches only inside fixture dirs themselves; no reader
- green-cmd: `bun run test:content-quality` after `git rm` → 64 scenarios PASS

## package.json changes

None of my three script lines changed — the report-coverage rewrite keeps the
same target path. One wiring proposal emitted for the kept converted test file:
`implementation/pkg-proposals-tcq.md` (add `test:meta-content-coverage`).

## Zero-test owned folders (D10)

None — both owned folders carry test files.
