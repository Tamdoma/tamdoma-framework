# Design: handoff-contract-slim

## Binding decisions, verbatim
### Where does a dispatch's subroutine route come from, and what does the handoff still carry?
Operator 2026-09-12: "11a - is there a better system where the skill itself decides and subcommands call it conditionally so it's more deterministic? I don't like the idea of control being outside of the skill, but it needs to be deterministic without fail | 12a | 13 - I don't understand | 14a". Handoff drops `subroutines` and `libraries` in the same leaf as the route rule. Orchestrator hand-authors id, blueprint, phase, objective, inputs, verified_inputs, outputs only. Open: whether the route lives in the skill (named routes in skill frontmatter, blueprint phase names one, injector selects by data) instead of the blueprint phase record. Q13 depends on that answer.

Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).

### Do deliverable path fields survive on the handoff, and how is output parity judged?
Operator 2026-09-12: "15a | 16a". Keep `outputs.deliverable_dir` and `log_path` only; parity checks each declared file resolves inside the dir; the dispatch hook creates the dir. Output posture comes from the skill's `output-type`; delete `handoff_output_mode` and the per-subroutine mode walk. Foreclosed: dropping deliverable fields; keeping per-subroutine mode.

### How is a dispatched assignment made exact, and how is its execution proven afterwards?
Operator 2026-09-12: "32a | 33a | 34a | 35a". Route line in the skill log, `subroutines_read` analytics column, replay-injection script. Orchestrator advances the phase after the DONE log and the hook accepts the next phase in sequence. One line per completed batch while a queue drains. One named validator error per rule, never truncated, full list in the tool result.

### Does the Skill lane get admission control, and does the Agent tool survive for non-skill work?
Operator 2026-09-12: "17 - eli | 18a". Delete pretool-agent.ts and posttool-agent.ts; the Agent tool becomes a plain harness tool with no framework rules. Q17 (admission ledger on the Skill lane) open pending explanation.

Operator 2026-09-12: "17a". No admission ledger on the Skill lane. The handoff validator plus pretool-skill is the gate. Lost with it: the PROCEED confirmation on large spawns and duplicate-handoff blocking. Foreclosed: porting spawn-gate to Skill.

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
Owned surfaces: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-parallel-execution.ts` only where it reads handoff.subroutines, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/scripts/validate-handoff.ts`, `.claude/workflow/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-schema.md` if separate, test fixtures.
Interfaces: handoff JSON keys id, mode, blueprint, phase, skill, objective, inputs, verified_inputs, outputs.deliverable_dir, outputs.log_path. Blueprint phase keys: name, skill, checkpoint, actor, scope, parallelizable, route (optional name, absent means default), repairs_with (used later by blueprint-phase-split). Error names: phase-not-in-blueprint, phase-scope-mismatch, skill-not-allowed-in-phase, phase-route-unknown, output-parity-mismatch.
Dependencies: injector-and-routes defines `routes:` on every skill; this leaf validates against it. The non-canonical rule still blocks live Skill dispatch, so behaviour is proven through the test harness and the preflight script.

Exclusions: Deleting the non-canonical rule (skill-dispatch-rule). Batch input requirements (batch_id, manifest_path, batch_assignments_path) stay until batch-skills removes batch/*. The Route line and phase advance (run-trace-and-advance).
