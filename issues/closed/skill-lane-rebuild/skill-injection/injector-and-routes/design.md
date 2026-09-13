# Design: injector-and-routes

## Binding decisions, verbatim
### What is the single context-loading mechanism for a forked skill?
Operator 2026-09-12: "8a - but make sure to check it will work here. No blind copying. Maybe that solution isn't the best | 10a". Port the consumer inject-context.ts as the starting point, but verify it against this repo before shipping. Known differences found on read (A, 2026-09-12): the consumer script selects subroutines from `handoff.subroutines`, which Q11 removes from the handoff, so the route input must change; it hardcodes a workspace-to-principles map that must match this repo's `_principles/` folder; it uses `libraries.required` as a fallback when `context_loading` is absent (48 skills); write-batch.SKILL.md uses `${CLAUDE_PROJECT_DIR}` in its own `!` lines although F11 says that variable was unset in expansion, so the port must use only the script's own-location root. Conditional per-unit-type injection is standard for every batch skill. Q9 (context_loading) still open pending explanation.

Operator 2026-09-12: "9a". Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default.

### Where does a dispatch's subroutine route come from, and what does the handoff still carry?
Operator 2026-09-12: "11a - is there a better system where the skill itself decides and subcommands call it conditionally so it's more deterministic? I don't like the idea of control being outside of the skill, but it needs to be deterministic without fail | 12a | 13 - I don't understand | 14a". Handoff drops `subroutines` and `libraries` in the same leaf as the route rule. Orchestrator hand-authors id, blueprint, phase, objective, inputs, verified_inputs, outputs only. Open: whether the route lives in the skill (named routes in skill frontmatter, blueprint phase names one, injector selects by data) instead of the blueprint phase record. Q13 depends on that answer.

Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).

### In what order does the lane flip happen?
Operator 2026-09-12: "3a | 4a". Staged: injection first while `context: fork` stays inert, then flip, then batch skills, then teardown. Every leaf leaves hooks:selftest, hooks:parity and contracts:verify green (Q38a). Skill-frontmatter leaves ship a script check and one operator smoke dispatch in a fresh session, recorded in the leaf. Foreclosed: atomic cutover; script-only verification.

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
Owned surfaces: `.claude/skills/_shared/scripts/inject-context.ts`, `.claude/skills/_shared/scripts/replay-injection.sh`, the injected block in every SKILL.md and `_template/SKILL.md`, the `routes:` field on every skill with subroutines, the `routes:` documentation in `skill-shape-contract.md`, one injector test.
Interfaces: `bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path-from-repo-root> [route-name]`. Output is markdown sections separated by `---`. Exit non-zero on any missing listed file. Conditional per-unit lines inside batch skills (unit type present, repair field present) are the batch-skills leaf's concern but must be expressible with this script or plain `jq` lines.
Dependencies: none. `context: fork` and `disable-model-invocation` stay as they are; nothing dispatches through the Skill lane yet.

Exclusions: Frontmatter sweeps (flag, model, lane, allowed-tools, context_loading tables for the 48 flat-list skills) belong to skill-frontmatter-sweep. Validator changes belong to handoff-contract-slim. No batch skills.
