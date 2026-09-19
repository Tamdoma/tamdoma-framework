# Map A: framework-update-single-skill

## Territory (proportional)
Five skills, 5 SKILL.md (702 lines), 8 scripts (2,720 lines), 5 fixture suites (1,986 lines), 6 package.json test scripts, 1 skills:typecheck entry, SCRIPT_LANE_SKILLS in contracts-verify.ts:259, 4 hook tests naming the skills, 4 docs files, orchestrator.md:128. The scripts are already deterministic and typed; the duplication is in the SKILL.md plumbing (five frontmatters, one forked handoff JSON, cross-skill "Do not invoke twice" prose, "still independently invocable" criteria).

## Forks (material)

### F1 Runner shape: one typed runner script or a SKILL.md step list?
Today the order lives in prose across two SKILL.md files (factory-update Steps 1-7, fetchmerge Steps 1-3) and the model executes git commands by hand (fetchmerge SKILL.md:36-59). Fast+working = one `scripts/run-factory-update.ts` that does remote repair, fetch, ancestor short-circuit, risk scan, merge transaction, conflict partition, root-artifact connector, lockfile, commit, delta scan, version check, reconcile core, and returns one typed result with `halt` points that need an operator answer (AT_RISK confirm, unbumped-schema confirm, major schema decision). SKILL.md becomes: run the runner, answer its halt prompts, rerun with the confirmation token for that exact SHA pair, print the report.
- A (recommended): one runner, halts as typed results, SKILL.md thin. Reason: the model stops re-typing git; every git step is testable in fixtures (fetchmerge fixtures already do this at 802 lines).
- B: keep prose steps, just merge the four SKILL.md into one file. Cheaper, keeps the slow hand-driven git.
Pitfall: the pre-update-check confirmation "belongs to one exact SHA pair and is never reusable" (pre-update-check SKILL.md:56-58) must survive as a runner argument, not persisted state.

### F2 Reconciliation: fold the forked skill into the runner or keep a fork?
apply-framework-update is `context: fork` with a handoff (SKILL.md:16-19) and its core `run-reconcile.ts` is deterministic. The model-side remainder is Step 2/4 rename pairing and remaining-phase table rebuild (SKILL.md:95-200). Rename pairing is "unambiguous 1:1 old→new from the skill and blueprint diffs" — that is computable from the two-tree diff; anything else goes to ambiguous. Phase-table rebuild is a pure algorithm on frontmatter + blueprint YAML (lines 186-196).
- A (recommended): move the whole reconciliation into the runner, deterministic; MANUAL ATTENTION rows are output, not judgment. Drops the fork, the handoff JSON, the handoff-resolver crossing and validate-handoff-schema provenance entries (:1701-1707). Reason: no step there needs a model.
- B: keep a fork for the phase-table rebuild. Cost: one handoff shape, one forked session, the slowest part of the update stays.
Pitfall: `validate-handoff-schema.test.ts:1701-1707` pins run-reconcile.ts handoff fields; the leaf must delete that provenance or the suite fails.

### F3 Which operator prompts survive?
Existing: (1) committed-only AT_RISK aggregate confirm, (2) unbumped schema content confirm, (3) minor-version show-diff confirm, (4) major-version migration decisions, (5) origin URL prompt when origin absent (fetchmerge:29), (6) Botpoison-like none. Elegance = fewest prompts with the same safety.
- A (recommended): keep 1, 2 and 4; fold 3 into automatic apply with the diff in the report (minor bumps are additive by definition in this repo's schema policy, schema-sync SKILL.md:58-60 shows diff then confirms — but the schema is upstream-owned and already merged by that point, so declining changes nothing). Drop 5: a consumer without origin is a setup error reported, not prompted.
- B: keep all as-is.
Pitfall: schema-sync's "declined → merge remains intact, schema sync unresolved" (SKILL.md:41-43) is a half-state; with one runner, a decline must still write the report saying reconciliation is pending.

### F4 Standalone invocations: keep `/admin-pre-update-check` (no-arg divergence listing) and `/admin-schema-sync` as entry points?
commands.md:15-17 lists them; contracts-verify SCRIPT_LANE_SKILLS:259-267 enumerates them; orchestrator.md:128 lists schema-sync. Nothing programmatic calls them.
- A (recommended): delete all four skill folders; expose the divergence check as `run-factory-update.ts --check` (no merge, prints the risk verdict). Reason: one name, one doc entry, one enumeration.
- B: keep pre-update-check as a separate skill for consumers to run before pulling. Cost: two names, the exact drift this chart exists to remove.
Pitfall: lesson 2026-09-13 satellite-skill-enumeration-drift: hardcoded enumerations (contracts-verify, scan-skill-shape.test.ts:468-478, write-lane-reachability.test.ts:453-457, engine.test.ts:124, package.json skills:typecheck) all must move in the same leaf.

### F5 Tests: one suite or six?
Six package.json scripts, five run-fixtures.ts. Fetchmerge fixtures still build `tamdomasource/main` (run-fixtures.ts:642,710,787) while the skill now merges `tamdomasource/release`.
- A (recommended): one `test:factory-update` running one fixtures file per stage under `admin-factory-update/test/`, fixtures updated to publish a local `release` ref. Reason: one command in `checks`, fixtures match the live merge ref.
- B: keep six scripts, move paths. Cost: none functional, but the `release` fixture fix is required either way.

### F6 Merge ref and release workflow
Locked today: merge `tamdomasource/release`; `issues/**` ours. Runner must fail loudly when `release` is missing (framework not yet published) with the instruction to push main.
No fork; carry as lock.

## Practitioner questions
- What does a consumer see when it is 5 days behind (the #30/#32 reporter case)? Answer target: one command, one report, zero hand-advanced state.
- Can the runner be re-run after any halt without a reset? Today fetchmerge halts leave the merge uncommitted and require `git reset --hard <pre_merge_sha>` (fetchmerge:59). Runner should do the reset itself when the halt is pre-commit.

## Pitfalls
- run-root-artifact-merge.ts (928 lines) is the risky part; move it unchanged, don't rewrite.
- llm-context.md/getting-started.md/commands.md each document the chain; lesson 2026-09-12 sibling-doc-claim-scope: scope doc edits to all four files.
- Consumers that already have the old five skills get them deleted by the merge itself (upstream-preferred `.claude/`), so the first update after this lands must still run with the OLD skill on the consumer. Nothing to do, but the leaf report should state it.

## Fog
None that blocks a question; F1-F5 are sharp.

## Off route
- Changing what fetchmerge resolves (ours/theirs partition) or the protected-root connector's rules.
- Anything in the release-branch workflow (done today).
