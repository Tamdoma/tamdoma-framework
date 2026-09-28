# Content lane, batch-lane core design, chart split (Fable, HEAD 58f525efb)

## L1 The Q5 claim: batching gives better parallelism and better context

Right on parallelism.
- F1 Same-name Skill forks run as pairs: six calls in one message ran background, sync, background, sync (learnings/history/2026-09-18-fork-concurrency.md, flat=2; issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md round 3). Ten `write-satellite-content` forks = five sequential pairs, and the sync half of each pair holds the orchestrator turn.
- F2 The only 5-wide path is the slot pool (batch-slot-pool.json size 5; meta-batch-slot-1..5), and a slot renders only a worker with `batch:` frontmatter (inject-context.ts:228 `if (!workerFm.batch) fail`). The per-site writer has no `batch:` (write-satellite-content/SKILL.md:1-63), so it cannot ride a slot. More than two concurrent writers means the batch lane. Wall time for the writing step, 10 site-batches: two waves of five versus five pairs, about 2.5x faster if a site-batch and a per-site session take similar time.

Half right on context.
- F3 A per-site session loads only `phases/per-site` (73 lines) plus quickref (51 lines): the skill has no `context_loading`, so nothing else is injected (inject-context.ts:170-181). per-site.md:56-66 then tells the session to run preflight, the page-kind target per page, the scan and post-weave, so it Reads the rest of the 890 subroutine lines itself, ad hoc. A batch worker gets the handoff, principles, quickref, `batch.libraries`, and only the mapped page-kind subroutines for its items (inject-context.ts:132-157,208-213). Deterministic and bounded, yes.
- F4 Not smaller. Libraries are flat per worker, not per unit (inject-context.ts:176-181). One site spans most page kinds (14 targeted files, 14-37 lines each), so a batch of one site loads about the same page-kind text as one per-site session. The context saving the operator wants comes from moving preflight, scans, injection and front matter into prep/finalize scripts, which Q1 A already does in either lane.

Costs the claim does not show.
- F5 Sessions go up, not down: 1 prep + 10 batches + 1 finalize + gate + repair batches, about 13-16 versus 10 per-site forks plus manual repairs. Tokens are roughly equal (same pages, same subroutines). Batching buys wall time and bounded retries, not cheaper runs.
- F6 The writer's model pin is lost in the pool. Slots pin nothing (meta-batch-slot-1/SKILL.md:1-11) and `--render` strips the worker frontmatter (inject-context.ts:229), so `model: claude-fable-5-1, effort: medium` (write-satellite-content/SKILL.md:8-9) never applies. The same is true for write-batch's opus pin today.
- F7 Site containment holds for create only if prep writes site-contained assignments; the generator follows explicit `unit_ids` (make-batch-handoffs.sh:102-106), so `units_per_agent_per_round` is a convention, not an enforcement. Repairs are chunked by count (make-repair-handoffs.sh:87-99) and can put two sites' voices in one session. Rebuttal D1 stands.
- F8 The worker writes every page in one turn (parallel.md:80; write-batch/SKILL.md two-turn rule). The per-site step "deterministic rerolls" (per-site.md:61) has no place in the worker; rerolls become a repair round, which is one more wave.
- F9 Ten or more items require a `parallel_execution` block in state.md or the dispatch is blocked (validate-parallel-execution.ts:540-547). Orchestrator work on every network.
- F10 The lane is unproven at this HEAD (#55, #56, no prep->slots->finalize run; batching-B.md F1-F6). Choosing 5b makes C1 content wait on C3.

Verdict: take 5b for parallelism (F1-F2). Do not expect a context or session saving from it (F4-F5). Fix F6 and F7 in C3 before the first live network, or the pin and the voice isolation are promises the lane does not keep.

## L2 Batch-lane core design and defect classes

Contract kept: prep -> slot workers -> finalize -> gate with `repairs_with`, handoffs naming the real worker, five distinct slot names.

| Defect | Class | Root | Fix |
|---|---|---|---|
| #56 lane part: `bash make-batch-handoffs.sh` blocked | core design | The lane's fixed contract is three `.sh` helpers on `.spec` paths (parallel.md:88-96); the guard trusts only `bun`/`node` under `.claude/` (classify-spec-bash-mutation.ts:62-64,909-921,972-975). Two contracts contradict. | CD1 port the three helpers to `.ts` run by `bun`, the repo's own rule (CLAUDE.md "Source is TypeScript") and the runner the guard already trusts. check-batch-reads.ts is already `.ts` and is called from the `.sh` (make-batch-handoffs.sh:111). Adding `bash` to TRUSTED_RUNNERS is the patch, not the fix. |
| sync-manifest indentation (B F5) | core design, same root | awk over YAML text (sync-manifest.sh:30-35) versus the shipped example indented differently (init-manifest.md:79-103). | Falls out of CD1: parse with js-yaml, which the script already shells out to for `output_dir` (sync-manifest.sh:22). |
| Repair chunking mixes sites (D1) | core design | Create partitions by explicit assignment (make-batch-handoffs.sh:102), repair by count (make-repair-handoffs.sh:87-99). Two partition rules. | CD1: repair generator groups by the unit's manifest `batch_id`, then chunks within. One rule for both. |
| Unassigned units only warn (B F6) | bug | make-batch-handoffs.sh:86-87 | exit 1; assignments are the immutable full partition (parallel.md:81). In CD1. |
| #55 zero subroutines, no typed halt | core design, small | Handoff shape lives in three places with no check at render: generator, injector loop `handoff.work?.items ?? []` (inject-context.ts:149), and a parallel.md:150-157 example that still shows `inputs.units`. | CD2: render `fail()`s when a batch worker has no `work.items` or an item's `unit_type` has no mapping (the file's existing pattern, :114,:137,:155); validate-handoff-schema.ts:1261-1280 already checks work.items, add "batch worker requires work.items"; fix the doc example. |
| dev-extract-batch: no `reads:`, expects `spec_path` (#55 adjacent) | bug | check-batch-reads.ts:26 passes through when reads are absent. | Declare reads; prep emits spec_path. Consumer skill fix in C3. |
| #43 TypeError in shellSeparators | bug | Separators are re-scanned from the raw command (classify-spec-bash-mutation.ts:781-790) after segments were split by another scan; process substitution with an inner pipe makes them disagree and the `!` assertion throws before the policy at :939 (which already blocks process substitution) is reached. | Return the separators from the splitter instead of re-deriving them, or make :786 a typed block. Hand-rolled parser stays; replacing it is out of scope. |
| #56 git add on `.spec` paths blocked | policy gap | `git` is not read-only (:61) and not a runner. | C3 decides the policy. Bug-level. |
| Slot loses worker model pin (F6) | core design | The host reads the slot's frontmatter at dispatch; the worker's pin is behind `--render`. | CD3: the pool pins the approved batch model/effort (opus-effort-tiers effort-table.md:26-30) and contracts-verify asserts every batch worker's pin equals the pool's, so the pin stops lying. Per-worker models would need N x M slots: out of scope. |
| No producer of the `repairs` file (F B15) | missing producer, not lane | `repairs_with` and make-repair-handoffs consume it; test-verify and test-content-quality never write it. | Each gate that declares `repairs_with` writes it. Satellite: the finalize/audit script. Website gates: C3 or website chart. |
| "Existing file = complete" (D2) | as designed | parallel.md:83,96 declares it; quality is the gate's job. | No change. D2's concern is met once a repairs producer exists and bad files enter as repair units. |
| parallel.md:290 cites missing manifest-enforcement.ts | doc bug | | Delete the citation. |
| write-content prep 5-batch cap, wrong order (B F4) | consumer bug | | write-content, not the lane. |
| #48 non-parallel phases advance per completion | not lane | posttool-core.ts:369-377 never advances parallel phases; :392 advances others. | C2. |

Out-of-scope redesigns: general workflow engine, a real shell parser for the guard, foreground coordinator with Agent children (rejected 2026-09-18), per-worker slot pools.

CD1 removes four rows with one change. CD2 and CD3 are each under 30 lines. Together they are the "core bad design" the operator allowed under 6a. Everything else is a bug fix or a consumer fix.

## L3 Chart impact

- C3 batch-and-bash-lane: scope widens from three bug fixes to CD1, CD2, CD3 plus #43. New forks: helper language (port versus trusted-bash), handoff-shape enforcement point (render versus validator), pool model policy, git-add policy. Acceptance: one same-HEAD trace prep -> 5 slots -> finalize -> gate -> one-unit repair -> finalize, as a hook test with a fixture. C3 also unblocks the website blueprint (#55 consumer), so it delivers value before C1.
- C1 satellite-network-simplify: content lane is the batch worker (process-shape.md:76 Taken). New fork `content-batch`: `write-satellite-batch` with parent write-satellite-content, units = page kinds, one batch = one site by explicit assignment, prep and finalize as scripts, finalize writes the repairs file, repair partitioned by site (CD1). G2 closes: the partition rule replaces the size debate. G3 closes: no workaround, C3 lands first. Dependency: C1 content leaves on C3 CD1-CD3; C1 init, research, plan, build, gate, deploy do not depend on C3 and can run in parallel with it.
- C2 phase-completion: scope unchanged (#48 #51). Q1 A removes the satellite trigger for #48 (no repeated per-site phases), Q5 B keeps content off #48 (posttool-core.ts:369-377). Add one check to C2: whether distinct-name slot workers still share the scratchpad (#51 was observed with same-name forks).
- C4, C5, C6: no change from these answers. C5 waits on process-shape Q2 as already recorded.
- Order: C3 -> C1 content. C1 deterministic phases and C2 in parallel with C3.
