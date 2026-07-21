# Position

The implementation should be a two-pass integration audit, not another removal project: derive a complete baseline occurrence set, reconcile or fix it, then rebuild the candidate set and produce final closure evidence from scratch. The approved planning decision is execution-ready, but the implementation brief is still a pending scaffold and must be synthesized into the concrete contract before `implement-issue` runs.

Use a transient, recorded Bun scanner rather than a committed verification script or an open-ended filesystem grep. It should obtain null-delimited paths from `git ls-files -z` plus `git ls-files --others --exclude-standard -z`, exclude `issues/`, read each candidate, emit one deterministic row per occurrence (`term id`, path, line, column, matched text), and return distinct statuses for clean reconcile, unledgered residue, and scanner failure. This preserves tracked contract files while excluding consumer runtime state, dependencies, local settings, generated browser artifacts, and managed worktrees according to the repository ignore boundary. (`.gitignore`)

The implementation should compare the occurrence rows mechanically against one ledger, using an exact occurrence key rather than trusting a filename. The only permitted classes are `prose`, `negative-proof fixture`, and `legacy migration`; an occurrence absent from the ledger, duplicated in the ledger, assigned to multiple classes, or assigned to a class outside that closed set is blocking. Pre-seeded expected files are review hints only.

The expected compatibility hits must be preserved and reclassified occurrence by occurrence. `migratePatchArchive` necessarily names the retired `.spec/learnings/` source and `corrections.md`, while its focused and hooked-path tests prove lossless migration and non-recreation of retired state. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`) The `improve-*` fixtures in `test-validate-mode-source.ts` are negative proofs that retired prefixes remain rejected, not active category registrations. (`.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix fixtures)

Add a positive registry matrix beside the residue results. For every registry surface inherited from leaf 02, record the observed prefix set and require exact equality with `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`; the canonical docs, hook validators, registry, and schemas currently agree on that set. (`CLAUDE.md`: `Conventions`; `.claude/docs/llm-context.md`: `## Skill Inventory`; `.claude/docs/naming-convention.md`: `### Category Prefixes`; `.claude/docs/creating-components.md`: `### Step 1: Copy the template`; `.claude/workflow/orchestrator.md`: `## Skill-Category Mapping`; `.claude/hooks/validation/skill-naming.ts`: `VALID_PREFIXES`; `.claude/hooks/infrastructure/skill-registry.ts`: `SKILL_NAME_PATTERN`; `.claude/schemas/agent.schema.yaml`; `.claude/schemas/batch.schema.yaml`; `.claude/schemas/skill.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`)

# Recommended Direction

1. Rewrite `implementation/plan.md` from the approved planning decision, carrying forward the exact candidate set, scan terms, ledger schema, preservation rules, three public gates, and evidence destination.
2. In the managed implementation root, create a transient scanner under an ignored temporary location or execute it from recorded inline Bun source. Do not commit the scanner.
3. Generate the baseline candidate list and raw occurrence output. Sort occurrences deterministically by path, line, column, and term id.
4. Build the per-occurrence ledger from the raw output. Permit only:
   - `prose` for ordinary-English `improve`/`improvement` family usage that does not register, route, validate, template, or load the retired category;
   - `negative-proof fixture` for assertions that retired names are rejected;
   - `legacy migration` for the migration implementation and tests that consume retired state only to move or reject it.
5. Treat every unmatched occurrence as a blocking straggler. Attribute each fix to leaf 01, 02, or 03, make only that smallest fix, and preserve the migration and rejection protections.
6. Re-enumerate the Git candidate set after all edits and regenerate the raw output and ledger reconcile from zero; do not reuse the baseline result as final evidence.
7. Record the positive eight-prefix registry matrix.
8. Run exactly `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`. These are the registered public gates; `hooks:verify` and `framework:verify` already compose their internal suites. (`package.json`: `hooks:typecheck`, `hooks:verify`, `hooks:verify:core`, `framework:verify`, `framework:verify:core`)
9. Record scanner source/command, candidate-set command, all exit statuses, final occurrence output, ledger, registry matrix, straggler attribution, and gate results in the implementation record. The framework gate must remain independent of mutable live issue data. (`.claude/docs/framework-overview.md`: `## Verification`)

# Risks

- **False closure from broad exemptions:** allowing a whole file because one occurrence is legitimate could hide active residue elsewhere in that file. Exact path/line/column/term keys and one ledger row per occurrence are mandatory.
- **Deleting protections to make grep empty:** the migration and negative fixtures intentionally mention retired concepts. Removing those hits would weaken the framework instead of closing the series. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix fixtures)
- **Stale evidence after edits:** any straggler fix can alter paths, line numbers, and match counts. Final evidence must come from a fresh candidate enumeration and complete rescan.
- **Ambiguous command success:** grep-style no-match and execution failure must not collapse into the same status. The scanner should fail specifically on read/process errors and separately on unledgered matches.
- **Overbroad prose classification:** `improvement` may be harmless English or a retired category token. The ledger reason must state why each prose occurrence cannot register, validate, route, template, or load a category.
- **Verification duplication confusion:** `framework:verify` includes `hooks:verify:core`, but the approved contract deliberately requires all three public commands. Do not optimize one away. (`package.json`: `framework:verify:core`)

# Simpler Alternative

If the baseline scan contains only the already expected migration, negative-proof, and ordinary-prose occurrences, make no source changes. Produce the exact ledger, positive registry matrix, fresh final scan, and three gate results. This is the preferred outcome because the leaf exists to prove closure, not manufacture edits.

# Checklist

- [ ] Replace the pending implementation scaffold with an execution-grade synthesis before implementation begins.
- [ ] Define the transient scanner and record its complete source or invocation.
- [ ] Enumerate tracked plus non-ignored untracked candidates, excluding `issues/`, with null-delimited Git output.
- [ ] Scan every approved term and emit deterministic path/line/column/term occurrence rows.
- [ ] Re-derive every expected migration and rejection-fixture occurrence; grant no file-wide exemptions.
- [ ] Reconcile all non-blocking hits against the single three-class ledger.
- [ ] Fix and attribute every unledgered blocking hit, if any.
- [ ] Re-enumerate and rerun the full scan after the last edit.
- [ ] Record exact observed sets for every inherited live prefix registry and require the canonical eight-prefix set.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Record commands, statuses, final raw output, ledger, registry matrix, fixes, and gate results as closure evidence.
- [ ] Confirm no scanner or unrelated source change remains committed.

## Rebuttal Addendum

Claude is right about the overall five-step sequence, the working candidate-set command, recording the shell, keeping evidence in `implementation/plan.md`, and running the three gates cheapest-first. The proposed command was checked in the current checkout: it excludes `issues/` and still includes tracked root `CLAUDE.md`. The synthesis should adopt those parts.

Four execution defects need repair before adopting Claude's scan mechanics:

1. **The `xargs` pipeline cannot implement the stated exit-status contract.** GNU `xargs` returns 123 when any invoked command exits 1-125. A current-shell probe with one matching file and one clean file, forced into separate grep invocations, emitted the match but returned 123. That status cannot be interpreted as grep's “execution error” branch, nor as a global match/no-match result. Candidate-set size may cause multiple grep invocations, so wrapping the pipeline once does not fix the ambiguity. Use the transient Bun scanner from my position, or an explicit per-file status accumulator that distinguishes every child status; the former is smaller and also satisfies the no-permanent-scanner decision.

2. **`file + line + term` is not an exact occurrence key.** `grep -nH` emits one line even when the same term occurs twice on that line, so two occurrences can collapse into one ledger row. The final raw rows and ledger need path, line, column or byte offset, term id, and matched text. That makes duplicate, missing, and multiply classified rows mechanically detectable instead of relying on prose review.

3. **The belt-and-braces path check currently cannot detect retired folders.** The proposed ERE escapes its alternation as `test-review-code\|admin-review-handoff`, which did not match `.claude/skills/test-review-code/` in a current-shell probe. More fundamentally, grepping file contents cannot prove a forbidden pathname is absent: a file may live under a retired folder without containing its own path. The scanner must inspect normalized candidate pathnames separately from file contents and block either exact retired prefix `.claude/skills/test-review-code/` or `.claude/skills/admin-review-handoff/`. The content pattern should still scan the two retired skill names independently.

4. **The positive registry assertion is too narrow.** Checking only `llm-context.md` and the negative fixture proves neither every live registry is present nor that every registry carries all eight prefixes. The execution evidence needs the inherited registry matrix across the root convention, category docs, orchestrator table, hook prefix sets/regexes, registry map, and schema patterns; the inspected live surfaces currently agree on `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`. (`CLAUDE.md`: `Conventions`; `.claude/docs/llm-context.md`: `## Skill Inventory`; `.claude/workflow/orchestrator.md`: `## Skill-Category Mapping`; `.claude/hooks/validation/skill-naming.ts`: `VALID_PREFIXES`; `.claude/hooks/infrastructure/skill-registry.ts`: `SKILL_NAME_PATTERN`; `.claude/schemas/agent.schema.yaml`; `.claude/schemas/batch.schema.yaml`; `.claude/schemas/skill.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`)

Two smaller corrections should be folded in. Scan both literal `COR-N` and realized `COR-[0-9]+` forms rather than silently replacing the approved literal term with a single-digit pattern. Also run final scans and gates in the managed implementation root, not the primary checkout: the primary checkout owns lifecycle and consult artifacts, while the managed worktree is the implementation root whose final tree is being proved. (`.claude/docs/framework-overview.md`: `## Verification`) A cleanliness precondition should therefore mean no unexplained non-issue drift in that implementation root, not an unconditional clean primary checkout while the consult files are being updated.

The expected compatibility classifications remain correct and must stay occurrence-scoped: the migration implementation and tests intentionally consume the retired learnings tree, and the `improve-*` fixtures intentionally prove rejection. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix fixtures) The three public gates and their intentional internal overlap also remain exactly as Claude states. (`package.json`: `hooks:typecheck`, `hooks:verify`, `hooks:verify:core`, `framework:verify`, `framework:verify:core`)

With those repairs, there is no implementation fork: use Claude's evidence placement and gate ordering, but use one transient Bun scanner that checks both pathnames and contents, emits exact occurrence coordinates, enforces the closed ledger mechanically, and runs against the managed implementation tree.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-20: Added Codex's independent implementation position from the approved planning decision and live verification surfaces.
- 2026-07-20: Added Codex rebuttal round 1; accepted Claude's sequence and evidence placement while repairing xargs status folding, occurrence identity, pathname scanning, registry coverage, and implementation-root scope.
