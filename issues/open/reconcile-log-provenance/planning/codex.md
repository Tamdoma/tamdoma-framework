# Position

The locked direction is sound, but implementation should separate three concerns that currently meet only in the `import.meta.main` block: derive and validate the declared destination, migrate this skill's legacy records, then render and create the new record without overwrite. The current core resolves any repo-root `log_path`, creates its parent, and writes unconditionally, so the writer is the smallest complete enforcement boundary for all three concerns. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `resolveHandoffPaths` and `import.meta.main`)

Use the filename shape `<YYYY-MM-DD>-reconcile-<pre12>-<post12>.md`. Both range endpoints are necessary because the rendered artifact already defines the unit of work as `pre_merge_sha..post_merge_sha`; twelve lowercase hexadecimal characters per endpoint are short enough to scan and substantially less collision-prone than seven-character abbreviations. The factory must author that exact shape from the already-known transaction SHAs rather than leaving runtime code to silently repair an incorrect handoff. (`.claude/skills/admin-factory-update/SKILL.md`, reconciliation handoff template; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `renderLog`)

Destination validation should require all of the following before any state write, migration, directory creation, or log write: the resolved parent is exactly `/.spec/administration/logs/admin-apply-framework-update/`; the basename matches the range-keyed template; and its two SHA components equal the normalized prefixes of the handoff's full SHAs. This is stricter and more debuggable than merely checking that the path starts with `/.spec/administration/`, and it honors the existing `admin: administration` mapping without broadening the global validator. (`.claude/hooks/validation/validate-spec-path.ts`, `PREFIX_TO_CATEGORY`; `.claude/hooks/infrastructure/skill-registry.ts`, `PREFIX_TO_CATEGORY`)

Legacy migration should be live-run only. A dry run is a rehearsal and must not mutate either workspace state or the audit tree; instead its log should include a `## Would Migrate Legacy Logs (N)` section. A live run should enumerate only regular `.md` files directly under `/.spec/admin/logs/admin-apply-framework-update/`, move each to the same basename under the canonical directory, and record every source-to-destination move. If a destination already exists, HALT before any move or state write rather than merge, rename, overwrite, or infer equivalence. After successful moves, leave the empty legacy directory alone: move-only means the implementation should not turn directory cleanup into deletion scope. This bounded source is consistent with the skill's existing declaration that legacy `logs/admin/` paths are unauthorized. (`.claude/skills/admin-apply-framework-update/SKILL.md`, Safety rules and Enforcement Changes)

The operation order should be transactional with respect to predictable failures: validate all inputs and preflight every migration collision plus the new-log collision first; only then perform live migration and state writes; finally create the new log with exclusive-create semantics. Preflight prevents known collisions from producing partial mutation, while exclusive creation (`flag: "wx"`) closes the race between the existence check and write. The existing success contract can remain `DONE\nLog: <path>` only after that exclusive write succeeds. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `import.meta.main`; `.claude/skills/admin-apply-framework-update/SKILL.md`, Return Format)

Mode honesty belongs in `renderLog`: add `created`, `mode`, mode-derived `status`, and mode-derived repair/migration headings from one explicit run-mode value. This closes the current mismatch where the skill template specifies `created`, dry-run prose promises would-be repairs, but the renderer hardcodes `status: complete` and `## Repaired`. (`.claude/skills/admin-apply-framework-update/SKILL.md`, framework update log template and dry-run acceptance criterion; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `renderLog`)

# Recommended Direction

1. Add small pure helpers in `run-reconcile.ts` for the range-keyed basename, canonical destination assertion, legacy migration plan, and mode-sensitive log rendering; keep filesystem mutation in the main execution lane.
2. Standardize on `<date>-reconcile-<pre12>-<post12>.md`, with the factory authoring it and the reconcile writer verifying it against the handoff SHAs.
3. Preflight destination validity, all legacy move collisions, and the new-log collision before any mutation. Emit specific `HALT: LOG_DESTINATION_MISMATCH`, `HALT: LEGACY_LOG_COLLISION`, or `HALT: LOG_ALREADY_EXISTS` errors with source/attempted paths and merge-range context.
4. On live runs, move this skill's legacy Markdown logs by basename and record the moves. On dry runs, report the planned moves without moving them.
5. Write the final log with exclusive creation, not an existence-check-plus-overwrite sequence.
6. Update `admin-factory-update/SKILL.md`, `admin-apply-framework-update/SKILL.md`, `architecture.md`, and the relevant reference-index row in lockstep with the executable behavior. The present architecture rule is workspace-first, so the locked cross-workspace root exception must be explicit rather than implied. (`.claude/docs/architecture.md`, `Deliverable Placement`; `.claude/docs/reference-index.md`, admin reconciliation rows)

# Risks

- A 12-character prefix is not mathematically unique. Comparing the filename components to the full handoff SHA prefixes prevents caller mismatch, while exclusive creation still refuses the rare prefix collision instead of overwriting.
- Migration plus state repair cannot be fully atomic across multiple files. Complete preflight removes deterministic partial-failure cases, but an I/O failure after the first move can still leave a partial migration; the error must propagate with the failing source and destination rather than report success.
- Moving legacy logs by a broad recursive scan could absorb unrelated administration history. Restrict migration to this skill's exact legacy directory and direct `.md` children.
- If dry run migrates files, the artifact's rehearsal claim becomes false. Keep all migration mutation behind the same live-mode boundary as state writes.
- Updating only skill prose would leave the reference index describing a weaker reconciliation core. Spot-check and update its row when behavior changes. (`.claude/docs/reference-index.md`, `run-reconcile.ts` row)

# Simpler Alternative

Implement only range-keyed exclusive creation and mode-honest rendering, then mark the legacy tree historical. This is smaller and fixes data loss, but it violates the operator-locked requirement that reconciliation consolidate its own legacy records under one canonical root, so it is not recommended.

# Checklist

- [ ] Define and fixture the exact 12-character two-endpoint filename contract.
- [ ] Validate canonical directory, basename shape, and SHA-prefix equality before every mutation.
- [ ] Plan legacy moves purely; reject any destination collision before applying the plan.
- [ ] Keep migration live-only and render would-migrate evidence during dry runs.
- [ ] Render `created`, `mode`, mode-derived `status`, and repair/migration headings.
- [ ] Use exclusive-create semantics for the new log.
- [ ] Add fixtures for different ranges on one date, identical-range collision, invalid destination, migration success, migration idempotence, migration collision, and dry-run non-mutation.
- [ ] Update both skill contracts, architecture placement exception, and reference-index description.
- [ ] Run the reconcile fixtures, hook typecheck, and full hook verification.

## Rebuttal Addendum

Claude identifies one real composition gap that my independent position missed: dry-run and live artifacts for the same range cannot share one target, because the required rehearsal log would then block the later live run. I accept a mode-specific filename, with `-rehearsal` on dry runs and no suffix on live runs. This preserves collision refusal within each mode while allowing the normal rehearse-then-run sequence. The validator permits the resulting hyphenated task component. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootOutputPatterns` skill-execution-log pattern)

I also accept Claude's pure-planner fixture shape and its correction that the architecture change should repair the general documentation mismatch rather than invent a fictional validator exception. Root output patterns are always included, while workspace patterns are added when a workspace exists; therefore root-scoped category logs are live-valid even though `architecture.md` currently says they are valid only without a workspace. The synthesis should sharpen the existing `## Doc/Code Tensions` entry accordingly and explain that this cross-workspace administrative log uses an already-valid root lane. (`.claude/hooks/validation/validate-spec-path.ts`, `buildValidSpecPatterns`; `.claude/docs/architecture.md`, `Deliverable Placement`)

I do not accept deriving `created:` or the filename date from the post-merge commit. The locked brief asks for the artifact's **creation date**, while a commit date describes source history and may predate the reconciliation run. The acceptance criterion is scoped to same-day survival and to refusing an existing exact target; it does not require a range reconciled on different days to map to one eternal filename. Reusing the execution date already authored by the factory keeps `created:` semantically honest and avoids an additional Git subprocess and failure mode. The merge range remains the provenance identifier. (`.claude/skills/admin-factory-update/SKILL.md`, reconciliation `log_path`; `.claude/skills/admin-apply-framework-update/SKILL.md`, framework-update log frontmatter; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `renderLog`)

I retain 12 hexadecimal characters per endpoint rather than seven. Nothing in the path validator limits task length, and this framework already receives full pre/post SHAs, so a longer readable prefix reduces avoidable collision risk without changing the path class. “Git default abbreviation” is not a repository contract and can vary with repository size/configuration; the implementation should choose and test a fixed length. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootOutputPatterns`; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `ReconcileHandoff` inputs)

I reject exporting and centralizing `PREFIX_TO_CATEGORY` in this issue. The writer does not need a third general prefix map: it needs one skill-specific canonical directory constant and exact-path equality. Refactoring two enforcement modules to share a mapping expands a reconciliation-log fix into hook infrastructure, adds coupling from a skill runtime to registry internals, and is not necessary to satisfy any locked criterion. The two maps are currently private, and the peer's claimed skill-to-validation-module import precedent was not present in the directly cited connector surface. Keep that pre-existing duplication out of scope unless a separate issue owns it. (`.claude/hooks/infrastructure/skill-registry.ts`, `PREFIX_TO_CATEGORY`; `.claude/hooks/validation/validate-spec-path.ts`, `PREFIX_TO_CATEGORY`; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, imports)

Finally, I reject treating a legacy destination collision as a non-blocking warning. Leaving the source in `admin/` means logs do not accumulate under exactly one root, directly failing the locked acceptance criterion. The update must preflight all migration destinations before state mutation and HALT with both paths when a move cannot be completed without overwrite. That does not delete or rewrite history; it surfaces the operator action needed to reconcile genuinely conflicting records. Dry runs should report the same condition as “would halt” without moving anything. (`.claude/skills/admin-apply-framework-update/SKILL.md`, Safety rules and legacy-path enforcement prose; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, current state-write and log-write order)

The merged direction should therefore be: execution-date filename; fixed 12-character pre/post components; rehearsal suffix; exact declared-path equality; pure exported planners/renderers with thin filesystem application; writer-local canonical constant; full migration preflight with collision HALT; exclusive creation; and a general architecture-doc correction matching the already-live root pattern.

## Addendum Log

- 2026-07-24: Scaffold created during seed import.
- 2026-07-24: Added Codex's independent planning position from the sharpened brief and live reconciliation surfaces.
- 2026-07-24: Added Codex's round-one rebuttal to Claude's independent planning position; accepted the rehearsal suffix and general architecture-doc repair, while retaining execution-date provenance, fixed 12-character range keys, writer-local validation, and blocking migration collisions.
