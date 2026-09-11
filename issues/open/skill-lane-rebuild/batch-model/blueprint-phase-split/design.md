# Design: blueprint-phase-split

## Binding decisions, verbatim
### What is the batch execution model for the 8 parallelizable skills?
Operator 2026-09-12: "19a | 20 - explain it more | 21a | 22 - can we have multiple forks with 2 each? | 23a | 24a | 25a | 26a". One forked batch skill per batch subroutine. 8 units per worker default, audits 3. Probe script under `_shared/scripts` plus a LESSONS.md line per concurrency result. Repair lane: one `repair {kind, items}` unit field, `targeted/<kind>.md` per parent skill, one conditional inject line, one make-repair-handoffs.sh, gates emit `repairs`, gate phases marked `repairs_with`. One generic make-batch-handoffs.sh under `_shared/scripts`. Workers never write the manifest; finalize derives status from disk. Open: Q20 phase split (pending explanation), Q22 nested forks (docs check running).
- (A, docs check 2026-09-12) Official docs do not document the 2-concurrent fork limit or any setting to raise it. `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (default 3) allows nesting, but whether a nested fork gets its own concurrency budget of 2 is undocumented. Whether `Skill` can appear in a fork's `allowed-tools` is undocumented. Q22 needs a probe, not a decision.

- (A, 2026-09-12) Subphases: the concept exists as a doc rule only. phase-decomposition-rules.md SPLIT-01 says a skill with prep, execution, batch or finalize steps should be split into phases, and blueprint phases carry a `scope:` label (prep, execution). No hook reads `scope` for lifecycle purposes. In local-business-website only content-writing is split (prep + execution, no finalize). composition-maps, development-data-extraction and development-page-assembly are single phases carrying prep, batch and finalize inside one phase.

Operator 2026-09-12: "20a | 22a". Apply SPLIT-01 to every parallelizable phase in every blueprint (all three website blueprints, seo satellite-network, landing-pages advertising-landing-page) plus `global/_template`: prep phase (parent skill subroutine, orchestrator side), execution phase (forked batch skill), finalize phase (parent skill subroutine, sync from disk). The concurrency probe script also probes nested forks (a dispatcher fork running two workers); batch math plans on 2 concurrent until a recorded probe says otherwise. Foreclosed: website-only split; skipping the probe.

### Where does a dispatch's subroutine route come from, and what does the handoff still carry?
Operator 2026-09-12: "11a - is there a better system where the skill itself decides and subcommands call it conditionally so it's more deterministic? I don't like the idea of control being outside of the skill, but it needs to be deterministic without fail | 12a | 13 - I don't understand | 14a". Handoff drops `subroutines` and `libraries` in the same leaf as the route rule. Orchestrator hand-authors id, blueprint, phase, objective, inputs, verified_inputs, outputs only. Open: whether the route lives in the skill (named routes in skill frontmatter, blueprint phase names one, injector selects by data) instead of the blueprint phase record. Q13 depends on that answer.

Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).

### What is in the epic, and which of the seven leftover reports join the intake?
Operator 2026-09-12: "1a - but the bug must become their own chart later, so remember that. In fact, you can create the territory immediately, and we chart it later | 2a". Epic holds lane and dispatch work only (F5-F20, A1-A46). Per-phase defects from the dr-maintenance run (F13, F21-F40, A47-A107) get their own chart territory now at issues/chart/dr-maintenance-run-defects/, charted later. All seven leftover reports join this intake and close with the epic. Foreclosed: pulling the client-run defects into this epic; keeping dispatch-lane-mismatch separate.
Operator, same message: "Make sure we're doing the fixes across all website blueprints." Every blueprint-level change in this epic applies to all website blueprints (local-business-website, national-brand-website, ecommerce-website), not only the one the reference run used.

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
Owned surfaces: the six blueprint files, `test-parallel-execution-mandate.ts`, blueprint tests and fixtures, `phase-decomposition-rules.md` SPLIT-01 wording if it needs the finalize phase spelled out.
Interfaces: phase keys from handoff-contract-slim (`route`, `repairs_with`). Prep and finalize phases run on the orchestrator side by invoking the parent skill with a handoff whose phase names the route (a forked skill, not a script) unless the parent marks that subroutine `lane: script`.
Dependencies: batch-skills (batch skill names and the deleted batch/* routes). Cross-chart ordering with hooks-selftest-green is recorded in the leaf log.

Exclusions: New skill content. Docs beyond parallel.md wording already owned by orchestrator-docs-skill-lane.
