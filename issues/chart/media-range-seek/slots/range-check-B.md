# Slot B: range-check blind notes

Source inspection dated 2026-10-19. T1 = directly inspected implementation or test, not a runtime result. T2 = recorded decision or historical observation, not independently rerun. T3 = unverified intake. Recommendations and inferences are identified below. No tests or live deploys were run for these notes.

## Q1

### Pick, reason and cost

**D1. Replace `bytes=1-` with a bounded middle window and a suffix window.** For a nonempty file of N bytes, recommend `S = floor(N / 2)`, `E = min(N - 1, S + 1023)`, and requests `bytes=S-E` and `bytes=-min(1024,N)`. Both move the start away from the beginning on large files. Keep the full GET and compare its complete body with the committed asset, then verify each window's status, Content-Range and exact bytes against both sources. Emit one existing results row per requested range. Cost: two range requests instead of one, but at most 2,048 returned range bytes instead of almost another whole file. Worker reads still discard prefixes and may count the whole source. This removes open-ended syntax from the deploy probe, so retain that coverage locally under D2. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1383`, `:1392`, `:1397`, `:1398`; `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:71`, `:144`, `:169`; T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:13`.]

### Rejected options

- **O1. Keep only `bytes=1-`.** Reject because it does not require discarding a complete source chunk before emitting. That is precisely the path identified in the locked diagnosis, and the intake reports this request passing while late ranges fail. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:68`, `:71`; T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:11`; T3, 2026-10-19: `issues/chart/media-range-seek/INTAKE.md:35`, `:38`, `:41`.]
- **O2. Add both windows beside `bytes=1-`.** Reject as the default because it retains a near-whole-file range download for open-ended coverage that can be exercised in the local runtime test. It also adds one more range request than D1. This is a coverage/cost choice, not a claim that the open-ended parser branch is identical to bounded or suffix parsing. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1392`, `:1394`; `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:20`, `:27`; `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:135`.]

### Evidence

- **F1.** The current checker requests only `bytes=1-`, then verifies 206, Content-Range and body equality. Its existing result object already carries the requested range, so D1 needs multiple rows, not a new evidence shape. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1392`, `:1397`, `:1398`, `:1410`; T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:13`.]
- **F2.** The source distinguishes suffix parsing from explicit-start parsing. Testing both syntaxes therefore covers two actual input paths while also reaching late offsets. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:20`, `:25`, `:30`.]

### Pitfalls and what removes them

- **R1. Small files cannot prove a skipped-chunk repair.** A middle or suffix range can still lie within the first chunk. Remove that proof gap with D2's controlled multi-chunk runtime regression, not a claimed guarantee from any deploy range header. The problematic condition depends on source chunk boundaries, not the request syntax alone. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:62`, `:69`, `:71`.]
- **R2. Range arithmetic must remain satisfiable for short files.** Clamp both windows as above and cover one-byte assets locally. For empty assets, recommend an explicit media-check failure rather than a success or silently skipped row. The existing unconditional `bytes=1-` is already unsatisfiable for lengths zero and one. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1392`, `:1411`; `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:23`, `:29`.]
- **R5. Sampling two small windows would weaken committed-byte verification.** The current `bytes=1-` comparison checks almost every committed byte. Remove that loss by comparing the already downloaded full body with the committed asset, as D1 requires. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1383`, `:1390`, `:1397`.]

### Question missing from the fork

**Q3. Is losing open-ended syntax from the deploy probe acceptable when D2 proves a late open-ended request locally?** That is the substantive tradeoff between replacing and adding, because open-ended parsing has its own branch. My answer is yes for this repair. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:27`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1392`.]

## Q2

### Pick, reason and cost

**D2. Require local workerd/Miniflare proof for this repair's handoff and leaf.** Use a several-MiB asset through the real ASSETS path, plus a controlled streaming source whose late window requires discarding multiple chunks. The original implementation must fail that regression within a bounded test duration, and the repaired implementation must pass. Check a bounded late window, a late open-ended request and a suffix against exact fixture bytes, status and Content-Range. Preserve early cancellation and the existing three-entry coverage. Cost: a larger local fixture and additional runtime checks. This proves the repair at the affected boundary without requiring a new cloud grant. It does not settle the separate production proof obligation. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:72`, `:97`, `:121`, `:195`, `:247`; T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:11`; `issues/chart/video-range/forks/media-delivery.md:32`, `:43`.]

### Rejected options

- **O3. Make a fresh live disposable Worker deploy mandatory for this repair.** Reject as a handoff prerequisite. The failure is in the shared stream reader, and a controlled workerd regression can exercise the actual failing branch. Keep production routing/cache validation with the prior live-proof scope rather than treating these notes or the harness's historical G3b label as a new grant. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:60`, `:71`; `.claude/skills/dev-cf-workers-deploy/test/live/README.md:3`, `:5`; T2, 2026-10-19: `issues/chart/video-range/forks/media-delivery.md:32`, `:43`.]
- **O4. Accept the existing tests or a host-runtime stream mock alone.** Reject because the regular range fixture is only 8,208 bytes, while the existing 4 MiB cancellation test requests `bytes=0-1023`. Neither assertion establishes successful skipping of several source chunks in workerd. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:133`, `:136`, `:201`, `:252`.]

### Evidence

- **F3.** The locked repair is the smallest streaming fix and forbids whole-file buffering. The existing socket-backed runtime test measures cancellation before all chunks are sent, so it provides a useful existing structure for proving that property at a late offset. [T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:11`; T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:195`, `:202`, `:247`, `:259`, `:262`.]
- **F4.** The live harness stages the kit into real deploys and has a 624,577-byte fixture with a suffix request. Its bounded and open-ended requests begin at zero and 1,000 respectively. Those source definitions show available infrastructure, not a successful current repair run. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts:39`, `:172`, `:193`, `:194`, `:195`, `:278`.]

### Pitfalls and what removes them

- **R3. A large asset alone does not establish the tested chunk boundaries.** Require a regression that demonstrably fails on the old reader, and use controlled source chunks for the skip/cancel assertion. Retain an actual ASSETS integration case as well. The existing test explicitly uses an external HTTP service because a function binding buffers across its bridge. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:77`, `:196`, `:202`, `:247`; `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:71`.]
- **R4. Fixing the hang by buffering violates the carry.** Assert cancellation before source completion for a bounded window well before EOF, in addition to exact bytes. Local success must be described as local runtime proof, with production routing/cache acceptance remaining separate. [T2, 2026-10-19: `issues/chart/media-range-seek/forks/range-check.md:11`; `issues/chart/video-range/forks/media-delivery.md:32`; T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:259`, `:262`.]

### Question missing from the fork

**Q4. Must the leaf prove that the revised deploy checker rejects a response that serves `bytes=1-` correctly but fails late bounded and suffix ranges?** Recommend yes. A planted 200-for-all-ranges response tests a different failure from this intake's selective false pass. [T1, 2026-10-19: `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts:151`, `:449`; T3, 2026-10-19: `issues/chart/media-range-seek/INTAKE.md:35`, `:38`, `:41`.]
