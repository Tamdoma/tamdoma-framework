# Review-A: hot-suite-concurrency

Base: `4f8e57992`. Reviewed head: `f0b33c78c` (U1 `b198731a3`, U2 `741ce20cd`, U3 `71b670527`, learnings `f0b33c78c`). Blind review; peer review not read.

## Scope checked

- Whole diff (`4f8e57992..f0b33c78c`, 6 files) against plan D1–D12, the 5 brief criteria, design exclusions, and the report.
- No `AREA.md` in diff. No doc page describes the self-test loop, the render-satellite flags, or the rest shape (grep over `.claude/**/*.md` + `docs/` empty): no documented behavior changed.
- Lesson claim checked against live code: `manifest-deterministic.test.ts:119-122` does run the full generator twice and `generate-checksums.ts:65` unconditionally writes — mechanism verified.

## Verification evidence

- Set arithmetic re-ran: rest-a(81) + rest-b(42) union == base rest(123), disjoint, order preserved; cut after `test:sb-runner-reporting`; emdash kit idx 8 < e2e idx 9 in rest-b; `framework:verify`/`fast` byte-identical to base; render script is the `--parallel=4` literal.
- `bun test --isolate ./verify-aliases.test.ts` → 11/11; `run-with-root-state-guard.test.ts` → 23/23.
- `test_changed` (parity + contracts:verify, AKROGON_BASE set) → green (contracts warns are the pre-existing backlink advisories).
- Existing-assertion changes (five→six lanes, single-rest→rest-a/b emdash) cite brief C4 + design D8, which the old shape contradicts — cited-source rule satisfied.
- Slow-lane reruns declined: variant (136 s, 15 cases) and render (376 s) lanes ran green inside the exit-0 record run on the split head, and the later learnings commit feeds no check (only comment references) — reuse is shown in the report with source commit.
- Design exclusions hold: per-child browsers (no reuse), flag-only render change (no `--concurrent`), `hooks:selftest` untouched apart from the alias-test file, no whole-run deadline.

## Findings

No Fixes.

- N1 (worker throw orphans): if `runSelfTestCase` threw after spawn (e.g. `JSON.parse` of a corrupt case json), `Promise.all` rejects while siblings run on, and the crashing parent would not await them. Deferred: no throw source observed — the json files are the runner's own just-written output and all `check()` functions return error lists; children are finite runs that self-terminate (bounded ~120 s), so the worst case is brief orphans, not a leak. Promote to Fix on: an observed orphan surviving a self-test crash, or a `check()` that throws.
- N2 (deadline/close race): if a child exits within ~0 ms before its deadline fires, the timer can mark it `timedOut` though it completed. Deferred: sub-millisecond window, self-test only, and the failure mode is a loud mislabeled FAIL (still non-zero exit), never a silent pass. Promote to Fix on: a flaky `timed out` label on a case whose output shows completion.
- N3 (record predates learnings commit): the C5 record ran at `71b670527`, one docs-only commit below head `f0b33c78c`. Accepted as reuse (learnings has no runtime readers — grep shows comment references only — so the commit feeds no stage). Promote to Fix on: any check or test discovered to read `learnings/` at runtime.

## Verdict

`nits` — C1–C5 proven, checks green, no wrong behavior, broken contract, or maintainability defect with concrete consequence today.

## Re-review after check.fix (2026-10-08)

Rebased head: `2b13ed493` on base `0892ca8e2`. `git range-diff 4f8e57992..f0b33c78c 0892ca8e2..2b13ed493` shows all four commits byte-equal to the reviewed ones; check.fix added no code commit. Check.fix evidence reviewed: base full-run comparison (base lanes green incl. audit 129.17 s; base exit 1 from the guard sentinel in a spec-less fresh worktree, not a test red — correctly not claimed as red-on-base), audit lane-alone green at head, and fresh full `framework:verify` at this head exit 0 wall 596 s (`implementation/fix-verify2.log` + sidecars) with variant 135.09 s / render 375.10 s / rest-a 247.76 s / rest-b 237.89 s. The merge-verify audit red stands as unattributed full-load flake with no mechanism implicating this diff; no Fix is warranted (uncertainty alone is not a Fix, and a passing rerun on the identical head is the available evidence). Prior findings N1–N3 stand unchanged; no new findings. Verdict: `nits`.
