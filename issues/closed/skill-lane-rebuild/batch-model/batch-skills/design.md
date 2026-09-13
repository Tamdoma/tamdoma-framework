# Design: batch-skills

## Binding decisions, verbatim
### What is the batch execution model for the 8 parallelizable skills?
Operator 2026-09-12: "19a | 20 - explain it more | 21a | 22 - can we have multiple forks with 2 each? | 23a | 24a | 25a | 26a". One forked batch skill per batch subroutine. 8 units per worker default, audits 3. Probe script under `_shared/scripts` plus a LESSONS.md line per concurrency result. Repair lane: one `repair {kind, items}` unit field, `targeted/<kind>.md` per parent skill, one conditional inject line, one make-repair-handoffs.sh, gates emit `repairs`, gate phases marked `repairs_with`. One generic make-batch-handoffs.sh under `_shared/scripts`. Workers never write the manifest; finalize derives status from disk. Open: Q20 phase split (pending explanation), Q22 nested forks (docs check running).
- (A, docs check 2026-09-12) Official docs do not document the 2-concurrent fork limit or any setting to raise it. `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (default 3) allows nesting, but whether a nested fork gets its own concurrency budget of 2 is undocumented. Whether `Skill` can appear in a fork's `allowed-tools` is undocumented. Q22 needs a probe, not a decision.

- (A, 2026-09-12) Subphases: the concept exists as a doc rule only. phase-decomposition-rules.md SPLIT-01 says a skill with prep, execution, batch or finalize steps should be split into phases, and blueprint phases carry a `scope:` label (prep, execution). No hook reads `scope` for lifecycle purposes. In local-business-website only content-writing is split (prep + execution, no finalize). composition-maps, development-data-extraction and development-page-assembly are single phases carrying prep, batch and finalize inside one phase.

Operator 2026-09-12: "20a | 22a". Apply SPLIT-01 to every parallelizable phase in every blueprint (all three website blueprints, seo satellite-network, landing-pages advertising-landing-page) plus `global/_template`: prep phase (parent skill subroutine, orchestrator side), execution phase (forked batch skill), finalize phase (parent skill subroutine, sync from disk). The concurrency probe script also probes nested forks (a dispatcher fork running two workers); batch math plans on 2 concurrent until a recorded probe says otherwise. Foreclosed: website-only split; skipping the probe.

### Which cost levers are locked by the epic?
Operator 2026-09-12: "27a - make sure to change everything where the default is opus-5 medium to opus-4-8 medium | 28a | 29 - why not get bash? Some batches in the dev phase might need it? | 30a | 31a". Default model claude-opus-4-8 at medium effort everywhere the default is declared: 58 SKILL.md files carry `model: claude-opus-5` today, plus `_template`, agent template and any hook or doc naming the default. Two-turn rule mandatory for batch skills with a function check. Verify subroutines ship scripts; one-script skills go script lane. Orchestrator overhead cuts are in this epic. Open: Q29 allowed-tools, operator asks why batch workers should not get Bash.

Operator 2026-09-12: "29b | 27 - yes". allowed-tools per skill: writer and composition batch skills get Read and Write; extraction and assembly batch skills get Bash too, guarded by the existing pretool Bash hooks. Default model confirmed claude-opus-4-8 medium in the 58 SKILL.md files, `_template`, `.claude/agents/_template/agent.md` and the two meta-create-skill kit templates.

### What is the single context-loading mechanism for a forked skill?
Operator 2026-09-12: "8a - but make sure to check it will work here. No blind copying. Maybe that solution isn't the best | 10a". Port the consumer inject-context.ts as the starting point, but verify it against this repo before shipping. Known differences found on read (A, 2026-09-12): the consumer script selects subroutines from `handoff.subroutines`, which Q11 removes from the handoff, so the route input must change; it hardcodes a workspace-to-principles map that must match this repo's `_principles/` folder; it uses `libraries.required` as a fallback when `context_loading` is absent (48 skills); write-batch.SKILL.md uses `${CLAUDE_PROJECT_DIR}` in its own `!` lines although F11 says that variable was unset in expansion, so the port must use only the script's own-location root. Conditional per-unit-type injection is standard for every batch skill. Q9 (context_loading) still open pending explanation.

Operator 2026-09-12: "9a". Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default.

### Where does a dispatch's subroutine route come from, and what does the handoff still carry?
Operator 2026-09-12: "11a - is there a better system where the skill itself decides and subcommands call it conditionally so it's more deterministic? I don't like the idea of control being outside of the skill, but it needs to be deterministic without fail | 12a | 13 - I don't understand | 14a". Handoff drops `subroutines` and `libraries` in the same leaf as the route rule. Orchestrator hand-authors id, blueprint, phase, objective, inputs, verified_inputs, outputs only. Open: whether the route lives in the skill (named routes in skill frontmatter, blueprint phase names one, injector selects by data) instead of the blueprint phase record. Q13 depends on that answer.

Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).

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
Owned surfaces: ten new skill folders, parent skills' `unit_execution` and batching frontmatter, `subroutines/targeted/*` under each parent, deletion of `subroutines/batch/*` and the shared base, `validate-parallel-execution.ts` batch-input and batch-evidence rules and their tests, `_template` batch guidance.
Interfaces: batch handoff units `{unit_id, unit_type, path, spec_path?, output_path?, repair?: {kind, items}}` as written by batch-scripts. Batch skill argument is the handoff path. Log contract lines `Route:` and `Turns:`.
Dependencies: batch-scripts (handoff generators the skills are tested against). Blueprints still declare the old batch/batch-writer route until blueprint-phase-split; `hooks:selftest` must stay green, so the mandate test's batch-route handling is adjusted here only as far as the deleted rules require, and blueprint-phase-split finishes it.

Exclusions: Blueprint edits. Orchestrator docs. Analytics column (run-trace-and-advance).
