# Intake: verify-load-flakes

## Scope

`framework:verify` tests that fail landings under parallel load pass reliably, without loosening them. One fix leaf, approved by the operator. Destination: registered repo framework.

## Provenance

- Operator: request relayed by the w-framework tab agent (hc t1xw) and pasted by the operator into door t1xr, 2026-11-18 ~15:05 CET. Session: operator door session 2026-11-17 t1xr (attended for this chart; autopilot ended 2026-11-18T12:44:00Z).

## Source: operator via t1xw, 2026-11-18

<hc from="t1xw">Operator approved charting one fix leaf for flaky framework:verify tests that fail landings under load (a different test fails each run, and the retry usually passes, so a landing takes about 25 min instead of 12). Failing tests seen 2026-11-18: (1) test:meta-content-coverage 'scroll-0 evidence is identical with and without card measurement' (18.6s) and 'image evidence records size, srcset choice...'; (2) test:satellite-update-discard 'reject 0.4.0 branch (criteria 3-5) > whole-network reject...' and '> all-open reject returns reenter null' (4.3s); (3) hooks:selftest 'verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names'. Evidence: ~/.akrogon/verify-passes/{7a0e9268,39b716f2} (bun-test-exit-cleanup, both red) and the accepted-residue-close run that went red at 14:01 CET then passed at 14:12. Goal: make these tests pass reliably under parallel load, not loosen them. Please chart and hand off.</hc>

## Agent findings (A, at open)

- Red run 7a0e9268 (sha 07c71ab3a1, 2026-11-18T13:13:58Z): `test:satellite-update-discard` `(fail) reject 0.4.0 branch (criteria 3-5) > whole-network reject on 0.4.0 ... (L1) [5119.65ms]` `this test timed out after 5000ms`, and `> all-open reject returns reenter null [4283.51ms]`; `framework:verify:core wall_time=635.0s exit_code=1` (`~/.akrogon/verify-passes/7a0e9268-8ee5-4926-8e5e-1754960039a3/out`).
- Red run 39b716f2 (same sha, 2026-11-18T13:26:02Z): `test:meta-content-coverage` `(fail) image evidence records size, srcset choice, lazy state, bytes and remote flags [0.59ms]` and `(fail) scroll-0 evidence is identical with and without card measurement [18646.71ms]`; `wall_time=640.4s exit_code=1`.
- `akrogon flaky` 2026-11-18: `scroll-0 evidence is identical with and without card measurement` 9 times, `image evidence records size, srcset choice, lazy state, bytes and remote flags` 5 times (latest 2026-11-17T21:07:55Z), `(script) hooks:selftest` and others once.

## Source: operator t1xr 2026-11-18T16:59:23Z

go autopilot full even signposts
