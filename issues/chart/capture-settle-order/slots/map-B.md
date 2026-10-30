# Independent opening map B

Inspected 2026-10-30 at HEAD `be6bb957cf`. No other opening maps read. This is a territory map, not an implementation plan. Paths below are repository-relative unless absolute.

## 1. Report verdicts

### F1. #434: partly confirmed, deletion cause unresolved

The Bash exposure remains. `.claude/hooks/validation/validate-fork-scratch.ts:validateForkScratch` confines fork Write/Edit targets to `<scratchpad>/<agent_id>`, including relative paths and symlink ancestors. `.claude/hooks/index.ts` invokes it in the write lane. `.claude/hooks/pretool/pretool-bash-lease.ts:main` only refreshes the lease and refuses forked `select-mockup.ts` calls. It does not enforce scratch ownership for Bash. The design skill still allows Bash and dispatches up to five site designs concurrently.

The current skill/subroutines contain no scratch-cleanup instruction. That does not prove an agent never chose cleanup. Local transcript searches found no consumer project transcript for this network and no deleting command. Matches for `cvva-pbn-2026-q4` were confined to framework/akrogon sessions. The sole Bash tool call naming `o10` in those matching sessions was an earlier investigation's search for the deletion. Parent loss and the deleting actor therefore remain unverified. Existing maps already record exactly this gap.

Evidence E1 — **better-than-training**, inspected code/docs and local execution, 2026-10-30: the three hook files above, design `SKILL.md` “Phase lane,” `fork-scratch.test.ts`. Exact test run: `bun test ./.claude/hooks/tests/fork-scratch.test.ts`, **5 pass, 0 fail**. `scratch-writer-*` and `scratch-root-inventory` concern repository/test scratch ownership, not confinement of arbitrary fork Bash commands.

Evidence E2 — **better-than-training**, local transcript search and historical records inspected 2026-10-30: `~/.claude/projects`, searches for `cvva-pbn-2026-q4` and parsed Bash calls naming `o10`; `satellite-design-lane/CHART.md` “Off route,” `satellite-content-output/INTAKE.md` “Agent findings.” This is a bounded negative result, not proof of harness deletion.

### F2. #495: confirmed recurrence after the covering repair

The earlier “no red recorded after landing” conclusion no longer holds. `akrogon flaky` reports eight same-tree red/green flips for the current-document-load case. Three red runs occurred after `8f093c9246` landed, on commits containing that repair:

| Red run | Leaf | Red end UTC, 2026-10-29 | Same-tree green end UTC |
|---|---|---|---|
| `35769d81` | root-route-spelling | 10:48:59 | 10:54:04 |
| `74191bf1` | design-prep-rerun-state | 16:30:30 | 16:35:55 |
| `07b2d190` | dilutor-site-cap | 19:39:34 | 19:44:59 |

All three retained logs show the same assertion: `/loaded.txt` response digest expected, `undefined` received. The latest timestamp printed by `akrogon flaky` is the succeeding **green**, not the red timestamp. Its eight entries count flips, not all failing attempts.

`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:captureRoute` resets `loaded` at main-frame commit and tracks request completion. `8f093c9246` added a 100 ms quiet window across page tasks. Those changes remain at HEAD, with no subsequent changes to the library or named tests. The code itself acknowledges that page-task completion and request events arrive through different emitters. `startedSeq` is incremented but never read, and a request that starts and finishes between quiet observations does not reset `quietSince`. Neither observation identifies the failing race without a trace.

The delayed-response-chain case is historically confirmed, but its latest listed flip is **before** the covering repair. Do not claim both cases recurred afterward.

Evidence E3 — **better-than-training**, inspected 2026-10-30: `issues/verify-runs.jsonl`, the three recorded `check-verify-*.log` files recovered through akrogon's archive-aware `readLog`, `git merge-base --is-ancestor` for all three red SHAs, commits `48237645d3` and `8f093c9246`. Akrogon `src/flaky.ts:flips` explains the printed timestamp and counting semantics.

Evidence E4 — **better-than-training**, inspected code and execution 2026-10-30: `unchanged-output.ts:captureRoute`, `deploy-core.test.ts` named cases. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for (the current document load|a fetch chained)'`: **2 pass, 0 fail**. Isolation passing does not negate the retained full-verify failures.

### F3. #505: partly confirmed, mechanism present but consumer sequence not independently verified

The current architecture supports the reported loop:

- `verify-network.ts:collectCopyEvidence` binds one verdict to a hash covering every collected page body, including read-only peers. Any repaired body invalidates the verdict.
- The judge is session work prescribed by `subroutines/phases/verify.md` “Judge.” There is no judge prompt assembled inside `verify-network.ts`. `loadCopyVerdict` loads the result, and `routeCopyVerdict` expands network findings into page repairs. No previous judgment decisions are carried into the next judgment by this protocol.
- Verify emits `group: bucket.site_id`. `_shared/scripts/batch-lane.ts:repair` partitions by that group, then by batch fit. `write-satellite-batch/SKILL.md` “Work” forbids reading outside named work-item paths. Writers receive colliding peer passages in repair strings, but cannot observe their peers' concurrent replacements. “No peer context” is too strong. “No coordinated replacement choices” is supported.

There **is already a written bound**: verify “Rerun” points to `_shared/common-boilerplate.md` “HALT Protocol,” which permits at most two rounds per check per artifact across redispatches. Exhaustion halts without accepting. There is no corresponding round counter in the inspected verify/batch code, and spreading findings across fresh pages does not provide a network-wide convergence bound. The report's absolute “no round bound” claim is inaccurate, while its “no accept path for residual findings” remains supported.

Exact heading repeats now have a deterministic floor in `verify-network.ts:headingRepeatFindings`, routed to paragraphs repair. That was delivered by archetype-templates. Semantic framing convergence was explicitly excluded. The reported 39→96→101 sequence and token costs were not independently reproduced from the consumer artifacts.

Evidence E5 — **better-than-training**, inspected code/docs 2026-10-30: functions and named sections above, `cross-site-copy-rule.md` “Rule”/“Exempt matches,” `targeted/repair-paragraphs.md` “Item resolutions.” Local transcript searches for `ayang-pbn-2026-q4` and release `985ab996` found framework/akrogon references, not the consumer session.

Evidence E6 — **better-than-training**, inspected history/tests 2026-10-30: archetype-templates `CHART.md` “Destination,” “Forks taken,” “Off route”; `learnings/LESSONS.md` cross-site-repeat entry and `history/2026-10-29-cross-site-repeat-fix-layer.md`; existing copy-verdict freshness/routing tests. Attempted `bun test .../verify-network.test.ts -t 'copy verdict'` stopped before tests because installed package `yaml` is missing. No dependency changes made.

## 2. Proposed destinations

| Decision | Chart slug | Reports | Observable destination and split reason |
|---|---|---|---|
| D1 | `capture-settle-reliability` | #495 | A visit captures the current document's load-triggered/chained requests at both widths under full verification, without intermittent missing digests. Independent browser/event-order defect. |
| D2 | `cross-site-copy-convergence` | #505 | One network copy review reaches acceptance or an explicit bounded stop without restarting an expanding subjective repair task after every edit. Network judgment and repair ownership must be decided together. |
| D3 | recorded only | #434 | No deleting actor, command, or consumer transcript identified. Existing Write/Edit protection is proven. Reopen a scratch-ownership destination if an actual Bash deletion or harness ownership failure is found. |

D1 and D2 can ship independently. Neither requires changing the design lane. D2 consumes the already-landed heading floor and must not claim that work again. Similar “parallel work” symptoms are not a reason to combine these reports.

## 3. Material forks, practitioner questions, pitfalls

### D1: capture-settle-reliability

- Q1. Is the missed request caused by production settlement or the test's navigation wrapper? Trace current-document commit/load, request start/finish and width transition on a failing run. Production repair preserves the real guarantee. A fixture repair is justified only if the fixture violates it, otherwise it hides missed production assets.
- Q2. Can existing lifecycle/request state supply a reliable completion boundary, or must the supported settle contract remain a bounded quiet heuristic? Prefer a document-bound completion mechanism if proven. Raising 100 ms adds time per route/width and leaves a threshold to exceed later.
- Q3. Which proof is sufficient? A controlled event-order regression plus a representative full-verify run tests causality. Repeated full-suite retries alone spend minutes without identifying the race. Isolated greens alone have already failed as closure evidence.
- Q4. Practitioner question: can the browser owner correlate load events and pending requests with the committed document, including abandoned old-document requests? What event sequence produced each missing width in the retained failures?
- R1. Disabling the assertion or adding unconditional retries makes capture loss invisible. Remove the ordering defect, retain digest assertions and the existing settle timeout.
- R2. Serializing all verification may conceal the race and reduce throughput. Change scheduling only if evidence establishes a host/resource contract rather than a capture defect.

### D2: cross-site-copy-convergence

- Q5. Should semantic framing remain a recurring blocking gate, become a bounded editorial decision, or become advisory while deterministic repeats keep blocking? The first retains the moving-target loop unless scope is stable. The latter two deliberately change the quality policy and require an explicit decision. Prefer removing repeated subjective rejudgment over building a second acceptance system.
- Q6. If blocking judgment stays, is a round repairing a fixed finding set or commissioning a fresh whole-network review? Fixed findings support an assessable repair task but need to catch new collisions caused by edits. Fresh global reviews preserve breadth but can discover new work forever. Existing body hashes prove freshness, not stable scope.
- Q7. Who chooses replacements for one cross-site collision: independent site writers, one network owner assigning distinct replacements, or one writer repairing the collision group? Parallel site writers are cheaper only when they avoid another round. A whole-network writer costs context and risks unrelated rewrites. Existing finding page/passages plus the common batch objective can carry coordinated choices without a new planner service.
- Q8. Can the shared two-round HALT policy and existing operator dispositions carry exhaustion, rather than adding a copy-specific retry cap? A bound limits spend but does not prove copy is acceptable. Confirm how a halted content-verify resumes or records a residual decision before promising an accept path.
- Q9. Practitioner question: on the actual 284-page corpus, which later findings are newly introduced by repair, which existed but were missed, and which are a stricter interpretation? Compare verdicts and page changes. Counts alone cannot distinguish them.
- R3. Expanding deterministic shape matching into phrase templates recreates an endless checker catalogue. Keep exact-repeat detection on the existing floor and resolve semantic quality through the chosen judgment policy.
- R4. Reusing an old pass after edits can miss regressions. Keep freshness binding. If judgment scope changes, define its actual inputs and invalidate against those inputs rather than bypassing the hash.
- R5. A round cap on each newly flagged page still permits many expensive network passes. Apply the existing budget at the chosen review scope and make exhaustion visible, without representing HALT as acceptance.

## 4. Feedback loops and existing carriers

- F4. Scratch: ownership is enforced for Write/Edit but Bash retains ambient filesystem access. A skill-local cleanup warning cannot remove that capability. `validateForkScratch` already defines ownership, but shell-text matching would not enforce arbitrary filesystem operations. If the actor is proven, evaluate a real execution boundary or removal of the unnecessary destructive capability. Until then, retain evidence rather than add guards around an unknown event.
- F5. Capture: full verification exposes event timing, retry passes obscure causality, and unrelated leaves pay repair rounds. `captureRoute` already owns lifecycle accounting, timeout and route/width context. Fix that boundary once with a reproducing event trace. The existing flaky ledger already proves recurrence, so no separate flake database is needed.
- F6. Copy: rewrite invalidates the global verdict, fresh judgment finds additional shapes, independently dispatched writers choose new shared forms, and another global judgment starts. Removing recurring subjective gating is the simplest class-level removal if policy allows it. If policy retains it, a stable finding task and one owner of cross-site replacement choices must work together. Existing verdict findings, repair items, shared objectives, HALT logs and operator dispositions are carriers to evaluate before adding files or services.

Evidence E7 — **model-knowledge/inference**, 2026-10-30: F4–F6 and the fork tradeoffs are causal hypotheses/design judgments derived from E1–E6, not measured fixes. Local searches inspected `scratch`, `tmpdir`, `rm -rf`, `cleanup`, `startedSeq`, `COPY_REPAIR_LIMIT`, `round`, `group`, and verdict bindings. No external searches or practitioner interviews performed. Q4/Q9 identify the missing practitioner evidence.

## 5. Signals that change the next move

- F7. #495 is no longer reasonably recorded as repaired. Three post-repair same-tree flips are concrete new evidence.
- F8. #505 has a written stop policy already. Its missing pieces are stable review scope, coordinated repair choices and an explicit residual disposition, not simply another numeric limit.
- F9. #434 still lacks the evidence needed to choose a repair. Repeating its prior charting without finding the actor would repeat the same unresolved investigation.
