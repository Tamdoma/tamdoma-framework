# Round 4 · merged (A + B)

Operator ask: generate the distinct names on the spot per round, delete after, no persistent slot folders.

## Findings
- (both) Feasible. Live skill detection is documented for project `.claude/skills/` (skills.md:254). (B, installed source) the watcher polls every 2 s, 30 s once the session has been idle 60 s, with debounce; the model sees a "skills available" reminder when the catalog reloads. (A, measured) new skills became callable 20-60 s after creation. No shell-callable readiness signal exists; `reloadSkills` is SessionStart only (hooks.md:1193).
- (B) Generated file = the canonical batch SKILL.md copied with its name changed, keeping the injector line pointing at the original skill (F2). Thin stubs instead need a renderer that prints the full worker body plus resolved injections, because printed `!` lines are not executed recursively. (A) that renderer is a small injector flag: print handoff, named batch body, injected context; it is what a static pool needs too.
- (B) Generation belongs in `make-batch-handoffs.sh:79-111`, returning dispatch name next to each handoff; drop the hardcoded `work.parallel_max: 2` at :109.
- (both) Identity: handoffs and blueprints keep the original worker name; the hook resolves an owned dispatch name to it through a run mapping in hook state (`validate-handoff-schema.ts:1255-1258`, `validate-phase-sequence.ts:259-264`). Unmapped or expired names fail admission.
- (B) Cleanup: finalize deletes only that run's folders after SubagentStop completion; killed runs need recovery at next prep, never a blanket sweep because two sessions share the repo. `skill-registry.ts:64,86-102` scans without gitignore filtering, so generated folders enter the framework registry unless excluded; checksums.json hashes hook code only (F8); parity tests link the live tree (F9).
- (A) Cost comparison. Generated: readiness wait per round (2-60 s, model-observed), run mapping, ownership records, crash recovery, registry exclusion, gitignore rule, two-session safety. Static pool of N thin stubs: run mapping and renderer only; no race, no cleanup, no recovery. N stubs are 3-line files, not copies of worker logic.

## Recommendation split
- (A) Static pool, N = parallel_max, generated once by a script and committed. Fewest moving parts, obvious in a year.
- (B) Generated per round, conditional on an integration test of the listing barrier; matches the operator preference.
