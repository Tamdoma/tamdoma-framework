# Silent pass merged notes, 2026-10-11

## Q1 Checks that pass when they could not run
- Pick (A,B,C): fail directly with the missing thing named. The gate only reads exit codes (run-verify-stages.ts:112-114), and bun exits 0 with skips (C, probe). Rejected (A,B,C): a skip status verify parses, scraping log text. Rejected (C): exit 3 like page-measure, it kills the whole process.
- Inventory, union of B and C:
  - run-fixtures.ts:3043-3046, pass when no Chrome on PATH, core. (A,B,C)
  - manifest-enforcement.test.ts:433-451, returns early when symlink creation fails, fast. (B,C)
  - csp-spine.test.ts:383-427, describe.skip when the recording is absent, fast and core. Dormant, the recording is committed. (B,C)
  - lens-closure-proof.test.ts:725-740, returns early when symlink creation fails, core. (B)
  - variant-count-proofs.test.ts:31-66, three cases return when evidence is absent, fast. (B)
  - real-cloudflare.test.ts:3-9, skips unless CF_SMOKE_TEST=1, and only checks env presence when on. (B)
- Not counted: deliberate negative tests that remove a dependency and expect refusal. (B,C)

## Q2 raised by B
- What is real-cloudflare.test.ts meant to prove? B: remove it from routine merge coverage as an explicit decision. A live provider proof would be its own chart.

## Pitfalls
- A Chrome-less host now fails in several core members at once. The message names CHROME_PATH or CDP_BROWSER_BINARY. (C)
- Fail naming the missing committed recording, never record fresh sessions in the gate. (B)
- Sensor: grep for `return 'pass'`, `[SKIP]`, `describe.skip`, `test.skip` under gate paths, plus no skip count in selftest summaries. (C)
