# Slot A: content lane, batch-lane core design, chart impact

## L1 Operator Q5 claim
- Right on parallelism. Same-name Skill forks run two at a time (learnings/history/2026-09-18-fork-concurrency.md, flat=2 on 2.1.276). Distinct slot names run five at once (batch-slot-pool.json:2). Slots render only workers with `batch:` frontmatter (inject-context.ts:228). So 10 per-site writer calls run 2 at a time; batch workers run 5 at a time. Only the batch lane gives more than 2.
- Right on context, for a different reason than loading. All 14 page-kind procedures total ~18 KB (write-satellite-content/subroutines/targeted/*.md), SKILL.md 9.7 KB. Conditional loading saves little. The real context cost is the pages a session reads and writes. A batch caps pages per worker (units_per_agent_per_round), so each worker stays small and a failure retries only its pages.
- Cost: more sessions, not fewer. 10 sites x 12 pages at 8/worker, site-contained: 20 workers + prep + finalize + gate. Per-site: 10. Each batch session is smaller, so total tokens are roughly equal plus a fixed kit per worker (~30 KB x extra 10 workers). Wall time drops (5 concurrent vs 2).
- Challenge: the lane is not working today (#55 #56 and defects below), so satellite content now depends on C3. Site containment must be explicit in assignments and repairs (make-repair-handoffs.sh:87-99 chunks by count and can mix sites).

## L2 Core design of the batch lane
Defects are symptoms of three design choices.
- D-a Contract helpers written in shell while the guard trusts only `bun`/`node` on `.claude/` paths (classify-spec-bash-mutation.ts:62-63,972-975). #56. Also the project rule is TS source (CLAUDE.md "Always edit .ts"). Core fix: one TS module `_shared/scripts/batch-lane.ts` with three commands (handoffs, repairs, sync) replacing the three .sh helpers; blueprints/docs call `bun .claude/.../batch-lane.ts <cmd>`. Removes the #56 class, the sync YAML-indent class (sync-manifest.sh:30-35 awk parsing, B F5) because it uses a YAML parser, and #43's reach for these helpers.
- D-b Batching arithmetic and handoff shape authored in prose by a model: prep caps at 5 batches (extract-unit-specs.md:740-744), hand-written handoffs with inputs.units (#55), unassigned units only warn (make-batch-handoffs.sh:83-89), repairs mix sites. Core fix: one pure `assign(units, groupKey, size)` in that module used by create and repair; prep supplies unit specs only, the module partitions (group key = site for satellites, none elsewhere), and unassigned units are an error. Worker handoffs are parsed at the boundary with a schema requiring `work.items` for `batch:` workers (pretool), typed halt instead of loading nothing (inject-context.ts:149-153).
- D-c Completion means "file exists" and there are two state sources (manifest status vs worker log coverage): sync marks any existing file complete (sync-manifest.sh:33-35), create generator skips existing bad files (make-batch-handoffs.sh:105), no producer writes repairs (F B15). Core fix: sync derives status from the worker log's Coverage plus the gate result; the gate writes a typed repairs file (failing unit, kind, items) that `repairs` consumes. One state source: log coverage + gate.
- Bug fixes only: dev-extract-batch reads declaration (#55 part); parallel.md:290 dead reference; #43 separator crash (classify-spec-bash-mutation.ts:786 non-null assertion) fails closed with TypeError; fix to return a policy decision. The hand-rolled bash parser as a whole is out of scope.
- Kept: prep -> slots -> finalize -> gate, slot pool, handoff naming the real worker, parallel phase completion. No new engine.

## L3 Chart impact
- C3 grows from three bug fixes to "batch lane core": forks D-a runtime (TS module vs patching .sh), D-b assignment and handoff schema, D-c completion/repair state. #43 stays in C3 as a bug fix.
- C1: content becomes a batch lane phase triple with a site-contained gate. New fork `content-batch`: batch size (8 vs whole site), voice containment, repair kinds, finalize scripts. Depends on C3.
- C1 order: vocabulary + fixture, plan, build, deploy do not depend on C3 and go first; content waits for C3.
- Website blueprint (local-business-website.md:30-56) gains from C3 without its own chart.
- C2: content no longer hits #48 (parallel phase); network phases run once. C2 stays for other blueprints. No change.
- C4-C6 unchanged.
