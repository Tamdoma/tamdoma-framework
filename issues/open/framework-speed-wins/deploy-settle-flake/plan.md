# Plan: deploy-settle-flake

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md` (proof-order line, fixed-bug record rule).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the test at `:9523` (now rewritten with the forcing), the helpers `driveSettleBound` (`:6609`), `serveHttp` (`:6561`), `expectNoUnhandledRejection` (`:6589`) and the F3 comment block at `:6953` describing the original regression (the per-poll fold is the existing product fix).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — registration capture wrapper (`:932-946`), the poll merge (`pageTask`/frame loop `:980-1008`), the per-poll fold and cross-poll record (`mergeRegs` `:744-790`), the quiet condition (`:1043-1045`) and the settle-bound message construction (`:1080-1092`).
- The logged flake: `issues/open/lean-tests/kept-spines/technical-seo-spine/implementation/check-verify-1796544568090-3159898.log` in the main checkout — `unfinished requests: …/rejected-beacon` with no `/sw.js`.
- `learnings/LESSONS.md` — `./` path prefix for `bun test` (2026-09-13), exact-title `-t` filtering with nonzero pass count confirmation (2026-12-05), `Test-Change:` trailers as single lines in the final trailer block (2026-10-24).

## Gap decisions

- D1 — The reproduction forces the brief's example ordering: the settle bound fires before the capture has merged any live observation of the pending registration. The first main-frame `pageTask` evaluate never reaches the browser (it is deferred before invocation), and its completion is released with the exact answer a real pre-registration snapshot carries (the init script zeroes `counts` before any page script runs) only after the server has seen both `/sw.js` and `/rejected-beacon`. The product cannot distinguish this from a real pre-registration snapshot completed late — the load-slowed ordering of the original flake — so the forcing is a true forcing of the ordering, not a behavior change. Rejected: holding evaluate completions that did execute (snapshot content then depends on uncontrolled parse timing — racy); holding the HTML response (blocks registration itself, so the beacon precondition can never be ordered after it).
- D2 — The driven bound is fired at the invocation of the second main-frame evaluate. The settle loop is serial, so merge-1 has provably run by then, while merge-2 has not (its evaluate's completion is held). This is the earliest provable pre-healing fire point and the same point under any fix. Rejected: firing inside the first completion `.then` (matches the old racy test; the merge happens in the same microtask chain only sometimes — nondeterministic); firing on server sightings alone (no proof about merge state at all).
- D3 — The beacon response is held open by the server until test cleanup. The criterion-1 signature requires `/rejected-beacon` in the unfinished list; under load the original run's finish event could beat the bound callback. Held open, the entry is guaranteed present, and it double-acts as the quiet blocker that guarantees the settle loop reaches a second iteration. Rejected: answering it immediately (the signature then depends on event delivery timing).
- D4 — What "the same forcing" means for criterion 2: the environmental pressure stays fixed — no live registration observation is available to the capture's merged record before the bound fires, the beacon stays unfinished, and the fire point stays the second-evaluate invocation. A product fix in `unchanged-output.ts` runs against the harness unchanged. A test-driving fix keeps the harness structure and may change what the deferred completions carry or how the fire is keyed; the harness deliberately holds its driving in one small region (the `page.evaluate` wrapper and the two deferred releases) so either fix path is surgical. Rejected: pinning the fabricated answers byte-for-byte across both paths — a test-driving fix cannot then exist, pre-deciding the design's open branch.
- D5 — The reproduction is written into the existing test at `:9523`, not a new file. The leaf architecture is one test; the modified test is red on the unfixed head, which is the criterion-1 record, and green after the fix, which is the criterion-2 record — one artifact serves both. Rejected: a scratch copy of the test for the red record (the brief names this exact test; its red-before-fix belongs on the leaf branch per the fixed-bug rule).
- D6 — Criterion 3's plant is a temporary in-place edit of the registration tracking in `unchanged-output.ts` (for example the pending entries never reaching the record), run once against the fixed test and reverted; its shape is implement's choice once the fix exists. It must be verified to turn the test red with a failure, not a hang — the plant runs after the fix exists, so the fixed test's own driving bounds it. Chosen over planting in the merge only: the criterion names the pending-registration tracker as a whole.

## Criteria proofs

### C1 — reproduction red before any fix

Proof form: recorded run. Earlier forms do not hold: no kept test catches it — the kept test was itself the racy artifact; nothing is added permanently for a one-time pre-fix fact. The run: `akrogon run-check --name criteria-red` at planning, red with the exact logged signature (byte-for-byte apart from the port): `capture did not settle for route "/" at 390px within 1534567891ms; unfinished requests: http://127.0.0.1/rejected-beacon` and no `/sw.js`. Red output below.

- Observation: the failing `expect(message).toContain(served.url + "/sw.js")` in the run log, with `did not settle` and the beacon line present.
- Size: seconds (the forced run took 71 ms of test time).
- Rerun trigger: none — it is the pre-fix record; implement never needs it green.

### C2 — same forcing green after fix, 20 consecutive passes

Proof form: recorded run. A kept test cannot prove a streak; the kept test passing once in a lane is what verify already does and proves nothing about consecutive determinism. Two run-checks: the single forced run green after the fix, then one command running the test 20 times consecutively on the final head, all green with nonzero pass counts each (the exact-title filter lesson). Rerun sizing: the forced run is ~0.1–0.5 s plus browser launch, so 20 runs are minutes.

- Observation: 20 pass lines, zero failures, in the kept log.
- Size: minutes.
- Rerun trigger: none — merge-time record; the test itself reruns inside verify on every merge.

### C3 — planted broken pending-registration tracker still turns the test red

Proof form: recorded run. No permanent artifact can hold it — the plant is temporary by definition (standing design: deliberate-break evidence for the reproduction's soundness, never a kept case). One run-check of the test against the planted product break, red with a test failure (not a timeout or hang), then the plant reverted and a green confirmation run.

- Observation: the red failure line under the plant in the log, plus the revert.
- Size: seconds to minutes.
- Rerun trigger: none.

### C4 — reproduction red precedes a product fix, or one Test-Change line names the cause for a test-only fix

Proof form: the reviewing seat's reading of the branch history. No test form can observe commit order or trailer text as product behavior; it is a fact about the leaf's diff and history. The red-before ordering is already anchored by C1's plan-time record predating any fix commit; a test-only fix's commit carries its `Test-Change:` line naming the cause in the final trailer block (single line, per the trailer lesson).

- Observation: `git log` order and the commit message, read by the reviewing seat.
- Size: minutes to read.
- Rerun trigger: none.

## Affected docs

No agent or human doc is affected: nothing in `docs/`, the skill's markdown, or AREA pages describes this test's internals or the capture poll merge beyond the code comments, which the implementer updates only if the product fix invalidates them.

## Red run

`akrogon run-check --name criteria-red -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture's settle bound survives a rejected sibling registration of the same URL"`

Log: `implementation/check-criteria-red-1796555243322-604354.log` (exit 1). Red output, beside C1:

```
expect(message).toContain(served.url + "/sw.js")
Expected to contain: "http://127.0.0.1:35373/sw.js"
Received: "capture did not settle for route \"/\" at 390px within 1534567891ms; unfinished requests: http://127.0.0.1:35373/rejected-beacon"
(fail) capture's settle bound survives a rejected sibling registration of the same URL [71.58ms]
```

This is the planned test's intended red: the test asserts the correct end state (the pending registration must survive into the bound message), and the unfixed head cannot produce it under the forced ordering. The failing assertion is exactly the logged flake's signature; `did not settle` and the beacon line match it. Whether the cause lives in the capture poll or in the test driving is implement's diagnosis under the design's architecture line; the plan takes no position. The committed change touches only the one test file.

## Implementation notes

2026-12-06 — Diagnosis under the design's open branch: the race is in the capture itself, so the fix is the one product fix in `unchanged-output.ts`, the harness unchanged (D4's product-fix path). The forced ordering is reachable in the real world: the first poll's main-frame read can complete before that document's parser has run the inline register() call (a load-slowed renderer), while the same poll's iframe read — a separate, later round-trip in the same poll — already carries the sibling's rejection. The old merge folded those two differently-aged reads as simultaneous and recorded bare `rejected` for a URL with a live pending registration; a probe of the forced run showed exactly `main: []` + iframe `[rejected]` folding to `rejected` at the bound. No poll-only fix can exist: poll-2's evaluate never completes under the forcing, so nothing in the poll channel can carry the knowledge before the bound. The fix replaces snapshot-merge registration tracking with a per-call event ledger: the register() wrapper pushes start and settlement events through a context binding (`exposeBinding`, an init script installed before the capture's own), whose events ride the same ordered CDP channel as the polls, so any fact the merge could ever learn is already recorded before it is needed. Poll plumbing for regs (`counts.regs`, the per-poll fold, cross-poll memory) is deleted as dead weight; counters and loadDone polling are unchanged. The attach-decision fence (a poll issued after the attach must complete first) is unchanged in mechanism and still sound, since binding events share the polls' ordered channel.
