# Plan: meta-row-change

Synthesis from brief.md and design.md at base 7197f08c06. No brief/design conflicts found. Both `Open for the plan` items resolved below (D1, D2).

## Acceptance criteria (from the brief, before test derivation)

1. A direct-mode handoff for `test-audit-technical-seo` on route `apply-change` holding `meta_mapping_path` (a file on disk), an objective and `outputs.deliverable_dir` = the mapping's folder, with no `page_plan_path`, `wireframes_path`, `business_data_path` or `scope`, passes `validateHandoffSchema` and the handoff-resolver draft reports nothing missing.
2. Over the three recorded mappings (schema-spine `producer-local`, `producer-national`, ia-spine `seo-planning/ecommerce`) and one planning-template mapping without `## Summary`, the script applies `{route, field, value}` edits to the Quick Reference cell, the Page-by-Page block cell with its character count (`NN chars` and bare-number forms), and the Summary row's cells under a header naming the edited field (a number becomes the new length, the old H1 text becomes the new H1, any other cell stays); every other byte is unchanged; an unknown route exits non-zero naming it and leaves the file unchanged; `parseMetaMapping` reads the new values back.
3. The wrapper names the script as the only writer of the mapping and forbids `Edit`/`Write` on it. Unproven and stated: that a worker calls the script rather than editing the file (model stage, no recording).
4. The subroutine appears in SKILL.md's `## Subroutines` catalog, `context_loading.targets.subroutines` and `.claude/hooks/tests/context-loading-coverage.md`; `bun run skills:scan` and `bun run hooks:verify-libraries` pass.
5. The wrapper carries the plan-check rule: when `page_plan_path`, `wireframes_path` and `business_data_path` are all supplied it runs `check-seo-plan.ts` after the edit, otherwise the log states the plan check did not run.

## Decisions

- D1 — Script input shape is a JSON file of edits: `bun .claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts --mapping <meta-mapping.md> --edits <edits.json>`, where the edits file is `[{route, field, value}]` with `field` one of `title`, `description`, `h1`. Answers "argument list or a small JSON file of edits": meta text is long and carries punctuation; an argument list would push model-generated prose through shell quoting. The worker writes the file inside `outputs.deliverable_dir` (inside the write window) and may remove it after; the run's log records the edits.
- D2 — The write guard's window places the mapping in its own folder: `outputs.deliverable_dir` is the folder holding `meta_mapping_path` (the brief says so for criterion 1), so in-place rewrite of the mapping is inside the declared-output window. The edits file and the execution log land there or at `outputs.log_path` as usual.
- D3 — The script is TypeScript `scripts/apply-meta-row-edits.ts` run with `bun`, matching every existing script in the skill (11 of 11 are `.ts` run by bun; `skills:typecheck` covers it). It requires `_shared/libraries/meta-slice/meta-mapping.js` through `createRequire` exactly as `check-seo-plan.ts` does.
- D4 — Violation output comes from `test-verify/scripts/meta-plan-summary.js`'s own `planViolations` function, which gains an additive export (no behavior change). The script prints one line per changed route as `<route>: <comma-separated codes | none>` under a `plan_violations:` heading. No subprocess, no forked logic, no node dependency.
- D5 — Writes are raw byte-span replacements: the script scans raw pipe positions (outside `\|`-escapes, mirroring `splitMarkdownRow`), locates each target cell span and replaces only the bytes inside it. Every other byte of the file is unchanged by construction; the tests prove it with a whole-file byte-equality oracle built independently in the test.
- D6 — Cell/row location: Quick Reference row by `normalizeRouteKey` of its first cell, edited cell by the row cell equal to the old value; Page-by-Page block by scanning `### ` sections for the `**URL**` row whose route matches, then the row labeled `**Title Tag**`/`**Meta Description**`/`**H1**` inside it; Summary row by first cell under the `## Summary` heading. A target span that cannot be found is a nonzero exit naming the route, before any write (atomic: validate all spans for all edits first).
- D7 — Count rule: only for `title`/`description` edits, the first digit run in the block row's Notes cell becomes the new length, the rest of the cell bytes stay (`39 chars` → `<n> chars`, bare `37` → `<n>`). H1 edits touch no count. Summary rule: for each cell under a header lowercased-containing the edited field token (`title`, `description`, `h1` — `description` matches `Description Length`/`Description chars`/`Meta Description` shapes; `meta` is never a token), a pure-number cell becomes the new length, the exact old-H1 text becomes the new H1 (h1 edits only), anything else stays. A file with no `## Summary` section gets no summary edit and none is added.
- D8 — Exit contract: `0` success; nonzero (1) for a failed edit — unknown route, unfound span, or a `value` containing `|` or `\n` (either would corrupt every downstream markdown-table reader); nonzero (2) for unreadable inputs (`--mapping`/`--edits` missing or unreadable, unparsable mapping). The unknown-route error names the route on stderr. All validation happens before any byte is written.

### Sequencing note

`seo-audit-paths` (landed while this plan was written) touched `handoff-resolver.test.ts`; if its merge conflicts with this leaf's added case, the rebase keeps both cases — they append at disjoint anchors.

## Read-first paths

- `.claude/skills/test-audit-technical-seo/SKILL.md` — routes map, `## Subroutines` catalog, `context_loading.targets.subroutines` (475/500 lines)
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` — wrapper precedent (46 lines)
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — shared skeleton
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — `parseMetaMapping`, `normalizeRouteKey`, `splitMarkdownRow` semantics
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` — `planViolations` to export/reuse
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` — plan-check command shape and exit codes
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveReceivingManifest` (route's first entry's inputs replace the skill manifest)
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateRouteContracts`, `validateManifestInputs`
- `.claude/hooks/infrastructure/handoff-resolver.ts` — direct-mode draft, overlay `route`/`inputs`/`outputs`
- `.claude/hooks/tests/scan-context-loading.ts` — coverage regeneration (`library-target-uncovered`, `--check` drift)
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md`, `producer-national/output/meta-mapping.md`, `.claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/meta-mapping.md` — the three recorded mappings with their three distinct summary column sets
- `kit/planning-meta-mapping-template.md` — the template shape behind the no-summary fixture
- Lesson applied: `2026-09-13 bun-test-path-needs-dot-slash` — all `bun test` invocations use the `./` prefix; `2026-09-13 leaf-artifacts-authoritative-checkout` — this file and implementation artifacts live in the registered checkout's issues tree, never the worktree's.

## Needed interfaces

```
scripts/apply-meta-row-edits.ts (new, bun)
  argv: --mapping <path> --edits <path-to-json-edits-file>
  edits file: [{ "route": string, "field": "title"|"description"|"h1", "value": string }]
  stdout: "plan_violations:" then one "<route>: <codes|none>" line per changed route
  stderr: failure reason naming the route on failed edits
  exit: 0 applied | 1 edit failure | 2 unreadable input

test-verify/scripts/meta-plan-summary.js (edit: additive export)
  module.exports gains: planViolations

subroutines/targeted/apply-change.md (new wrapper) frontmatter:
  inputs.required: meta_mapping_path (type path)
  inputs.optional: page_plan_path, wireframes_path, business_data_path
  outputs: affected_files (array)
```

## File/criterion checklist by wave

Two independent units, wave 1, within the 3-per-wave cap. No shared test resource: each unit's verification touches disjoint files. Neither needs the other's output to land.

### Unit 1 — row-edit script (criterion 2)

Owns:
- `.claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts` (new)
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` (additive `planViolations` export)
- `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` (test committed at plan time)
- `.claude/skills/test-audit-technical-seo/kit/fixtures/meta-row-edits/no-summary.md` (fixture committed at plan time)

Verification: `bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` plus the whole skill test dir `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/` for sibling drift.

### Unit 2 — route wiring and admission (criteria 1, 3, 4, 5)

Owns:
- `.claude/skills/test-audit-technical-seo/subroutines/targeted/apply-change.md` (new)
- `.claude/skills/test-audit-technical-seo/SKILL.md` (routes map +1 line, catalog +1 row, context_loading +1 entry)
- `.claude/hooks/tests/context-loading-coverage.md` (regenerated by scan)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (case committed at plan time)
- `.claude/hooks/tests/handoff-resolver.test.ts` (case committed at plan time)

Verification: the two admission cases (commands below), `bun run skills:scan`, `bun run hooks:verify-libraries`, `bun run skills:typecheck` (script sits under skills).

Wrapper content requirements: thin wrapper over `_shared/subroutines/targeted/apply-change.md`; worker writes the new title/description/H1 text itself (using `libraries/on-page-elements-guide.md`, listed in its context_loading entry) and passes `{route, field, value}` edits to the script, which is the only writer of the mapping in this route — `Edit` and `Write` on the mapping are forbidden; when `page_plan_path`, `wireframes_path` and `business_data_path` are all supplied it runs `bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan <page_plan_path> --wireframes <wireframes_path> --business <business_data_path> --deliverables <deliverable_dir>` after the edit (exit 1 rows are repaired and rerun, exit 2 halts), otherwise the execution log states the plan check did not run. It documents the edits-file convention of D1.

Docs affected, one line each: `.claude/skills/test-audit-technical-seo/SKILL.md` (route, catalog row, context-loading entry); `.claude/hooks/tests/context-loading-coverage.md` (regenerated). No other doc is affected — `kit/quickref.md` describes context loading generically and names no routes.

## Criterion verification, conditions and red evidence

### Criterion 1 — admission of apply-change handoffs

Proof commands:
- `bun test --isolate --timeout=120000 ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern "apply-change route handoff holding only meta_mapping_path validates"` — boundary: live `validateHandoffSchema` against the mirrored real skill; state before: route unknown, `scope` required by the skill manifest; after: valid with none of page plan/wireframes/business data/scope present; catches: a wrapper that forgot inputs or a route never declared; size: seconds; rerun trigger: SKILL.md routes or wrapper inputs change.
- `bun test --isolate --timeout=60000 ./.claude/hooks/tests/handoff-resolver.test.ts --test-name-pattern "direct draft of the apply-change route"` — boundary: real resolver CLI in direct mode; after: `RESOLVED`, zero missing fields; catches: skill-manifest fallback that reintroduces `scope`; size: seconds; trigger: same.

Red evidence (intended-red, missing implementation — route absent):
- schema: `check plan-red-c1-schema: 1` — errors `phase-route-unknown: route apply-change is not declared in test-audit-technical-seo routes` and `Missing required input: scope`. Mechanism matches the second project's refusal: without the wrapper, admission demands the skill manifest's inputs.
- resolver: `check plan-red-c1-resolver: 1` — `draft should resolve: [{"key":"scope","status":"MISSING","source":"skill_manifest"...}]`, status MISSING not RESOLVED.

Conditions traced (value made → last use):
- "reports nothing missing" ← route entry `targeted/apply-change` + wrapper inputs manifest. Case: both proofs above. Violation demo: the absent implementation *is* the violation — the red runs show `scope` MISSING through the skill-manifest fallback.
- A `planning-local` regression guard exists in the same file family (`planning-local reports MISSING page_plan_path and wireframes` in the charting proof); the leaf adds no new negative case since the mechanism (`resolveReceivingManifest` reads only the route's first entry) is the same code path exercised by the positive case.

### Criterion 2 — script behavior over the recorded mappings

Proof command: `bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — boundary: the real script process against byte-copies of the three recorded mappings plus the no-summary fixture; state before: recorded bytes; after: whole-file byte-equality with an oracle computed independently in the test (parse-then-rebuild with single-space-padded rows, self-failing on fixture drift), plus `parseMetaMapping` read-back of new values; catches: drift between row/block/summary, count-form corruption, summary-rule errors, unknown-route writes, pipe/newline corruption; size: seconds; rerun trigger: script, fixture or summary-shape change.

Cases: T1 producer-local description (`NN chars` form, summary length cells, OVERCAP violation print), T2 producer-national H1 (`yes`/`none` summary cells stay), T3 ecommerce title (bare-number counts, summary `Title Chars` updates, H1-text cell stays), T4 template-without-summary (no summary written), T8 ecommerce H1 (summary H1-text cell becomes the new H1, numeric cells stay), T5 batch title+description in one file (atomic sequential edits), T6 unknown route solo and in batch, T7 pipe/newline values refused.

Red evidence:
- Missing implementation, all 8 cases: `check plan-red-meta-row-script-final: 1` — 7 fail (T7 passes vacuously, see below), module-not-found exit 1; the positive write cases fail on status 0 expected / 1 received.
- Condition D7/D8 summary-cell update, case T3, violating stand-in (naive string replacement, correct parse, discarded): `check plan-red-violation-summary-stale: 1` — byte diff `Expected | /shop/sencha | 48 | 155 |` vs `Received | /shop/sencha | 37 | 155 |` and the notes cell `37` unchanged: the stale-count/stale-summary violation fails byte equality.
- Condition D5 byte preservation: same diff — the oracle demands the whole file byte-equal, so any byte touched outside the three sanctioned cells fails; the violation class needs no separate stand-in because every positive case's oracle is the whole-file comparison (the stand-in wrote only the three semantic targets and still failed on untouched-byte staleness).
- Condition D10 no-summary file gets none, case T4, violating stand-in (inserts `## Summary`, discarded): `check plan-red-violation-summary-insert: 1` — `no Summary section may appear` expected false received true.
- Condition D9 unknown-route atomicity, case T6, and pipe/newline refusal, case T7, violating stand-in (writes file, exits 0, no validation, discarded): `check plan-red-violation-negative-lax: 1` — `expected non-zero exit, got 0` on both. T7 passed vacuously under the missing implementation, so this demonstration carries its red.
- Condition D4 violations reflect post-edit content, case T1, violating stand-in printing `plan_violations: none`: `check plan-red-violation-byte-stale-counts: 1` — expected stdout to contain `/services/drain-cleaning/` and `META_PLAN_DESCRIPTION_OVERCAP` (the new description is 176 chars; computed in-test as `T1_DESCRIPTION.length`).
- Batch atomicity (T5/T6): traced — D6 validates every route/span before the first write; a write-per-edit loop cannot leave a partially edited file because no write happens until all edits validate; the batch-unknown-route half of T6 fails if validation interleaves with writes.

Known limitation kept: values holding `\|` escaped pipes parse unescaped through `parseMetaMapping` but span-replacement rewrites the raw cell — for these fixtures no cell contains `\|`; a mapping whose edited cell holds escaped pipes would still write correct raw bytes since the whole cell content is replaced. Pipe/newline values are refused outright (D8).

### Criterion 3 — sole-writer declaration

Proof: the reviewing seat reads the wrapper (no test). Record for review: the wrapper text at `.claude/skills/test-audit-technical-seo/subroutines/targeted/apply-change.md`. Model-choice reading: that a worker calls the script rather than editing the file is a model stage — no test, no recording; stated as unproven, per the design's standing dissent (B's lower-weight objection stands unanswered). Function check that remains: the wrapper file exists and carries the prohibition.

### Criterion 4 — registration

Proof commands (existing, no new test): `bun run skills:scan` and `bun run hooks:verify-libraries` — both pass at base now and must pass after wiring; the scan regenerates coverage with `bun .claude/hooks/tests/scan-context-loading.ts` (no `--check`). Red proof is meaningless here (the commands pass trivially before the subroutine exists); the catch they apply after implementation is `library-target-uncovered`/`coverage-drift` on a missing or mismatched registration. Size: seconds; trigger: SKILL.md or subroutine tree change.

### Criterion 5 — optional plan-check rule

Proof: the reviewing seat reads the wrapper. Model-choice reading: the "the log states the plan check did not run" outcome is a model write — no case; the wrapper carries the exact rule and command so review can judge it. Function check: the wrapper names `check-seo-plan.ts` with all four flags.

## Wave plan for implement

Wave 1: Unit 1 and Unit 2 in parallel (2 workers). Serial-solo does not apply. No restart boundaries needed — every verification is seconds.

## Implementation notes

- Tests committed at plan time: `test/meta-row-edits.test.ts` (new), `kit/fixtures/meta-row-edits/no-summary.md` (new fixture), one added case in `validate-handoff-schema.test.ts` and one in `handoff-resolver.test.ts` — the commit carries `Test-Change:` trailers for the two existing files, one line each, naming what was added and that no existing expectation changed.
- The oracle helpers in `meta-row-edits.test.ts` were validated before commitment by a throwaway twin (`/tmp/meta-row-oracle-check/`, deleted after) printing per-case line diffs, each eyeballed against the fixtures: T1 3 lines (summary count 160→176, QR row, block row), T2 2 lines with the national summary byte-untouched, T3 3 lines, T4 2 lines, T5 4 lines.
- The fixture file `no-summary.md` derives from `kit/planning-meta-mapping-template.md` with placeholder routes filled; its own Handoff Notes avoid the literal `## Summary` so the absence assertion is not self-matching.
- 2026-11-28 (check.repair B): Apply the mapping-only input contract from brief criterion 1 and the design's refusal pitfall to the injected technical SEO quick reference as well. Read the generated `apply-change` context to verify that it points the worker to the route's input declaration without the whole-skill `scope` gate.

## Implementation notes

- 2026-11-28 check.fix round 1: review B handed two product repairs to A (review-B.md `Handed to A`), refining D6/D7 without changing locked decisions. (1) A `## Summary` table whose data rows match no mapping route is an aggregate summary (shape: `Check | Result`, present in the recorded producer-ecommerce and buffalo mappings): it carries no per-route cells, so the script applies no summary edit to it, preserves it byte-for-byte, and must not refuse the edit; per-route tables keep the existing missing-row failure. (2) The summary H1 match compares the cell content after markdown unescaping against the parsed H1, because `splitMarkdownRow` unescapes `\|` in parsed records while raw cells keep the backslash.
