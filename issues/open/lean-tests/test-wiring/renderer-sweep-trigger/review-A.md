# Review A: renderer-sweep-trigger (initial, blind)

Base reviewed: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`. Reviewed head: `32b9f2a897b29989a341e16784ffc6d98c00fcb4`. Diff: 4 files, +424/−2 (new gate script 404 lines, package.json token swap + script line, on-demand entry, criterion-6 split +16/−1).

## Verification evidence read

- `akrogon verify` receipt: `verify leaf 32b9f2a897…: green` with `verify setup: 0` and `verify cheap: 0` (check-setup-1796413237502-790481.log, check-cheap-1796413275621-790481.log). Leaf-scope checks are setup+cheap; merge suite belongs to the land run.
- All 17 criterion-proof logs cited in `implementation/report.md` exist in `implementation/`; wall times in timings.jsonl match the report's quotes (sweeps 26-30 s, cheap 35.1/38.1 s).
- `test:wiring-checks` 372 pass inside the implement-end cheap run on the leaf head — criterion 6a record 1 is satisfied on the real leaf head, not only the worker tree.
- `framework:verify:cheap` membership verified live in package.json: `test:satellite-fixture-network` and `test:wiring-checks` present; `test:render-satellite` (core-lane-a) covers the binding file by directory glob; rest-d holds `test:renderer-sweep-gate` at the sweep's old position; `test:renderer-expectations` remains only as its own script definition (grep count: 1 occurrence).
- On-demand mechanism: `onDemandExcused`/`scriptFileTargets` in verify-aliases.test.ts yields exactly the added path for body `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`; entry format matches `readOnDemandList` (comment + path lines).
- Own concrete scenario on the leaf head, merge-shaped state: `env AKROGON_BASE=2aa27fdba9…` gate run → exactly `renderer-sweep: skip (base 2aa27fdba9…)` on stdout, exit 0, one scan note on stderr — `check review-a-gate-live: 0 implementation/check-review-a-gate-live-1796414556066-1557375.log`. Confirms the skip contract and scan-note behavior live, and confirms the leaf's own diff correctly does not trigger (gate machinery is not a sweep input — the locked D1 list).

## Diff judgment

- Gate script: decision algorithm matches D2/D5 exactly (runtime-first, diff triggers only when no runtime trigger, fail-closed on unset/failed diff, scan notes never trigger). Closure scan matches D3 (TS-AST, relative specifiers, require/dynamic-import forms, join-tail resolution probing repoRoot then ancestors, variable-only dynamics as notes). ENOBUFS maxBuffer fix is inside the planned means and recorded in plan.md Implementation notes.
- Under-trigger analysis: sweep inputs are closure files, expectation fixtures, `renderers/` trees (incl. `runtimes.json` inside them) — all covered. The known holes (package.json/bun.lock, non-closure data inputs) are the plan's recorded N2 items, operator-facing, not introduced by this diff. Scan-resolution edge cases (bare internal imports) verified absent: no tsconfig path aliases into the repo (only `fontkitten` → node_modules), no `.claude/`-rooted import specifiers anywhere in the closure tree, no symlinks inside `.claude` that would break logical-path matching against git diff output.
- Criterion-6 split: test A byte-identical to the original newest-version block (verified against base content); test B holds the earlier loop byte-identical behind the gate. Gate key is the committed diff — proven by the uncommitted/committed corruption pair (c6a logs). Fail-closed asymmetry in the test is correct: any decision uncertainty (unset base, broken git) runs the loop, never skips it. `releasePending()` correctly stays in test A only (it is the new-release precondition; the earlier-version loop does not need it).
- Output contract: skip is one stdout line naming the base, notes on stderr — matches criterion 4's shape; the c4 logs assert `stdout-lines=1` plus exact content.
- AREA.md files in diff: none. Docs: grep over `docs/`, AREA.md files, guides and the skill's SKILL.md finds no reference to the sweep's verify scheduling or the binding test's internal structure — the report's "no documented behavior changed" claim holds; one line recorded here per the review rule.

## Findings

### Fixes

None.

### Nits

- Nit 1 — the locked-decisions record for the ENOBUFS means-replacement in plan.md `## Implementation notes` names old means (1 MB default) and new means (256 MB) but not the two runs (red with old, green with replacement) the lifecycle rule's format requires; the evidence exists scattered in the worker validation logs (check-u1-worker and the u1-gate-* captures) but is not cited there. Deferred because the means change is a one-line `maxBuffer` inside the planned spawn, the correctness impact is nil, and the evidence exists in the leaf folder. Promoted to a Fix if a future leaf needs to rely on that audit trail and cannot reconstruct it.

## Verdict

`nits` — no Fix; every done-criterion carries cited boundary proof on the leaf head, the checks receipt is green, and the one nit is record-keeping formality.

No reusable lessons recorded: nothing here generalizes beyond the leaf (the ENOBUFS default is already mitigated in-place and documented in the one file that needed it).
