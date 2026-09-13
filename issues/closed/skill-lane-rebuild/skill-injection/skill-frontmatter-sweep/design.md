# Design: skill-frontmatter-sweep

## Binding decisions, verbatim
### Which skills run as forks, which as scripts, and which stay user-only?
Operator 2026-09-12: "5a | 6a | 7a". Drop `disable-model-invocation` from every skill and `_template`, no user-only list. Add a `lane: script` frontmatter field; the orchestrator runs script-lane skills itself with no worker, audited per skill in the injection issue. The 8 non-forked admin skills (factory-update, fetchmerge, select-extensions, pre-update-check, project-init, project-status, schema-sync, select-blueprint) go script lane where they are one script. Foreclosed: user-only exceptions; forking everything; leaving admin skills inline.

### Which cost levers are locked by the epic?
Operator 2026-09-12: "27a - make sure to change everything where the default is opus-5 medium to opus-4-8 medium | 28a | 29 - why not get bash? Some batches in the dev phase might need it? | 30a | 31a". Default model claude-opus-4-8 at medium effort everywhere the default is declared: 58 SKILL.md files carry `model: claude-opus-5` today, plus `_template`, agent template and any hook or doc naming the default. Two-turn rule mandatory for batch skills with a function check. Verify subroutines ship scripts; one-script skills go script lane. Orchestrator overhead cuts are in this epic. Open: Q29 allowed-tools, operator asks why batch workers should not get Bash.

Operator 2026-09-12: "29b | 27 - yes". allowed-tools per skill: writer and composition batch skills get Read and Write; extraction and assembly batch skills get Bash too, guarded by the existing pretool Bash hooks. Default model confirmed claude-opus-4-8 medium in the 58 SKILL.md files, `_template`, `.claude/agents/_template/agent.md` and the two meta-create-skill kit templates.

### What is the single context-loading mechanism for a forked skill?
Operator 2026-09-12: "8a - but make sure to check it will work here. No blind copying. Maybe that solution isn't the best | 10a". Port the consumer inject-context.ts as the starting point, but verify it against this repo before shipping. Known differences found on read (A, 2026-09-12): the consumer script selects subroutines from `handoff.subroutines`, which Q11 removes from the handoff, so the route input must change; it hardcodes a workspace-to-principles map that must match this repo's `_principles/` folder; it uses `libraries.required` as a fallback when `context_loading` is absent (48 skills); write-batch.SKILL.md uses `${CLAUDE_PROJECT_DIR}` in its own `!` lines although F11 says that variable was unset in expansion, so the port must use only the script's own-location root. Conditional per-unit-type injection is standard for every batch skill. Q9 (context_loading) still open pending explanation.

Operator 2026-09-12: "9a". Keep `context_loading` as the single subroutine-to-libraries map. The 48 skills that only carry a flat `libraries.required` list get a `context_loading` table in the injection issue so no skill injects its full library set by default.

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
Owned surfaces: frontmatter of every SKILL.md, `_template/SKILL.md`, `.claude/agents/_template/agent.md`, the two meta-create-skill kit templates, `skill-shape-contract.md` for the `lane` field, one frontmatter check script.
Interfaces: `lane: script | fork` (absent means fork). `context_loading` shape as already used by dev-build-astro (`always.libraries`, `targets.full.libraries`, `targets.subroutines.<name>.libraries`).
Dependencies: none. Runs in parallel with injector-and-routes; both edit SKILL.md files, which is allowed. The orchestrator-side behaviour for `lane: script` (run the script, read the log) is documented in orchestrator-docs-skill-lane.

Exclusions: No `routes:` field (injector-and-routes). No hook reads `lane` yet. Smoke dispatch in a fresh session happens in skill-dispatch-rule, because the Skill lane is still blocked by the non-canonical rule after this leaf.
