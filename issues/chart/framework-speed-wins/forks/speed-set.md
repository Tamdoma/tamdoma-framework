# Which speed changes become leaves, and where

## Question

1. Which test-loop changes become leaves here?
   - (a) All six (C1, C2, C3, C7, C8, B3) as small leaves. Each edits a test file only after the lean-tests trim leaf that owns it lands (`blocked-by`), so no change touches a test about to be cut.
   - (b) Only the largest measured three (C3, C1, C7). The rest are re-measured after V3 and the trims land.
   - (c) None now. Re-measure after lean-tests, V2 and V3 land.
2. Where do the walk-side candidates go?
   - (a) Route each to the handed chart that owns its area, as intake in that chart's INTAKE.md (C4, B2 to lean-batch-context; B5, B6 to lean-walk-control; B4 to lean-website-blueprint; the `run-gates.ts` part of C5 to lean-astro-lane). Chart here only what no chart owns: C5 capture and variant pools, C6 satellite concurrency, D1.
   - (b) Chart all of them here.
   - (c) Route them all and chart none here.
3. Seat count (B1): (a) recommend `max_active` 6 to the operator now as a config change with the two-day guard, not a leaf; (b) recommend waiting until C1, C3 and V3 land.
4. Verify deadline home (B3 against K2): (a) here in `run-verify-stages.ts`, and K2 sent to the akrogon door too; (b) only K2 in akrogon.

### Carries

- Intake: INTAKE.md (operator 2026-12-06: "think extra hard and be very creative to find ways to optimize for speed without sacrificing quality and costs even more in the framework ... Small to medium changes that will move the needle a lot.").
- Map: slots/map-merged.md (B, C, D maps in slots/).
- Locks: signposts (forks/signposts.md 4a: deterministic code only where objectively checkable; the operator wants few fast tests); lean-tests forks (merge-gate Taken: full verify at every merge, V2 and V3 on akrogon, CPU cap removed 2026-12-06; lane-shape Taken; cut-rule Taken); contracts are not edited after handoff.
- Handed charts in this session: lean-batch-context, lean-walk-control, lean-website-blueprint, lean-astro-lane (forks stops, runs, cleanup pending).

## Findings

- Notes, merge and rebuttals: slots/speed-set-B.md, -C.md, -D.md, -merged.md, -rebuttal-B.md, -C.md, -D.md.
- deploy-trim-area merged 2026-12-06 09:03 and closed workers deploy-core R11 with no fix for `capture's settle bound survives a rejected sibling registration of the same URL` (`deploy-core.test.ts:9523`). That title was rescued 10 times in 7 days, 3 of them after deploy-cause-fixes merged (B X1, D).
- Seats: at 7 seats (12-01, 12-02) 11 and 13 merged with first-run red 14 of 18 and 16 of 22. At 4 seats (12-03, 12-04) 11 and 13 merged with 10 of 16 and 6 of 14 red (B X4, `0cf036ccd7`).
- No framework-side change here is shown to be a large weekly gain (B, C, D rebuttals). The large measured or potential wins are akrogon's K1 (land holds block seat checks, 37 h in 8.4 days) and K4 (merge batching, 0 of 794 attempts batched), the verify length that lean-tests, V2 and V3 own, and the walk work routed below.

## Taken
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

## Charting proofs

- P1 2026-12-06: operation: a matcher-only swap in one kept heavy test. Command: `bun test ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts -t 'a held font check and a finished font check both deliver their own verdict'`, against a scratch sibling copy whose only change is `:313-314` `await expect(p).rejects.toThrow('CHAIN_FONT_REFUSED')` replaced by `const refusal = await p.then(() => null, (e) => e); expect(String(refusal)).toContain('CHAIN_FONT_REFUSED')`. Identity: operator local checkout. Target: framework main 886b715812. Version: Bun 1.4.5. Result: the original took 26.18, 26.19 and 26.49 s, and the swap took 3.36, 3.52 and 3.26 s, each 1 pass and 0 fail, at load average 21 to 37. Cleanup: the scratch copy was removed and `git status` was clean. Limits: one site in one test; other sites and the share of verify wall time are the leaf's to measure; a wrong-error case was not run here.
- Correction 2026-12-06 (operator via watch t1xw; lean-tests forks/seat-full-verify.md Taken, applied repo-wide): no seat runs a full `framework:verify` or core. `rejects-swap-rest`'s full before/after run (brief.md:16) is met by land runs read by the door; `rejects-swap-landed`'s recorded run stands. Carried by the reads-as line in issues/open/framework-speed-wins/ISSUE.md.
