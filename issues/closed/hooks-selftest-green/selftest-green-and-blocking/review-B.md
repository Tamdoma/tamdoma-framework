# Review B: selftest-green-and-blocking

Base: 1041e492db3b95d29946aa0674f2809d9f2160a3 (origin/main)
Reviewed head: a12ecf265565f673faed3e46826fb4db87e7c95e

## Diff inspected

Three files, 4 insertions, 1 deletion. No `issues/` paths on the branch. No AREA.md in the diff.

## Criteria check

1. `local-business-website.md` info-gathering `actor: user` — verified at line 18; `batch/batch-writer` still declared at line 48; diff touches nothing else.
2. `test-phase-actor.ts` 19/0 and `test-user-phase-gate.ts` 15/0 pass, assertions unchanged.
3. Mandate test skips dispatch for `subroutines` entries starting `batch/` with the required one-line reason comment. `affectedPhases` name assertion unchanged — `content-writing-execution` still asserted in `WEBSITE_UNIT_EXECUTION_PHASE_NAMES`. Advertising `mockups` subroutine assertion unaffected (no batch entries in that blueprint; confirmed no other shipped blueprint declares `batch/*` subroutines).
4. `font-setup.inputs.required.project_path` added in sorted position; no other list delta.
5. `bun run hooks:selftest` exit 0 (ran by B post-implementation); `hooks:parity` 34/0 and `contracts:verify` ok.
6. `issues/config.yaml` in the registered checkout now has `selftest` under `checks`, `advisory` removed, `test`/`test_changed` byte-identical — correctly kept off the leaf branch per `requireCodeOnly`.

## Findings

None. The diff is the minimal fixture alignment the design prescribes; no hook source touched.

## Nits

- Delegation was unavailable (no devin API key), so B implemented inline. Deviation from `implement: subagents` is environmental, recorded in the brief report, and the diff is small enough that worker overhead would have exceeded the work.

## Verdict

ready
