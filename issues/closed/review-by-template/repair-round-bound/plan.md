# Plan: repair-round-bound

Slot A plan.synthesis, 2026-11-22. Leaf folder: issues/open/review-by-template/repair-round-bound.

## Decisions

- D1 (same-gate sibling set). `emit` counts earlier runs only when the run directory takes the log form: `basename(dirname(repairsArg)) === findings.gate_handoff_id`. Eligible earlier runs are the sibling directories of `dirname(repairsArg)` (same parent, excluding self) that hold both `findings.json` and `repairs.json`, and whose findings doc's `route` and `blueprint` equal the current findings doc's. Keying source is the sibling `findings.json` (the envelope carries `blueprint` but `route` only via optional `phase`); a dir whose `findings.json` or `repairs.json` is missing, unparseable or a non-object is skipped. Order is `repairs.json` file mtime ascending, ties broken by directory basename.
- D2 (what counts). A run "staged U for kind K" when its envelope's `repairs[]` holds an entry with `unit_id === U`, `kind === K` and `producer !== 'operator'` (Correction 2's non-operator clause; operator entries land in `operator_dispositions` today, but the guard stands for legacy/hand-staged envelopes). For every `repairs[]` entry of the current envelope, count the newest consecutive eligible siblings staging the same `{unit_id, kind}`; 2 or more means the current run is the third consecutive failing run and that `{unit, kind}` is exhausted. A sibling envelope that does not stage `{U,K}` ends the chain (fixed, sanctioned, moved to operator, or a `repairs: []` pass envelope); a dir with no envelope is skipped and does not break the chain (envelopes-only sequence).
- D3 (reused gate handoff id, the design's `Open for the plan:` item). A log-form run dir belongs to the run its basename names. When an existing `repairs.json` parses and its `gate_handoff_id` equals `basename(dirname(outPath))` but differs from the incoming findings' `gate_handoff_id`, emit fails `GATE_RECEIPT_ID_MISMATCH:<old>:<new>` and writes nothing — a second run under another id cannot silently merge its history into that run's receipt. A same-id overwrite stays allowed: a rerun reusing the same id is indistinguishable from a re-emit of the same run, remains one run in the sequence, and is counted once by its latest envelope (an id reuse that discards the earlier run under-counts, never over-counts — the safe direction). An existing envelope bound to any other id is foreign residue and the write proceeds. Non-log-form run dirs (`run_dir`, `report_dir`, `_variant-review`, the 08-review canonical dir) overwrite as today and are never counted — the basename check makes them ineligible, matching the design's stated limit.
- D4 (halt output). On exhaustion emit still writes its envelope (so `operator_dispositions` print and `checkGateRule` still refuses on non-empty `repairs`), prints `WRITTEN <path> <n>` on stdout, prints one `HALT: INCOMPLETE:<unit_id>:<kind>:<items joined '; '>` line per exhausted `{unit, kind}` on stderr carrying the current run's items, and returns exit 1.
- D5 (docs). `parallel.md` Repair Lane "Exits by cause" gains the gate-counted exit naming the HALT Protocol bound (`2 repair rounds`, `{#halt-protocol}`): a third consecutive failing run of the same gate on one `unit_id`+`kind` exits non-zero `HALT: INCOMPLETE` from `gate-repairs.ts emit`, and the lane stops for that unit until a run does not stage it. `mini-blueprint-plan.md` gains one pointer line under Plan Walking naming that Repair Lane exit and the bound. `test-verify/SKILL.md` epilogue's exit-1 contract gains the new case in one sentence — its current text claims exit 1 writes no `repairs.json`, false after this change. `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` and `rendered-variant-review.md` keep their claim intact (their run dirs are never the `<id>` form, so the new exit cannot occur there); left unchanged.
- D6 (stated limits carried). Counts are per kind, so a `rendered_review` round deferred behind `failing_checks` can halt on the first `rendered_review` run it appears in once two `rendered_review` stagings precede it. After a halt, any later failing run staging the same `{U,K}` halts again — the chain only ends at an envelope that does not stage it. Direct-mode verify runs never reach `emit` (`resolveHandoffPhaseDetailed` refuses `mode: direct`); mini-blueprint coverage waits on chart #816 per the design.
- D7 (conflict note). The brief says emit "exits non-zero ... naming each exhausted unit, its kind and its items" — Correction 3 says items come with each exhausted unit; D4 puts items in the HALT line and keeps the envelope byte-shape unchanged. No conflict with the locked design; brief and design agree.

## Read-first

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `emitRepairs`, `mapFindings`, `gateRunDir`, `gateReceiptDirs`.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — `runEmit`, `writeJson`, `rootRef`, `run`, scratch-repo helpers; new cases extend this file.
- `.claude/hooks/tests/harness/scratch-repo.ts` — `createScratchRepo`.
- `.claude/workflow/orchestrator/parallel.md` — Repair Lane, "Exits by cause".
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking.
- `.claude/skills/_shared/common-boilerplate.md` `{#halt-protocol}` — the bound's named source.
- `.claude/skills/test-verify/SKILL.md` — Repairs epilogue (emit exit contract).
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (already refuses non-empty `repairs`).
- `.claude/hooks/tests/repair-rule-text.test.ts` — existing literal-pin style for doc references.

## Interfaces

- No signature changes: `emitRepairs(findingsArg, repairsArg)`, `main`, `run-dir`, `write-findings` unchanged.
- New module-internal helpers in `gate-repairs.ts`: collect eligible sibling envelopes (readdir + parse findings/repairs + mtime), test `repairs[]` staging of `{unit_id, kind}` with `producer !== 'operator'`, consecutive count from newest. Reuse `isRecord`, `nonEmpty`, `fail`, `Finding`, `Envelope`.
- `fs` gains `statSync`; tests gain `fs.utimesSync` to pin envelope mtimes.

## Waves

Wave 1 (2 units, independent — disjoint owned paths, no shared test resource, no ordering):

- U1: `.claude/skills/_shared/scripts/gate-repairs.ts` (emit round bound + overwrite refusal). Test resource: `gate-repairs-adapter.test.ts` cases already committed by this pass.
- U2: `.claude/workflow/orchestrator/parallel.md` + `.claude/workflow/orchestrator/mini-blueprint-plan.md` + `.claude/skills/test-verify/SKILL.md` epilogue line.

Docs affected (one line each): `parallel.md` (exit named), `mini-blueprint-plan.md` (pointer), `test-verify/SKILL.md` (emit exit-1 contract sentence), `common-boilerplate.md` (none — bound already named), `halt.md` (none — `HALT: INCOMPLETE` exhaustion handling already reads it). No human docs affected.

Not serial-solo: wave 1 holds 2 units.

## Done-criteria proofs

- C1 (third consecutive run on `{U, rendered_review}` halts, envelope written, dispositions unchanged): T1 in `gate-repairs-adapter.test.ts` — two staged sibling runs (same route+blueprint `development-render-verify`, repairs stage `u-halt` with `rendered_review`, mtimes t1<t2) plus a findings doc in `<parent>/<id>/` whose fail findings stage `u-halt` `rendered_review` AND one `producer: 'operator'` `rendered_review` finding; run real emit; assert exit ≠0, stderr `HALT: INCOMPLETE` naming unit+kind+items, `repairs.json` written with repairs and `operator_dispositions` carrying the operator finding verbatim. Proof: `akrogon run-check --name repair-round-bound-tests -- bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts`. Size: seconds. Rerun trigger: emit or ROUTE_KINDS changes.
- C2 (kinds counted independently; only current-run kind halts): T2 — two siblings stage `u2` `failing_checks` only; current stages `u2` `rendered_review` only; assert exit 0 and no HALT. Same case covers D2's non-operator clause via a sibling repairs entry carrying `producer: 'operator'` staged twice for `u2` — still no halt.
- C3 (a non-staging envelope ends the chain): T3 — sibling a (t1) stages `u3`, sibling b (t2) does not stage `u3` (`repairs: []` pass envelope), sibling c (t3) stages `u3`; current stages `u3` → no halt (chain = 1). Includes a sibling dir with `findings.json` but no `repairs.json` placed newest (t4) to show a missing envelope does not break the chain; then a following staged run (t5) plus c makes 2 → next emit halts (chain restored proof for "skipped, not reset").
- C4 (other gate's envelopes not counted): T4 — two siblings staging `u4` with different `blueprint` (same route) and two more with different `route` (same blueprint); current stages `u4` → exit 0, no HALT.
- D3 cases (planned tests beside criteria): T5a foreign `gate_handoff_id` overwrite refused with `GATE_RECEIPT_ID_MISMATCH` and no write; T5b an outPath whose basename ≠ `gate_handoff_id` is never counted even with two staged siblings.
- C5 (docs name the exit and bound, pointer, no new fields): mechanical greps — `akrogon run-check --name repair-round-bound-docs -- sh -c 'grep -n "HALT: INCOMPLETE" .claude/workflow/orchestrator/parallel.md && grep -n "halt-protocol\|2 repair rounds" .claude/workflow/orchestrator/parallel.md && grep -n "Repair Lane\|halt-protocol" .claude/workflow/orchestrator/mini-blueprint-plan.md'`; no-new-field condition proven by `git diff` touching prose lines only (reviewed in report). Size: seconds.

## Condition tracing (per decision, beside the criterion it guards)

- C1/C2/C3/C4 bound conditions (D1–D3): count reachably breakable by kind mixup (T2 red under count-all-kinds break), by non-consecutive totals (T3 red under count-any-order break), by wrong gate key (T4 red under count-any-route/blueprint break), by wrong run-dir form (T5b red under basename-guard-removal break). Each red was shown on a temporary violation edit and recorded below before discard.
- Overwrite refusal (D3): T5a red against the unguarded writer (overwrites today).
- Dispositions preserved (C1 tail): asserted verbatim in T1.
- Ordering by mtime: proven inside T1/T3 by pinned `utimesSync` times opposite to name order where relevant.
- Pass-verdict current run: `envelope.repairs` empty → no exhausted pairs; traced — scan runs but yields none; existing adapter pass cases stay green.
- `operator_dispositions`-only sibling findings: land outside `repairs[]`, so they neither count nor break the chain — traced from mapFindings (operator entries never enter `repairs`); T2's operator-entry siblings cover the repairs-side guard.

## Red runs recorded at planning

Test file committed first on the leaf branch: `1ec08f3de4 test(framework): repair-round-bound emit cases`.

- `rrb-base-red` (exit 1): new tests on the pre-change emit — T1 red (`third consecutive staging run must exit non-zero, got 0`), T3 red (`two consecutive stagings make the third run halt`), T5a red (`a foreign-id overwrite must exit 1, got 0`). T2/T4/T5b are negative cases and pass on base; their condition reds are shown by the breaks below. Log: implementation/check-rrb-base-red-1795346170197-2135633.log.
- `rrb-break` (exit 1, deliberate violation — `stages` ignores kind/producer, `siblingRuns` drops the route+blueprint key, `consecutiveStagings` counts non-consecutive): T1 red (`u-halt` wrongly halts over a chain the newest envelope ended), T2 red (`HALT: INCOMPLETE:u2` on a rendered_review run after failing_checks stagings), T3 red (`HALT: INCOMPLETE:u3` past the non-staging envelope), T4 red (`HALT: INCOMPLETE:u4` on foreign-gate envelopes). Every planned condition the bound can break shows red. Log: implementation/check-rrb-break-1795346251419-2148085.log. Edit discarded.
- `rrb-break2` (exit 1, deliberate violation — log-form basename guard replaced by `true`): T5b red (`non-id-form run dir exits 0, got 1: HALT: INCOMPLETE:u6`). Log: implementation/check-rrb-break2-1795346261297-2149686.log. Edit discarded.
- `rrb-impl`, `rrb-final`, `rrb-postcommit` (exit 0): correct implementation green, all 42 tests, incl. restored-after-break runs. Logs: implementation/check-rrb-impl-1795346243353-2145990.log, check-rrb-final-1795346266716-2151255.log, check-rrb-postcommit-1795346291850-2155018.log.

The emit implementation is committed on the leaf branch (`aae11a7619`), after the test commit, since `akrogon phase implement` requires a clean worktree. The doc proofs (C5 greps) are deferred to implement since the doc edits land there.

## Restart boundaries

Not a slow-run leaf; each proof is an isolated test invocation.

## Implementation notes

- 2026-11-22 (B, F5). Record the operator dispositions that emit reports on exhaustion in the gate log, as required by design Correction 3's instruction that they still print. The repair command refuses a halted log before its normal print step.
