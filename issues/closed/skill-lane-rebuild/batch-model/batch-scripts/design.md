# Design: batch-scripts

## Binding decisions, verbatim
### What is the batch execution model for the 8 parallelizable skills?
Operator 2026-09-12: "19a | 20 - explain it more | 21a | 22 - can we have multiple forks with 2 each? | 23a | 24a | 25a | 26a". One forked batch skill per batch subroutine. 8 units per worker default, audits 3. Probe script under `_shared/scripts` plus a LESSONS.md line per concurrency result. Repair lane: one `repair {kind, items}` unit field, `targeted/<kind>.md` per parent skill, one conditional inject line, one make-repair-handoffs.sh, gates emit `repairs`, gate phases marked `repairs_with`. One generic make-batch-handoffs.sh under `_shared/scripts`. Workers never write the manifest; finalize derives status from disk. Open: Q20 phase split (pending explanation), Q22 nested forks (docs check running).
- (A, docs check 2026-09-12) Official docs do not document the 2-concurrent fork limit or any setting to raise it. `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (default 3) allows nesting, but whether a nested fork gets its own concurrency budget of 2 is undocumented. Whether `Skill` can appear in a fork's `allowed-tools` is undocumented. Q22 needs a probe, not a decision.

- (A, 2026-09-12) Subphases: the concept exists as a doc rule only. phase-decomposition-rules.md SPLIT-01 says a skill with prep, execution, batch or finalize steps should be split into phases, and blueprint phases carry a `scope:` label (prep, execution). No hook reads `scope` for lifecycle purposes. In local-business-website only content-writing is split (prep + execution, no finalize). composition-maps, development-data-extraction and development-page-assembly are single phases carrying prep, batch and finalize inside one phase.

Operator 2026-09-12: "20a | 22a". Apply SPLIT-01 to every parallelizable phase in every blueprint (all three website blueprints, seo satellite-network, landing-pages advertising-landing-page) plus `global/_template`: prep phase (parent skill subroutine, orchestrator side), execution phase (forked batch skill), finalize phase (parent skill subroutine, sync from disk). The concurrency probe script also probes nested forks (a dispatcher fork running two workers); batch math plans on 2 concurrent until a recorded probe says otherwise. Foreclosed: website-only split; skipping the probe.

### How is a dispatched assignment made exact, and how is its execution proven afterwards?
Operator 2026-09-12: "32a | 33a | 34a | 35a". Route line in the skill log, `subroutines_read` analytics column, replay-injection script. Orchestrator advances the phase after the DONE log and the hook accepts the next phase in sequence. One line per completed batch while a queue drains. One named validator error per rule, never truncated, full list in the tool result.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

### Current interpretation

Carry the creation-locked block above verbatim into each leaf design, together with this interpretation. Its chunk terminology refers to the leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/scripts/{make-batch-handoffs.sh,make-repair-handoffs.sh,sync-manifest.sh,probe-fork-concurrency.sh}` plus a probe skill fixture under `.claude/skills/_shared/` if the probe needs one, tests or fixture checks for each, removal of write-content/scripts/sync-manifest.sh.
Interfaces: manifest YAML keys unit_id, unit_type, path, status, plus per-unit keys; batch assignments YAML with contiguous unit ranges and total_batches = ceil(units / units_per_agent_per_round); repairs block `repairs: [{unit_id, kind, items}]`.
Dependencies: handoff-contract-slim (the handoff shape these scripts write). Scripts avoid `$(...)` in commands the orchestrator types inline, per the Bash pretool crash owned by hooks-reports-import.

Exclusions: Batch skills themselves and per-skill prep subroutines (batch-skills). Blueprint edits (blueprint-phase-split).
