# Plan: gate-repairs

Direct synthesis (`debate: no`). Source: `brief.md`, `design.md`, and live surfaces in the worktree. No credentials named in the design (brief Needs is a logged-in Claude Code subscription, not an env value); no env check applies.

## Decisions

- D1: one shared adapter module `.claude/skills/_shared/scripts/gate-repairs.ts` (bun, no build step). It owns the 6-route table from the design mapping, the structured-findings schema, kind validation, and repairs.json writing. Pure `mapFindings(route, findings)` plus an `emit` CLI. Agent routes record a findings JSON then run the CLI; content-quality calls the function directly.
- D2: structured findings schema (the recorded, testable input): `{gate_handoff_id, blueprint, route, verdict: pass|fail|halt, output_dir, units_per_batch?, findings: [{unit_id, kind, items, path, ...route passthrough}]}`. Route-required passthrough keys are fixed per route: variant review keeps `spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path`; all other routes require `spec_path`.
- D3: repairs.json location per gate, declared in each gate's handoff contract (subroutine `outputs:` / SKILL contract) and derived from existing handoff fields only, so no envelope or validator change: content-quality goes to `outputs.report_dir`; variant review keeps `[output_path]/_variant-review/`; composition audit goes to the minted `run_dir`; every test-verify route goes to `dirname(outputs.log_path)`. Filename is always `repairs.json`.
- D4: write rules enforced in the adapter, fail closed: `pass` writes `repairs: []`; `fail` writes exactly the mapped failed units; `halt` writes no new file and leaves prior bytes untouched; an unmappable kind blocks with a named code plus the finding named and no file. Empty repairs exist only on acceptance.
- D5: kind mapping per route (resolves the fuzzy "other coverage violation"): content-writing-verify maps a missing required section to `missing_sections` and every other unit-content finding, including proper-noun mismatch, to `violations`; foundation maps extraction findings to `missing_fields` while component-coverage findings are unmappable (not extract-batch units); render maps every FAIL code of its four subroutines to `failing_checks` while plan-shape codes (`META_PLAN_AMBIGUOUS`, `META_PLAN_UNREADABLE`) are unmappable; content-quality maps per-file violations to `violations` and never repairs advisories; variant review keeps P1 to `functional` and P2 to `distinctness` with taste advisory; composition maps an unfilled slot to `missing_slots` while safety and shape findings are unmappable.
- D6: content-quality maps each violating file to its unit through a new required `inputs.manifest_path` (write-content `manifest.yaml`, matched on `units[].path`). A violating file with no manifest entry is unmappable under D4. `spec_path` passes through from the manifest unit.
- D7: composition audit is a new subroutine `phases/composition-slot-audit.md`, run from the default route when `handoff.phase` is `composition-maps-impeccable-audit`, with no blueprint edits. It applies the mechanical slot checklist from `kit/contracts.md` over the composition JSON (missing content authority, missing `image`/`images` slot on image variants, slot entries without `media_path`) and feeds findings to the adapter.
- D8: variant review reorders to measure, judge, summary plus `check-review-summary.ts` validation, repairs via the adapter, then verdict and log. `BROWSER_UNAVAILABLE` and second-convergence HALTs write no repairs file. `check-review-summary.ts` is unchanged.
- D9: `batch-lane.ts repair` gains one appended positional argument `<gate-handoff>` (existing 8 unchanged). Refusals fail closed with named codes on stderr and exit 1: missing `gate_handoff_id` in the envelope is `GATE_HANDOFF_ID_MISSING`; envelope id differing from the handoff's `id` is `GATE_HANDOFF_ID_MISMATCH`; a missing `outputs.log_path` is `GATE_LOG_MISSING`; a halted log is `GATE_LOG_HALTED`, reusing the skill-completion outcome rule (`logHasResidueCoverage` plus the HALT / `status: failed` test). A matching run with `repairs: []` is acceptance: zero handoffs, exit 0.
- D10: envelope is the batch-lane-module contract plus required non-empty `gate_handoff_id`. `output_dir` is repo-absolute with a leading `/` and each entry `path` is relative to it, matching `resolveOutdir`. `units_per_batch` is 1 for variant review and 8 elsewhere unless the gate passes an explicit value.
- D11: all adapter tests live in `.claude/hooks/tests/gate-repairs-adapter.test.ts`, so `hooks:selftest` and `hooks:verify` run them. One labeled `adapter:` block per route over recorded findings fixtures covers the four criterion-7 cases; the same file holds the criterion-3 unmappable block case and the criterion-6 stale-handoff refusal case, both driving the real CLIs. Skill fixture runners are untouched.
- D12: real invocation keeps six runs under `.temp/gate-repairs/<route>/` (gitignored, kept on disk): the script route via the real `run-test-content-quality.ts` CLI, the five agent and browser routes via one real subscription dispatch each on a fixture with one seeded fault. The implementation report lists each command and artifact path. Adapter tests claim mapping only, never model judgment.
- D13: `parallel.md` (Repair Lane, Batch Scripts, round-dispatch re-dispatch step, finalize bullet) and `sync-manifest.md` (Purpose, Process, Output) state the three signals: file presence is coverage, the worker log is outcome, the gate is acceptance. The repair invocation gains the gate-handoff argument. Brief line citations are resolved by content because batch-lane-module shifted lines. No sentence may read an existing file as accepted.
- D14: no guard, validator, or handoff-envelope change (Q19/Q20 intact). `checksums.json` gets a surgical update for the new hooks test file only, as the last write to the hook tree.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`, `.claude/hooks/AREA.md`
- `issues/open/batch-and-bash-lane/batch-lane-module/design.md` (CLI and data contract)
- `.claude/skills/_shared/scripts/batch-lane.ts` (repair, `resolveOutdir`, `resolveCap`)
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`fileReports[].violations`, `resolveReportDir`)
- `.claude/skills/test-verify/SKILL.md` (Step 4) and `subroutines/verify/` for the writing, foundation, and render routes
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (Steps 5-8)
- `.claude/skills/design-create-compositions/kit/contracts.md` (slot definition)
- The five batch-worker `SKILL.md` `batch.repairs` maps (allowed kinds)
- `.claude/workflow/orchestrator/parallel.md` and `handoff-schema.md`
- `.claude/skills/write-content/subroutines/finalize/sync-manifest.md`
- `.claude/hooks/infrastructure/log-coverage.ts` and `.claude/hooks/posttool/skill-completion.ts` (outcome rule)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (real-CLI test precedent)
- `learnings/LESSONS.md` (surgical checksums, `bun test ./` prefix, line-number drift)

## Needed interfaces

- `gate-repairs.ts` CLI: `bun .claude/skills/_shared/scripts/gate-repairs.ts emit <findings.json> <repairs.json>`. Exit 0 prints `WRITTEN <path> <unit-count>` on pass/fail verdicts or `HALT_NOOP` with no file on halt; exit 1 prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` on stderr with no file; exit 2 is usage.
- `mapFindings(route, findings)`: pure, returns the envelope object or throws `UnmappableFinding {route, code, unit_id}`. Route table keys are the six design rows; kinds are exactly the design `Kind` column.
- `batch-lane.ts` CLI: `repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>`. Refusal codes per D9 on stderr, exit 1.
- Content-quality handoff: `inputs.manifest_path` required, `type: path`, listed in `verified_inputs`.
- Findings schema: `{gate_handoff_id: string, blueprint: string, route: string, verdict: 'pass'|'fail'|'halt', output_dir: string, units_per_batch?: number, findings: Array<{unit_id: string, kind: string, items: string[], path: string} & Record<string, unknown>>}`.

## Acceptance criteria

1. Each of the six design-table routes writes `repairs.json` to its D3 directory at a terminal verdict, and each gate's handoff contract names that path.
2. Every written file matches the batch-lane-module envelope plus `gate_handoff_id`, and every entry kind is in the route's mapped set.
3. An unmappable finding blocks with the finding named and no repairs file; one test covers one unmappable finding.
4. Variant review writes repairs after its validated summary, never before.
5. Content-quality resolves violating files to unit ids through `manifest_path`.
6. Repair refuses a stale envelope, a missing gate log, and a halted gate log with named codes; one test replays an old failed round with a complete valid log against a newer gate handoff and is refused.
7. Per-route labeled adapter tests cover failing, passing, halt, and file-exists-failed-unit cases on recorded findings.
8. Six real invocations (one script, five subscription dispatches) on seeded-fault fixtures keep their `repairs.json` artifacts, and the report lists each command and path.
9. The cited `parallel.md` and `sync-manifest.md` passages state the three signals and none equates an existing file with acceptance.
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Checklist

Order: confirm dependency, adapter, repair check, gates, docs, tests, checksums, real runs, verification.

1. Confirm `batch-lane-module` is merged and rebase the worktree onto it before touching `batch-lane.ts`, `parallel.md`, or `sync-manifest.md` — dependency.
2. `.claude/skills/_shared/scripts/gate-repairs.ts` (new: route table, findings schema, `mapFindings`, `emit` CLI, D4 write rules) — criteria 1, 2, 3, 7.
3. `.claude/skills/_shared/scripts/batch-lane.ts` (append `<gate-handoff>` to repair, D9 checks reusing the skill-completion outcome rule) — criterion 6.
4. `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (require `manifest_path`, map files to units per D6, emit repairs through the adapter) — criteria 1, 2, 5.
5. `.claude/skills/test-content-quality/SKILL.md` and `subroutines/validation/run-content-quality.md` (manifest input, repairs output declaration) — criteria 1, 5.
6. `.claude/skills/test-verify/SKILL.md` (Step 4 epilogue: record findings, run adapter, declare repairs path) and the seven writing/foundation/render verify subroutines (finding-code to kind tables per D5, repairs output declaration) — criteria 1, 2, 3.
7. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (D8 reorder, repairs via adapter) — criteria 1, 2, 4.
8. `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (new, D7 checklist) plus the default-route phase branch and SKILL dispatch note — criteria 1, 2, 3.
9. `.claude/workflow/orchestrator/parallel.md` (three signals, repair invocation with gate handoff) — criterion 9.
10. `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` (coverage wording) — criterion 9.
11. `.claude/hooks/tests/gate-repairs-adapter.test.ts` (new: six labeled adapter blocks, unmappable block case, stale-handoff refusal case, missing/halted log cases) — criteria 3, 6, 7.
12. `.claude/hooks/checksums.json` (surgical update for the new test file only, last hook-tree write) — criterion 10.
13. Real-invocation fixtures and six runs under `.temp/gate-repairs/<route>/` with commands and artifact paths recorded — criterion 8.
14. `bun run hooks:typecheck`, `bun run hooks:verify`, and an ad-hoc `tsc --noEmit` over the two `_shared` scripts (outside hooks typecheck scope) — criterion 10.

Agent docs affected, one line each: `parallel.md` gains the three signals and the gate-handoff repair invocation; `sync-manifest.md` defines `complete` as generated coverage; test-verify `SKILL.md` Step 4 and its seven writing/foundation/render subroutines declare the repairs path and finding-to-kind tables; test-content-quality `SKILL.md` and `run-content-quality.md` declare the manifest input and repairs path; `rendered-variant-review.md` writes repairs after its validated summary; new `composition-slot-audit.md` plus the audit SKILL dispatch note define the slot gate. Human docs affected: none.

## Verification

- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` green; every route block label starts with `adapter:`.
- Real CLI probes: stale envelope against a newer gate handoff exits 1 with `GATE_HANDOFF_ID_MISMATCH`; missing log and halted-log probes exit 1 with their named codes; a matching `repairs: []` run exits 0 emitting zero handoffs.
- Content-quality probe: a fixture violating file absent from the manifest blocks with the file named and writes no repairs file.
- Doc probes: variant-review steps order summary validation before repairs; `parallel.md` and `sync-manifest.md` contain the three-signal sentences and no sentence equating file existence with acceptance.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass; checksums diff touches only the new test file's entries.

## Open limitation

The adapter trusts the findings the gate agent records: a misjudged unit id or a missed finding yields a well-formed but wrong repairs file. Adapter tests prove the mapping and the real runs prove one dispatch per route; neither proves model judgment on future runs.

## Dependencies

Blocked by `batch-lane-module`: implementation starts after its merge and rebase, because this leaf extends its repair command and rewords the two docs it already touched.

## Implementation notes (2026-09-26)

- D12 refined: real subscription dispatches run as `claude --print` from the worktree with subscription auth (no API key, no env value). The worker first probes auth with a trivial `--print` prompt; a failed probe returns a mismatch to B, who fails the phase with the operator action (log in the Claude Code subscription). Each dispatch prompt scopes the agent to its fixture dir for reads and writes.
- D9/D12 refined: repair-consumption probes must satisfy the logs-lane check, so they copy the `TAMDOMA_TEST_SPEC_ROOT` plus `/.spec/...` log-path precedent from `.claude/hooks/tests/batch-lane-fixtures.test.ts` instead of inventing log paths.

## Repair notes (check.fix round 1, 2026-09-26)

- The design gained an operator-approved "Envelope boundary" amendment (and brief criterion 10) after implementation: new `repairs-envelope.ts` with `parseRepairsEnvelope`, used by every envelope reader; the `[]` coercion for non-array `repairs` goes. Review-A F1 covers it.
- Boundary/parser refinements (no locked decision changed; the rejection list and routing are exact): `output_dir` absent or `""` normalizes to `""` so the merged `resolveOutdir` fallback survives; `units_per_batch` resolution (envelope, else config, else 8) moves verbatim into the boundary module as an exported helper used by both the parser and `batch-lane.ts create`, keeping the design interface exact with one implementation; `gate_handoff_id` presence moves to the boundary (`REPAIRS_ENVELOPE_INVALID:gate_handoff_id`), retiring `GATE_HANDOFF_ID_MISSING` — shape belongs to the boundary, run-binding (`GATE_HANDOFF_ID_MISMATCH`, log checks) stays in repair.
- Mixed full-plus-repair envelopes are rejected under the amendment (every entry needs `kind`); the pre-existing mixed test is reworked to assert passthrough plus the kind-less rejection instead.
- Phase-advance sequencing: the `repairs_with` close does not exist in the tree (that leaf is at plan.synthesis, blocked by gate-repairs), so this leaf delivers the parser, routes repair through it, and tests the shared boundary directly; the phase-advance leaf routes its close through the parser when built.
- Review-B F1-F3 (stale "no spec path" claims in `parallel.md` and `batch-scripts.test.ts`, contradictory `IMAGE_COVERAGE_NO_DIST` row) and the stale `whole-skill-default` catalog row (A Notes) are repaired in the same round. N1 (both) and A N1/N2 stay documented limitations.
