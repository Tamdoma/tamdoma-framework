# Design: rejects-swap-landed

## Binding decisions, verbatim

### speed-set (issues/chart/framework-speed-wins/forks/speed-set.md)

#### Taken
- Taken 2026-12-06 by A (semi-autopilot; operator 2026-12-06: "chart it out on autopilot. Small to medium changes that will move the needle a lot."), after notes, merge and rebuttals. Decided by evidence and the standing values speed, price and function over form. Signposts 4a decided the C3 ban.
  - Q1 (b), narrowed: three leaves. (1) `deploy-settle-flake`: fix the live, unowned settle flake now (B, C, D after rebuttal). (2) `cheap-nested-release`: move only the nested detached-release `cheap` run out of `cheap` into core, after shared-workflow-trim-area and verify-area-collapse land, keeping the real detached-release run (B, C, D). Gain about 1 h a week. (3) `heavy-rejects-timing`: time each `.rejects` around a browser, server or build call in the kept heavy files after their trim leaves land, and swap the matcher only where the solo time drops. Every rewritten assertion still fails when its call resolves. There is no static ban, because a spelling pin breaks signposts 4a (B, D, C after rebuttal). Rejected: C2 (no demonstrated wall gain; re-measure when collapse sets the `cheap` floor, in Fog), C8 (owners still cutting those files, in Fog), B3 (Q4), (a) and (c).
  - Q2 (a): route as evidence. C4 and B2 go to lean-batch-context. B4 and B5 go to lean-website-blueprint. `verification-gates.ts` gate order and B6 go to lean-walk-control as a pending step, since its forks are all taken (B X2, C, D). `run-gates.ts` goes to lean-astro-lane's runs fork. Charted here: (4) `satellite-render-pool`, a bounded per-site pool in `render-sites.ts` only. Deploy stays out because it is a live lane with a shared ledger, and tests keep concurrency 1 (B, D). The leaf measures its own gain on a local 6-site render, answering D's hold. Dropped to Off route: C5 pools (13.55 timed minutes across nine reviews), D1 (1 to 3 min a week), D2 (1 to 2 min a week).
  - Q3 (b): keep `max_active` 4 (B after rebuttal, C, D: 7 seats gave the same output with more first-run reds). Revisit when K1 or V3 lands. This is the operator's config, not a leaf.
  - Q4 (b): the deadline is akrogon's (K2), sent to the akrogon door with the 12-06 hang. verify-lane-ledger owns `run-verify-stages.ts` (B, D). C wanted both, so the hung lane is named: K2's record names the stuck command.
  - Dissent: C wanted C6 to include review prep and deploy, and C2 now. D wanted Q1 (c) before rebuttal.
- Correction 2026-12-06 by A, after the leaf review (slots/leaf-review-B.md, -C.md, -D.md) and A's charting probe below:
  - `heavy-rejects-timing` is proven. Swapping one matcher cut a kept heavy test from 26.2 to 3.4 s (Charting proofs P1), which answers D's "did not reproduce" and B P1's "one timed swap first". Scope: every `.rejects` around an async call inside a test whose solo time is 5 s or more (B HR2: 389 sites in 74 files). The outcome is captured with `.then(() => null, (e) => e)` and asserted outside any `try`, so a sentinel cannot pass (B HR1, C, D F3). `.resolves` is out (D F3). Timing uses `./` paths and a nonzero pass count (C, LESSONS.md:5). Blocked by the trim leaves owning those files and emdash-shared-setup (C).
  - `deploy-settle-flake` is rewritten. The cause is reproduced, not assumed: the logged red `unfinished requests: …/rejected-beacon` with no `/sw.js` (B DS2), forced through the capture poll not yet having merged the page and frame records (D F1). The tracker is in `scripts/libraries/unchanged-output.ts` (B DS1, D F1). The restoration line is `report.md:13` (C).
  - `cheap-nested-release` moves to Fog. It needs release-build changes for a new core token (B CN2, C, D F2), its broken-release proof is caught by `cheap` first (B CN1, D F2), V3 cannot skip a member whose input is the whole tree (B CN3), and it gains about 1 h a week. It is re-measured with C2 when collapse sets the `cheap` floor.
  - `satellite-render-pool` moves to Fog. Each site's audit appends to the shared ledger itself (`audit-core.ts:490,533`, B SR1), the halt semantics change dist writes (B SR2, C, D F4), and the estimate included review prep and deploy (B SR4). It needs a measured render-only trial before a contract.
  - The Dissent line is withdrawn: C dropped all three points in rebuttal (C).

- Correction 2026-12-06 by A, after the focused final check (slots/final-check-B.md, -C.md, -D.md):
  - `heavy-rejects-timing` is handed off as two leaves: `rejects-swap-landed` (files whose trim leaves have landed, blocked by `deploy-settle-flake`, because both edit `dev-cf-workers-deploy/test/deploy-core.test.ts`; B R4, C, D F3) and `rejects-swap-rest` (files of the trim leaves still open, after they land). The count is 354 `.rejects` sites in 72 files; 389 included `.resolves` (B R3).
  - The swap form keeps the original matcher's meaning. The outcome is captured as `await call.then(() => NO_REJECTION, (e) => e)` with a unique `NO_REJECTION` symbol, then `expect(outcome).not.toBe(NO_REJECTION)`, then the original matcher and arguments on the captured value, with `toThrow`-family matchers applied as `expect(() => { throw outcome; })`. This covers a falsy rejection and negated sites (C, B R2), and stringifying is out (D F2). The proof is shown once for each distinct matcher form in each file.
  - Timing uses each file's own script flags, for example `--timeout=30000` (B R1). The leaf also records the wall time of the verify stage holding the changed files, before and after one full run each, with no pass line (D F4).
  - `deploy-settle-flake`: the cause stays open until its criterion 1 forces a reproduction. The logged message proves the symptom only (D F1).

#### Charting proofs
- P1 2026-12-06: operation: a matcher-only swap in one kept heavy test. Command: `bun test ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts -t 'a held font check and a finished font check both deliver their own verdict'`, against a scratch sibling copy whose only change is `:313-314` `await expect(p).rejects.toThrow('CHAIN_FONT_REFUSED')` replaced by `const refusal = await p.then(() => null, (e) => e); expect(String(refusal)).toContain('CHAIN_FONT_REFUSED')`. Identity: operator local checkout. Target: framework main 886b715812. Version: Bun 1.4.5. Result: the original took 26.18, 26.19 and 26.49 s, and the swap took 3.36, 3.52 and 3.26 s, each 1 pass and 0 fail, at load average 21 to 37. Cleanup: the scratch copy was removed and `git status` was clean. Limits: one site in one test; other sites and the share of verify wall time are the leaf's to measure; a wrong-error case was not run here.

### Signposts 4a (issues/chart/framework-lean/forks/signposts.md, operator 2026-12-03)

"The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc." Correction (operator 2026-12-03): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests."

## Leaf architecture

- The timing is a measurement, not a gate. Runs use `./` paths (a path without `./` under `.claude/` passes 0 tests, LESSONS.md) and the file's own script flags, such as `--timeout=30000`, on a checkout with no other test run of the same file.
- The swap form: `const NO_REJECTION = Symbol('no rejection');` once per file, then `const outcome = await call.then((): symbol => NO_REJECTION, (error: unknown): unknown => error); expect(outcome).not.toBe(NO_REJECTION);` and then the original matcher with its original arguments on the captured value. `toThrow`-family matchers, negated ones included, apply as `expect(() => { throw outcome; }).toThrow(...)`. Nothing is stringified, and no sentinel is thrown inside a `try`.
- A test holding several sites changes only the sites whose swap lowers the time. A file with no qualifying test is recorded and left unchanged.

## Exclusions

- A static ban or spelling check (signposts 4a). `.resolves`. Tests under 5 s solo. Any change to product code.
