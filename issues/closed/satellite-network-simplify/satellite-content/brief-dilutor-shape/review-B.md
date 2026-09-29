# Review B: brief-dilutor-shape

Blind initial review from plan.md, design.md, implementation/report.md, and the lane diff. No debate artifacts exist (`debate: no`); none expected.

- Base: `1c45ab409a3c3baa1203ea5a039e54eb2745f7f8`
- Reviewed head: `fc8bbcde1` (2 files, +106/-2)
- Diff unchanged since implementation; verification evidence below was gathered on this head, no rerun needed.

## Decision and criterion check

- D1 projection: `siteInputs` types entries as `{url, title, source?, verified_at?}` and maps to `{url, title}` when building `dilutorsBySlug`. Downstream type unchanged. Malformed entries (missing url/title) still fail closed at D2 validation. Holds.
- D2 choke point: `briefJson` is the only brief constructor (exactly 2 call sites, lines 543 and 556, both inside the pre-write site loop); it validates before stringify. Ledger mutations, choice deletes, brief/manifest/assignment writes, and batch-lane create all run after the loop, so a halt writes nothing. Holds for fresh, cycle, and `dilutor_choice` briefs through the same function with no path-dependent branch.
- D3 loader: module-top `new Ajv2020({allErrors: true, strict: false})` compiling `SKILL_DIR/data/page-brief.schema.json`; same file and options as `assemble-page.ts`. `assemble-page.ts` untouched, no second schema copy (one `page-brief.schema.json` in `data/`). Holds.
- D4 halt: `PREP_BRIEF_SCHEMA_INVALID: <siteId>/<slug>: <instancePath> <message> (schema: <schemaPath>)` via the existing `halt` helper (exit 1, stderr), first Ajv error with safe fallbacks. Names site, slug, and schema path. Holds.
- D5/D6 tests: real prep spawned in tmp repos, no mocks of the unit under test. Provenance test asserts exact `{url, title}` keys, preserved values, and per-brief Ajv validity with assemble-page's options. Halt test asserts exit 1, the named error parts, absence of briefs/manifest/assignments/handoffs, and ledger byte-identical. Error-string assertions target a typed code with structured fields (fixed references), not prose. Red-then-green evidence pasted in the report. Hold.
- AC1-AC4: met. AC5: `prepare-briefs.test.ts` 19/19, skill dir 123 pass with 3 pre-existing failures (see N1), `test:satellite-fixture-network` pass (345 files, 0 mismatches), `hooks:typecheck` clean, targeted `tsc` on the script clean, `framework:verify` blocked by pre-existing failures (see N2).

## Design exclusions

Diff touches only the two owned files. Schema, plan-script, `assemble-page.ts`, and live-replay code untouched; no network calls, no paid API. Holds.

## Docs

No AREA.md in the diff, so no path-existence check applies. Opened `subroutines/phases/prep.md`: it describes flow only, and its "Any non-zero exit or HALT line stops the phase; report the printed code verbatim" already covers the new halt. SKILL.md and kit mention dilutors only as paths and flows. One line: no documented behavior changed.

## Findings

- N1 (reason: base-red, proven): 3 `phase-close.test.ts` failures (`effort-pin-missing` pretool block) reproduce identically with both touched files restored to base content; the test file does not reference prepare-briefs. Not this diff's defect.
- N2 (reason: base-red, same-inputs evidence): `framework:verify` stops at lint (10 errors, all `.claude/hooks/infrastructure/*`) and `skills:typecheck` (22 errors, all `dev-render-satellite/.../render-page.ts`); zero findings in either touched file, and `prepare-briefs.ts` is not in `skills:typecheck`'s input list, so the failing inputs are byte-identical to base by construction. AC5's literal `framework:verify` pass is unsatisfiable at base; "no new errors in touched files" holds.

No Fix: no wrong behavior, broken contract, or concrete maintainability defect found. Ponytail holds (installed dep, copied loader pattern, no new module or abstraction, minimal diff).

## Verdict

`nits`
