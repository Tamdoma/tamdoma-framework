# Batch pool, operator round C

Slot C, 2026-09-29. Repo lines from main at ccf636557. Binding inputs: destination-and-gate Taken (D1 to D5, 2026-09-28) and X1-A (2026-09-23), quoted where used.

## 1. What the fork is about, in plain language

Batch work does not fork the worker skill. The orchestrator forks one of five identical slot skills, `meta-batch-slot-1..5`, and the slot renders the worker's body into itself (`inject-context.ts:269-291`, the worker's frontmatter is stripped at line 280). Claude Code reads model and effort from the slot's frontmatter, so the slot's pin is what runs. Every slot is `claude-opus-5-5`/`medium` (`meta-batch-slot-1/SKILL.md:7-8`, written by `make-batch-slots.sh:19-20`). Two rules keep it that way: contracts-verify fails any worker whose pin differs from any slot (`contracts-verify.ts:431-435`), and the dispatch hook blocks a slot call whose handoff names a worker with a different pin (`effort-guard.ts:99-104`, wired at `pretool-skill.ts:171-180` and `:219-226`).

So today a batch worker cannot move to Sonnet on its own. Either the whole pool moves, or a second pool exists for Sonnet workers, or batch workers stay on Opus. X1-A foreclosed tiered pools and said a worker on another tier "needs an explicit pool decision". This round is that decision.

## 2. Material questions

- Q1 Do the five Opus slots stay as they are for the first wave? (Recommend yes.)
- Q2 When a batch worker's paired record passes at Sonnet medium or high, how does it run in production: a second pool, or not at all until the whole pool moves? (Recommend a second pool.)
- Q3 Is a pool keyed by model only, or by model and effort? (Recommend model and effort, one pool per pin.)
- Q4 What is the first Sonnet pool's effort and size? (Recommend medium, size 5.)
- Q5 When is the Sonnet pool generated: with the enforcement change, or with the first passing worker record? (Recommend with the first passing record.)
- Q6 Does the operator reopen X1-A's "Foreclosed: tiered slot pools" explicitly? (Required by the Carries. Q2's answer is that reopening.)

## 3. Options

- O1 Keep one pool on Opus medium. No batch worker moves, whatever its record says. Zero mechanism. Forgoes the highest-volume rows (write-batch, dev-assemble-batch, dev-extract-batch, design-compose-batch, design-shape-extraction-batch, test-schema-batch, test-meta-tag-batch).
- O2 Pools keyed by pin. The pool constant lists pools, each with a prefix, size, model and effort. The Opus medium pool keeps its name. A Sonnet medium pool is added when the first batch worker record passes. A worker's pin selects its pool. Recommended.
- O3 Move the whole pool to Sonnet medium. All 12 workers move at once at one effort. Fails D2 unless all 12 pass at medium, and two rows (design-variant-batch, test-rendered-satellite-batch) are keep-Opus in the skill table. Rejected.
- O4 Per-dispatch pin, the slot taking model and effort from the handoff. Not possible. Claude Code reads the pin from the slot's static frontmatter (skills doc, read 2026-09-29: with `context: fork`, `model` "sets the forked subagent's model"). A pin per (model, effort) needs a slot skill per (model, effort), which is O2.
- O5 Repin two of the five existing slots to Sonnet inside the same pool. Same mechanism cost as O2 with worse properties: the all-to-all equality rule must go, the "lowest-numbered free slot" rule in `parallel.md:103` breaks, and pool size per pin becomes 3 and 2. Rejected.

Recommendation: O1 for the enforcement change and the first wave (G7 step 1, zero pin changes), O2 as the standing answer, with the pool constant and the slot-name pattern generalized in the enforcement change so that adding the Sonnet pool later is a constant edit plus regeneration. Reason: D4 says a pool-coupled worker's pin "changes only together with the forks/batch-pool.md outcome". O2 is the only option that lets a passing worker flip without dragging the keep-Opus batch workers with it.

## 4. Research

| Tier | Claim | Source | Read |
|---|---|---|---|
| T1 vendor doc | With `context: fork`, `model` "sets the forked subagent's model". "In auto mode ... a model that auto mode doesn't support also isn't used, and the session keeps its current model." | https://code.claude.com/docs/en/skills, frontmatter table row `model` | 2026-09-29 |
| T1 vendor doc | "The `agent` field determines the execution environment (model, tools, and permissions)." The slots set `agent: general-purpose`. | same page, "Run skills in a subagent" | 2026-09-29 |
| T1 vendor blog | Sonnet 5.5 in Claude Code "runs at medium effort by default"; alias resolves from v2.1.284; "The default model stays Opus 5.5." | https://claude.dev/blog/building-with-claude-sonnet-5-5/ | 2026-09-28 |
| T1 vendor doc | Cache reads $0.20 on both models; input and output half price on Sonnet. Batch workers inject large kits, so the saving is on uncached input and output only. | https://platform.claude.com/docs/en/about-claude/pricing | 2026-09-28 |
| T2 repo lock | X1-A: slot pin drives the fork, "Verified by ... one scratch run from a different session model/effort showing opus-5-5/medium." This is the only evidence that the skill `model` beats the agent type's model. | issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18 | 2026-09-29 |
| T2 repo lock | D2: medium or high only. D4: pool-coupled worker trialed in a scratch consumer with a Sonnet-pinned scratch slot, production pin flips only with this fork's outcome. D5: cost per accepted result lower than the current Opus pin, which for every batch worker is Opus medium. | forks/destination-and-gate.md Taken | 2026-09-29 |

The vendor doc's two sentences (skill `model` sets the fork's model; the `agent` field determines the model) conflict on paper. X1-A's scratch run resolved it for Opus. The Sonnet pool needs the same run (runtime-proof fork).

## 5. Mechanism per option

### O1
None. Existing state.

### O2 (files and lines)
- `.claude/skills/_shared/constants/batch-slot-pool.json`: `{"size":5}` becomes a list of pools, each `{prefix, size, model, effort}`. Readers of `size`: `batch-lane.ts:210-212`, `parallel.md:65` and `:88`, `write-content/SKILL.md:183`.
- `make-batch-slots.sh:8-20`: loop over pools, template `model:` and `effort:` from the pool, directory name from the prefix. Regenerate.
- Slot-name pattern, one source: `hook-state-tracking.ts:163` `SLOT_SKILL_PATTERN` and the duplicate `isSlotSkillName` at `contracts-verify.ts:381-383`. Also imported or re-declared in `hook-state.ts`, `effort-evidence-reconcile.ts`, `skill-completion.ts`, `session-lease.ts`, `pretool-skill.ts`. Derive the pattern from the pool prefixes or widen it to `^meta-batch-(?:[a-z0-9]+-)?slot-\d+$`.
- `contracts-verify.ts:431-435`: replace "worker equals every slot" with two findings: `worker-without-pool` (no pool's pin equals the worker's pin) and `slot-pool-pin-mismatch` (a slot's file pin differs from its pool's entry). Add a regeneration check so a pool listed in the constant has all its slot directories.
- `effort-guard.ts:99-104` and `pretool-skill.ts:171-180`: unchanged. A Sonnet worker dispatched into an Opus slot is still blocked, which is the wanted behavior.
- `batch-lane.ts:195` and `:210-212`: `parallel_max` becomes the size of the pool whose pin equals the worker's pin. The worker pin is read the way `getSkillEffortPin` does (`skill-registry.ts:445-454`).
- `parallel.md:103`: "picking the lowest-numbered slot not recorded running" becomes "in the worker's pool". `:117` and `:124` state-block examples name the pool. `:65` and `:88` say the pool size is per pool.
- Parent skills with `parallel_max: 5` (10 of 12 parents; write-content derives it at `SKILL.md:174`; test-audit-design-impeccable and write-satellite-content carry none): value unchanged while both pools are size 5.
- Scratch and probe tools: `run-slot-scratch.ts:16`, `check-slot-scratch-run.ts:22-24` (`EXPECTED_MODEL`, `EXPECTED_EFFORT`, `SLOT` constants), `run-effort-guard-live.ts:17` and `:70`: take slot name and expected pin as parameters so runtime-proof covers each pool.
- Tests naming slots: slot-render (8 refs), pretool-skill (4), effort-failures (4), check-slot-scratch-run (4), slot-dispatch (4), contracts-verify (2), subagent-stop-completion (1), harness fixture `pretool-skill-baseline.json`, `context-loading-coverage.md`. One change, one green run.
- Oracle: each moved worker gets `{ model: 'claude-sonnet-5-5', effort, basis: paired_check }` per D1. The Sonnet pool's slots are not oracle entries; the pool constant is their source (D1 as corrected).

### O3
`make-batch-slots.sh:19-20` plus regeneration, all 12 worker pins, 12 oracle entries, 12 paired records at one effort. No pattern or verify change.

## 6. Pitfalls

- P1 Pools multiply by effort. A worker that passes only at high needs a Sonnet high pool, five more skill directories. Mitigation: pools are created from the constant on demand, and the first Sonnet pool is medium because every batch worker is compared against Opus medium under D5.
- P2 Wrong-pool dispatch. If the orchestrator picks a slot outside the worker's pool, the guard blocks with `slot-worker-pin-mismatch` and no slot record is left (`pretool-skill.ts:215-217`). Safe, but a wasted round trip. `parallel.md:103` must name the rule.
- P3 Auto-mode fallback. A Sonnet slot on a host that cannot resolve the model keeps the session model (skills doc). The evidence hook reports mismatch after the run. Runtime-proof per pool, and the 2.1.284 floor policy from the source round, are the mitigations.
- P4 Agent-type precedence. The slot's `agent: general-purpose` line and the skill `model` line both claim to set the model. Proven for Opus only (X1-A). Prove it for the Sonnet pool before any production flip.
- P5 `parallel_max` semantics. Handoffs carry `parallel_max` from the pool size (`batch-lane.ts:195`). If pool sizes ever differ, batch count per round differs by worker. Keep both pools at 5 until a reason appears.
- P6 Repair lane. Repair handoffs go to the same worker (`parallel.md:95`). Pool selection applies equally; nothing extra to build, but the trial must cover the repair route (D2: every route).
- P7 Half-migrated tests. Seven test files hardcode `meta-batch-slot-N`. A pattern change with stale tests gives a wall of red or a false green. Land as one change.
- P8 Cost comparison unit. Batch workers write N units per dispatch. D5's "per accepted result" must be per accepted unit, using the gate verdict, not per dispatch.
- P9 Rate limits. Two pools can run 10 forks at once only if two parents dispatch concurrently, which the phase model does not do. No change to `max_concurrent`.

## 7. How each option satisfies D2 and D4

- O1. D2: no batch worker moves, so nothing to prove. D4: a scratch trial is still possible by hand-pinning a scratch slot, but no production flip exists. "Pool-coupled workers flip only with this decision" holds because the decision is no flip.
- O2. D2: each worker's paired check runs in a scratch consumer whose Sonnet pool is generated from the constant, on every route the worker runs (create, repair, and each unit type in its `batch.units`). The worker's production pin flips to its passing effort together with its oracle entry, and contracts-verify's `worker-without-pool` finding forces the matching pool to exist in the same change. D4: the flip happens in the implementation leaf on a passing record; the pool exists because this fork said so, so the flip is "together with the forks/batch-pool.md outcome" and not before. Workers move one at a time. Keep-Opus batch workers never move.
- O3. D2: satisfied only if all 12 workers pass at the same effort, including the two keep-Opus rows. D4: one flip for 12 workers, so a single failing record blocks all. Does not satisfy the gate as written.

## 8. Answers I recommend

- Q1 yes. Q2 second pool (O2). Q3 keyed by model and effort. Q4 medium, size 5. Q5 with the first passing worker record, after the constant and pattern generalization land in the enforcement change. Q6 yes, reopened for O2 only, with "one pool per pin" as the new lock wording.
