# Round 5 · B independent position

2026-09-18. Read-only. Recommendation: **C2, a fixed pool of thin dispatch skills sharing the existing worker implementations.** The operator has reopened the storage preference in favor of simplicity. Fresh isolated workers and one maintained implementation are the substantive intent. Temporary file creation is one proposed means, not necessary to achieve it.

## Comparison

| Candidate | Concepts a maintainer holds | Runtime machinery and failures | Relative diff | Intent fidelity |
|---|---|---|---|---|
| **C1 · Temporary copies per round** | Original worker, generated dispatch identity, run ownership, host discovery state, cleanup state | Publication, discovery barrier, mapping, terminal deletion and crash recovery. Missing host announcement prevents dispatch. Stale files outlive killed runs. | Medium across prep, hooks, registry, ignore rules and recovery | Fresh contexts and arbitrary requested names, one maintained source. Satisfies literal temporary copies, adds the most lifecycle work. |
| **C2 · Fixed thin slots** | Original worker contract and reusable dispatch slot | One shared renderer, dispatch-to-contract resolution, per-session slot occupancy. No per-round catalog changes. Slot reused while live triggers the same-name scheduling problem. | Smallest reliable runtime change, though more than adding stub files | Fresh contexts, one maintained worker body, N concurrent workers up to pool capacity. Keeps small permanent dispatch files, not N maintained worker implementations. |
| **C3 · Slots replace batch skill folders** | Parent worker contract/route and reusable dispatch slot | Still needs selection, rendering, slot occupancy and lifecycle correlation. Adds migration risk for phase, repair, log and context resolution. | Largest: move ten contracts, change references and their validation/tests | Same runtime intent as C2. Deletes dedicated batch folders, but does not eliminate the distinction between worker behavior and dispatch identity. |
| **C4 · Generate a fixed pool at SessionStart** | C2 plus installation/session ownership | Startup generator and reload request. Cleanup becomes complicated across sessions if files are shared, or catalog size grows if names are session-specific. | Medium | Avoids committed slot files and per-round discovery, but does not multiply/delete precisely per round. Less simple than C2. |

C4 uses the previously inspected SessionStart `reloadSkills` capability. It is an alternative only if avoiding committed files is still a hard requirement. It should not be added alongside C2 as another supported mode.

## Recommended C2 boundary

**D1 · Keep worker contracts where they are.** The ten batch skills remain the authoritative worker definitions. Their body and `batch:` mappings are not copied into stubs or handoffs. Handoffs continue to name the original worker and carry work items. The orchestrator selects a free numbered dispatch skill internally, so blueprint authors continue specifying what work to run rather than which numbered slot to use.

**D2 · Keep the pool mechanical.** Commit N generated thin stubs with distinct canonical names and the same shared renderer entrypoint. One template/generator owns their repeated launch metadata. N is the supported session dispatch capacity, not a promise of unlimited concurrency. Validate that requested parallel_max fits the pool. Do not silently fall back to repeated names or generate overflow slots during a run.

Use a registry-compatible name, for example `meta-batch-slot-1`, or explicitly support a reserved slot namespace. The proposed literal `batch-slot-1` does not match today's registry pattern (`skill-registry.ts:64`). Do not make numbering or slot identity part of worker output contracts.

**D3 · Render the complete selected worker once.** The slot renderer must load the handoff, selected worker instructions and precisely selected context. Do not invoke the original worker through another Skill call, and do not load all ten workers into each fork. Existing `inject-context.ts:115-139,155-187` handles parent context selection but omits the worker body. For example, `dev-assemble-batch/SKILL.md:43-65` contains execution order, fidelity requirements and log instructions that must survive rendering. Resolve the existing dynamic injections deliberately rather than assuming injected command text executes again.

**D4 · Resolve identity once, retain both identities.** Claude receives the actual slot name. Framework contract checks receive the original worker identity, validated against the slot's assigned handoff. Current handoff equality (`validate-handoff-schema.ts:1255-1258`), phase equality (`validate-phase-sequence.ts:259-264`) and posttool progression (`posttool-core.ts:149-159`) all need the same resolved contract identity. Reuse the accepted session/tool-use/agent-id completion state for slot occupancy. Release a slot only after that run's terminal completion is settled. This prevents an early background receipt from making a still-running name appear free.

The same static files can serve separate sessions because the inspected host duplicate-name check uses the session task registry. Do not add a repository-global slot lock merely because files are shared. Occupancy and handoff correlation must be session-scoped. Existing output-path conflicts between sessions remain a separate concern.

**D5 · Be explicit about launch metadata.** All ten inspected batch workers currently use the same agent, background setting, model and effort. Their tool declarations differ: the two dev workers include Bash, while the other eight declare Read/Write (`SKILL.md:4-9` in each). Generic slots must define their actual launch metadata. Injecting a selected worker's frontmatter as text does not change the already-created fork. A common Read/Write/Bash declaration changes the preapproval surface for the other workers and must be an explicit choice, not described as exact metadata preservation. Avoid creating multiple pool types unless preserving that distinction is required.

## Disagreement with A

**F1 · C3 is not “one concept instead of two.”** Slot identity determines scheduling. Worker identity determines instructions, unit/repair routing and contracts. Moving the latter under parents changes its address, not its role. C3 still needs both. Existing parent reuse already exists in `inject-context.ts:115-139`, so C3 does not newly remove copies of parent libraries. It primarily relocates the ten worker contracts and changes their callers.

**F2 · Do not put worker implementation in handoffs.** C3's phrase “moves into the parent skill's subroutines and the handoff” needs narrowing. Handoffs should select a canonical contract and carry work data. Copying bodies or routing definitions into them creates per-run snapshots to debug and another place for stale instructions. Existing `make-batch-handoffs.sh:91-109` carries a skill reference and work items, not worker source. Keep that separation.

**F3 · C2 is simpler, but not just N tiny files and a renderer.** Identity resolution, session-scoped occupancy and launch metadata are necessary. Static slots remove discovery and generated-folder recovery. They do not remove failed-run completion or run-state recovery, which both choices inherit from taken 2a and the deadline. Do not sell “no race, no recovery” as a property of the whole batch system.

I favor A's C2 leaning under the reopened simplicity priority. I disagree with advancing to C3 merely because fewer batch folders appears simpler. C3 would be justified by a separate demonstrated contract-model problem, which this concurrency investigation has not established.

## Acceptance and research

**R1 · Prove functional equivalence:** render representative writing, dev and repair handoffs through a slot. Confirm the correct worker instructions, selected context, output/log contracts and launch settings. Checks should validate these functions rather than exact prose.

**R2 · Prove scheduling and completion:** five distinct slots must have a common interval of five live workers. Completing one must close only its authority and release only its slot. Cover synchronous duplicate suppression, cancellation and interrupted completion recovery. A background launch receipt is not completion.

**R3 · Preserve one operator choice:** present C2 as replacing runtime multiplication with a fixed dispatch capacity. If the operator reasserts that no persistent slot files is mandatory, choose C1 with its readiness and cleanup costs. Do not maintain both strategies.

Research tiers, 2026-09-18: **operator** — round5-brief.md's reopened simplicity priority and quoted intent. **Better-than-training** — cited repository code inspected today; all ten batch frontmatters compared; references searched across hooks/workflow, finding phase-flow, handoff, context-injection and fidelity tests. **Better-than-training, prior inspected source** — Claude 2.1.276 session task-registry duplicate-name branch and host discovery behavior, recorded with executable hash/offsets in round3-B.md and round4-B.md. Primary documentation previously inspected: [SessionStart reloadSkills](https://code.claude.com/docs/en/hooks#sessionstart). Comparative cost and recommendation are engineering deductions from those surfaces. No implementation or live concurrency test was performed in this pass.
