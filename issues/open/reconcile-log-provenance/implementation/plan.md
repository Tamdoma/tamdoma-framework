# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Make the reconciliation log a durable, collision-free, mode-honest audit record under one canonical root.
- Execution outcome sought: One patch to `run-reconcile.ts` plus one additive export in `skill-registry.ts`, landing range-keyed naming, collision refusal, writer-local destination validation, non-blocking legacy migration, and mode-honest rendering — with every new decision expressed as an exported pure function and every mutation confined to `import.meta.main`.
- Why this implementation matters now: Same-day framework updates destroy each other's audit records today, and the surviving trail is split across a legacy `admin/` root and the canonical `administration/` root.
- Constraints and exclusions: Inherited verbatim from `planning/plan.md`, `## Constraints And Exclusions` — no log deletion/pruning, no dual canonical roots, no dry-run log suppression, no silent path redirection, no hand-migration of any one consumer's logs, move-only idempotent migration, no contradiction of `issues/open/skill-invocation-lane.md`, and no modification of `.claude/hooks/validation/validate-spec-path.ts`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

Both consultants ran the same live scan and converged on the execution shape, so the following is settled by agreement and is not re-argued below:

- The file is already pure-core-plus-thin-CLI. Every new decision becomes an exported pure function over already-read inputs; directory enumeration, `renameSync`, state writes, `mkdirSync`, and the log write stay inside `import.meta.main`. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, pure-core header comment)
- No new module, no logging service, no migration framework, no CLI subprocess harness, no shared path-policy module, no validator refactor. The existing fixture file is extended; no second harness is created.
- `PREFIX_TO_CATEGORY` is exported additively from `skill-registry.ts` with no change to its value shape or existing consumers. The validator's private duplicate at `.claude/hooks/validation/validate-spec-path.ts` is not touched — that is what keeps this patch off golden-tested enforcement surface.
- The factory authors the basename; the writer verifies and HALTs rather than silently repairing. `outputs.log_path` stays a complete file path and `DONE\nLog: <path>` is unchanged.
- The final log is created with `flag: "wx"`. Only `EEXIST` maps to `HALT: LOG_ALREADY_EXISTS`; every other filesystem error propagates with its path and operation context. No lock file, no rollback, no broad `try`/`catch`.
- Every collision — migration destinations and the new log — is preflighted before any mutation.
- Skill docs, `architecture.md` placement wording, and reference-index rows land in the same patch as the code.

Four points were genuinely contested. All four are resolved below on live evidence gathered during this synthesis pass.

### Resolved — the declared-path boundary is rebuild-and-compare, not a parsed-identity validator

Codex's independent position asked for one boundary function validating the canonical parent, fixed stem, date shape, SHA endpoints, mode suffix, and extension of the declared basename, returning a parsed identity. Claude argued that parser is a second grammar — the inverse decomposition of `reconcileLogBasename` — with nothing in the corpus comparing the two, which is exactly the path-validation drift Codex named as its own first risk. Codex's rebuttal conceded the point, calling full expected-path equality "a sound refinement of my parsed-identity recommendation, provided the SHA inputs are validated and normalized before basename construction."

The merged boundary is therefore:

- `extractLogDate(declaredBasename)` returns the `YYYY-MM-DD` prefix or HALTs on shape. This is the only field that must be extracted, because the execution date is a factory-supplied input the writer cannot derive and must not invent.
- `reconcileLogBasename` remains the sole owner of the basename grammar.
- `expectedLogPath` composes the imported category mapping, the skill name, and that builder.
- `assertDeclaredLogPath` is a single full-string equality. Every field check Codex enumerated falls out of the equality for free.

Codex's proviso is adopted in full as the next point.

### Resolved — SHA validation belongs on the handoff inputs, not on the declared basename

Codex's parser checked the SHA endpoints embedded in the *declared* basename. But the expected basename is built from `handoff.inputs.pre_merge_sha` and `handoff.inputs.post_merge_sha` (`run-reconcile.ts`, `import.meta.main` destructuring), and nothing in Codex's checklist validated those. A short, symbolic, or uppercase *input* endpoint therefore yields a wrong expected path, and the run HALTs with a destination mismatch blaming the factory's `log_path` while the real fault is upstream. Under full-string equality the declared side needs no field validation at all.

Both endpoints are validated against `^[0-9a-fA-F]{12,40}$` and lowercased before the twelve-character slice, HALTing as `HALT: INVALID_INPUT` — the code already used in this file for a bad `workspaces_root`.

"Normalized SHA values" has a concrete meaning that neither independent position wrote down. The framework's root skill-execution-log grammar is `.spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md` with the task component matched by `[a-z0-9-]+` — lowercase only. (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootOutputPatterns`, skill execution log) An uppercase-hex endpoint produces a basename outside the framework's own declared canonical shape. **This is a consistency requirement, not an enforcement path:** this script writes through `writeFileSync` inside a Bun process, so the PreToolUse `.spec/` guard never observes it. Lowercase normalization is required because the declared grammar says so, not because a hook would block it.

### Resolved — `mkdirSync` fires at the top of the mutation stage, and is assigned explicitly

Claude's ordering put `mkdirSync` between destination assertion and the canonical-directory read. Codex objected that creating the directory is itself a filesystem mutation, so placing it ahead of the collision scan weakens the no-mutation-on-HALT boundary the approved planning order establishes. Codex is right on the plan's own text: `planning/plan.md`, Workstream 5 orders assertion → collision scan → migration planning → mutation.

Claude's underlying complaint is nonetheless valid and is what makes this a real decision rather than a nit: Codex's independent ordering assigned directory creation to no step at all, and today `mkdirSync` sits at `run-reconcile.ts` immediately before the log write. Under Codex's order as written, the first `renameSync` into `administration/logs/admin-apply-framework-update/` would execute before that directory exists and throw `ENOENT` — on precisely the first-migration run the migration exists to serve.

Merged: preflight completes with zero mutation, reading an absent canonical directory as an empty basename list — the same external-state read the approved plan already grants the legacy directory, and not fallback behavior. `mkdirSync(canonicalDir, { recursive: true })` then fires exactly once as the first statement of the mutation stage, before the first migration move on a live run and before the `wx` write in both modes. It is assigned by the ordered structure below, never inherited from its current line position.

### Resolved — the `EEXIST` diagnostic derives its mutation disclosure; it does not hardcode one

Claude asked `logAlreadyExistsHalt` to disclose that workspace state repairs had already been written, so an operator does not re-run expecting idempotence. Codex objected that the claim is false in two of three reachable cases: a rehearsal writes no state, and a live run with no repaired workspaces writes none either.

Codex is right that the disclosure must not be hardcoded, and Claude is right that the operator needs it. The approved plan also locks `logAlreadyExistsHalt` as one builder shared by the preflight scan and the `EEXIST` mapper "so both paths emit the identical diagnostic." All three constraints hold together if the applied-mutation facts are a parameter: `logAlreadyExistsHalt(existingPath, preSha, postSha, appliedMutations)`. The existing path and merge range are always present as locked. `appliedMutations` is empty at the preflight call site by construction — nothing has run yet — and at the `EEXIST` site is derived from the actual run mode and the actual applied outcomes. The disclosure sentence appears only when mutations really occurred. One function, one grammar, no false claim.

## Non-Goals

Inherited from `planning/plan.md`, `## Non-Goals`, and unchanged. Additionally, at implementation scope:

- No lock file, rollback, or transaction wrapper around the racing `wx` failure. The approved plan accepts exclusive creation as the race closer; the residual window stays explicit in verification rather than hidden by error handling.
- No copy-then-delete generalization of `renameSync`. Both roots share a parent, so a move is correct here; generalizing would risk violating the never-delete constraint.
- No de-duplication of the category mapping in `validate-spec-path.ts`.
- No filesystem-touching fixtures (see Risks).
- No widening of `skills:typecheck` beyond this skill's two files.

## Deliverables

1. `.claude/hooks/infrastructure/skill-registry.ts` — add `export` to `PREFIX_TO_CATEGORY`. Additive only.
2. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — new exported pure functions, exported `renderLog`, and a reordered `import.meta.main` block.
3. `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — new pure fixtures, plus retargeting of the harness's own legacy example.
4. `package.json` — append this skill's script and fixture to `skills:typecheck`.
5. `.claude/skills/admin-factory-update/SKILL.md` — range-keyed `log_path` template, rehearsal variant, execution-date note.
6. `.claude/skills/admin-apply-framework-update/SKILL.md` — log template block, dry-run acceptance line, `### Execution Log Path Example` stem.
7. `.claude/docs/architecture.md` — corrected root-scoped placement statement.
8. `.claude/docs/reference-index.md` — updated `run-reconcile.ts` row, plus the missing `test/run-fixtures.ts` row.

## Risks

- **The racing-`EEXIST` window is real and accepted.** If another process creates the log after state writes begin, the run repairs state and then HALTs without its own log. Let the throw propagate; the diagnostic's derived mutation disclosure is the mitigation, not a retry.
- **Fixtures must stay at the pure-planner boundary.** `test:apply-framework-update-reconcile` is a bare `bun` invocation of the fixture file with no `spec-sandbox-preload.ts`, unlike every `hooks:selftest` entry. (`package.json`, `test:apply-framework-update-reconcile`) Any directory read or move inside a fixture would therefore write into the real repo `.spec`. Path-resolution assertions are safe — the existing structural proxy already does them — which is the concrete reason the pure-planner shape is the only workable one here, not merely the tidier one.
- **`expectedLogPath` must not use `resolveInRepo`.** `resolveHandoffPaths` resolves `outputs.log_path` through `resolveRepoPathField`, whose `.spec` branch routes to `specBaseDir()` and honors `TAMDOMA_TEST_SPEC_ROOT`; `resolveInRepo('.spec', ...)` does not. (`.claude/hooks/infrastructure/paths.ts`, `resolveRepoPathField`, `specBaseDir`, `rootSpecPath`) Building the expected side with `resolveInRepo` makes the two sides agree in the repo and diverge under any sandboxed spec root, turning every such run into a spurious `LOG_DESTINATION_MISMATCH`. Use `rootSpecPath(category, 'logs', skillName, basename)` — same base, same `path.join` separators, so the comparison is plain string equality that holds on Windows and under a test spec root.
- **`PREFIX_TO_CATEGORY` is `Record<string, string>` and the lookup key is the skill-name-derived prefix already present in this file.** Under `--strict` the indexed access types as `string`. That is an upstream invariant; do not add a runtime existence guard the type system already settles.
- **Renaming `## Repaired (N)` to `## Would Repair (N)` changes bytes a downstream reader could match on.** Neither consultant verified that nothing parses the reconciliation log. Confirm during execution rather than treating "no consumer parses it" as established.
- **Retired by verification, recorded so it is not re-raised:** Claude flagged that adding `run-reconcile.ts` to `skills:typecheck` would transitively type-check `skill-registry.ts` under `--module ESNext --moduleResolution bundler`, where it uses `require.main === module` (`.claude/hooks/infrastructure/skill-registry.ts`, CLI entry block). Codex's rebuttal asserted the command already passes. This synthesis ran the exact `skills:typecheck` flag set over `run-reconcile.ts`, `test/run-fixtures.ts`, and `skill-registry.ts` against the current tree: exit 0, no diagnostics. `--types bun` supplies `require`. The wiring is safe; the risk does not carry forward.

## Ordered Execution Structure

### Step 1 — Registry export

- [ ] Add `export` to `PREFIX_TO_CATEGORY` in `.claude/hooks/infrastructure/skill-registry.ts`. No other change to that module; the existing internal consumer keeps working unchanged.

### Step 2 — Verification wiring, before any behavior change

- [ ] Append `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` and `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` to the explicit file list in `package.json`, `skills:typecheck`.
- [ ] Run `bun run skills:typecheck` on the untouched tree first, so any later failure is unambiguously attributable to this patch.

### Step 3 — Pure functions in `run-reconcile.ts`

- [ ] `rangeKey(preSha, postSha)` — internal helper for the basename builder and the HALT diagnostic's range text.
- [ ] `reconcileLogBasename({ date, preSha, postSha, dryRun })` — the sole owner of the grammar; emits `<YYYY-MM-DD>-reconcile-<pre12>-<post12>.md` live and `...-rehearsal.md` under `dry_run`.
- [ ] `assertShaEndpoints(preSha, postSha)` — `^[0-9a-fA-F]{12,40}$` on both, lowercase, HALT `INVALID_INPUT` naming the offending field and its value.
- [ ] `extractLogDate(declaredBasename)` — returns the `YYYY-MM-DD` prefix or HALTs on shape.
- [ ] `expectedLogPath(...)` — composes the imported category mapping, the skill name, and the builder over `rootSpecPath`. No literal `administration` string in this file.
- [ ] `assertDeclaredLogPath(declared, expected)` — full-string equality; `HALT: LOG_DESTINATION_MISMATCH` naming both sides.
- [ ] `logIdentity(basename)` — strips the mandatory `^\d{4}-\d{2}-\d{2}-` prefix, returning the range-plus-mode remainder.
- [ ] `findRangeCollision(existingBasenames, candidateBasename)` — first existing basename with an equal identity, else `null`. This supersedes the planning-locked `(existingBasenames, rangeKey, dryRun)` signature: it serves that checklist item's own stated purpose ("so the two cannot drift") strictly better, because the scanner stops re-encoding the range encoding and the mode-suffix rule the builder already owns. Same-range same-mode collides on any date; `-rehearsal` sits inside the compared identity, so a rehearsal never blocks its live run.
- [ ] `logAlreadyExistsHalt(existingPath, preSha, postSha, appliedMutations)` — shared by the preflight scan and the `EEXIST` mapper; the mutation disclosure renders only when `appliedMutations` is non-empty.
- [ ] `planLegacyMigration(legacyBasenames, canonicalBasenames)` → `{ moves, blocked }` over two string lists; no filesystem inside the decision.
- [ ] `export` `renderLog`; thread one explicit run-mode value plus the parsed date.

### Step 4 — Rendering

- [ ] Emit `created:` (the parsed factory date, never `new Date()`), `mode: live|dry-run`, `status: complete|rehearsal`, and `## Repaired (N)` / `## Would Repair (N)`.
- [ ] Migration evidence sections: `## Migrated Legacy Logs (N)` live, `## Would Migrate Legacy Logs (N)` on rehearsal, and `## Unmigrated Legacy Logs (N)` **in both modes** — the approved plan specifies the live pair and the rehearsal's would-migrate section but leaves blocked-under-rehearsal implicit, and a rehearsal that hides a blocked entry misreports the plan it exists to preview.
- [ ] Preserve the existing rendered merge-range line.

### Step 5 — CLI block ordering

Preflight — zero mutation, HALT-safe throughout:

- [ ] Parse handoff; `resolveHandoffPaths`.
- [ ] `assertShaEndpoints` on `handoff.inputs.pre_merge_sha` / `post_merge_sha`.
- [ ] `extractLogDate` from the declared basename.
- [ ] `expectedLogPath` → `assertDeclaredLogPath`.
- [ ] Read canonical directory basenames; **absent directory reads as an empty list**.
- [ ] `findRangeCollision` → on hit, `logAlreadyExistsHalt(..., [])`.
- [ ] Read legacy directory basenames; absent directory reads as an empty list.
- [ ] `planLegacyMigration`.

Mutation stage:

- [ ] `mkdirSync(canonicalDir, { recursive: true })` — first mutation statement, both modes.
- [ ] Live only: apply `moves` with `renameSync`, preserving basenames; leave `blocked` sources in place; leave the emptied legacy directory in place. Do not classify permission, I/O, or malformed-source failures as benign conflicts — only an already-occupied destination belongs in `blocked`.
- [ ] Live only: existing workspace state writes, unchanged.
- [ ] `renderLog` with mode, parsed date, and the migration plan.
- [ ] `writeFileSync(logPath, rendered, { flag: 'wx' })`; map only `EEXIST` through `logAlreadyExistsHalt` with the derived `appliedMutations`; let every other error propagate.
- [ ] Echo `DONE\nLog: <path>`.

### Step 6 — Fixtures

- [ ] Retarget the harness's own `resolveHandoffPaths` structural proxy from `/.spec/admin/logs/reconcile.md` — the unauthorized root and a date-less stem — to the canonical range-keyed form, so the corpus stops modeling the shape this issue exists to eliminate. (`.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`)
- [ ] Same date, different ranges → distinct basenames, no collision.
- [ ] Identical range, different dates → collision. (The criterion Fork 1 of planning exists to protect.)
- [ ] Rehearsal and live over one range → no collision.
- [ ] Two rehearsals of one range → collision.
- [ ] A legacy-shaped `<date>-reconcile.md` basename never matches a range-keyed identity — the invariant that lets the collision scan run before migration.
- [ ] Non-canonical directory → `LOG_DESTINATION_MISMATCH`; date-only stem → HALT; malformed/short/uppercase input SHA → `INVALID_INPUT`. Each with its own code.
- [ ] `planLegacyMigration`: idempotence over an already-migrated tree → empty `moves`; occupied destination → present in `blocked`, absent from `moves`, not dropped; empty legacy list → no-op.
- [ ] Rehearsal render is identifiable as a rehearsal from its own bytes; `created:` equals the filename's date.
- [ ] `logAlreadyExistsHalt` with empty `appliedMutations` emits no state-write claim; with non-empty, it does.

### Step 7 — Docs and index

- [ ] `admin-factory-update/SKILL.md` `log_path` template → range-keyed form, rehearsal variant, execution-date note.
- [ ] `admin-apply-framework-update/SKILL.md` log template, dry-run acceptance line, and `### Execution Log Path Example` → `-reconcile` stem, range-keyed form.
- [ ] `architecture.md` root-scoped placement line → the general correction ("root-scoped category paths are valid alongside an active workspace, for every category"), matching `buildValidSpecPatterns`. Only that false restriction; no wider placement redesign.
- [ ] `reference-index.md` `run-reconcile.ts` row → destination validation, range-keyed collision refusal, legacy migration.
- [ ] `reference-index.md` → add the missing `admin-apply-framework-update/test/run-fixtures.ts` row, matching the sibling admin fixture rows.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Existing logs are never deleted, pruned, or rewritten.
- [ ] The dry-run log continues to be produced.
- [ ] `DONE\nLog: <path>` return contract intact.
- [ ] `dry_run` state-write guard and the body-only allowlist repair behavior untouched.
- [ ] `.claude/hooks/validation/validate-spec-path.ts` unmodified.
- [ ] `skill-registry.ts` behavior unchanged; only visibility changed.
- [ ] `run-reconcile.ts` contains no literal `administration` string.
- [ ] Confirm no downstream consumer parses the reconciliation log's section headings before the `## Repaired (N)` rename lands.
- [ ] `import.meta.main` stays uncovered by fixtures — the coverage boundary this file already accepts, stated rather than papered over.
- [ ] `bun run test:apply-framework-update-reconcile`
- [ ] `bun run skills:typecheck`
- [ ] `bun run hooks:typecheck`
- [ ] `bun run hooks:verify`
- [ ] `bun run framework:verify`

## Rollout Notes

- **The factory template and the writer's expectation must ship together.** A template mismatch is a HALT by design, so a partial rollout blocks reconciliation entirely.
- **Optional two-commit sequencing, with one caveat.** Claude proposed landing Workstreams 1 and 3 first (range-keyed naming, collision refusal, exclusive create, mode-honest rendering — one file, no new module edge) and Workstreams 2 and 4 second (registry export, destination validation, legacy migration — the parts adding a module edge and filesystem mutation), so the riskier half lands against an already-green tree. Codex neither proposed nor contested this; it is sequencing only and drops nothing. The caveat: Workstream 1's collision scan needs a directory to scan, and the canonical directory is computed by Workstream 2's `expectedLogPath`. If the split is taken, Commit A must scan `path.dirname(resolvedLogPath)` from the handoff and Commit B must switch it to the validated canonical path. If that interim shape is unwelcome, land as one commit — the two-commit form is a convenience, not a requirement.
- **The first live run on any consumer performs the legacy migration.** Expect the first post-update reconciliation log to carry a populated `## Migrated Legacy Logs (N)` section, and possibly `## Unmigrated Legacy Logs (N)` where a legacy and canonical basename collide. Neither is an error.

## Done Means

`run-reconcile.ts` builds its destination from the exported category mapping over `rootSpecPath`, verifies the factory's declared path by full-string equality, refuses a same-range same-mode re-run on any date, migrates legacy logs move-only without ever blocking the run, renders an artifact that names its own mode and creation date, and creates that artifact exclusively — with every one of those decisions expressed as a pure exported function covered by the existing fixture harness, and with the script finally inside `skills:typecheck`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; the `admin-apply-framework-update/scripts/` row and the sibling admin fixture rows (partial read: only the admin update rows this issue edits; other sections not relevant to this pass).
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` - `resolveHandoffPaths` and the `outputs.log_path` field shape; `handoff.inputs.pre_merge_sha`/`post_merge_sha` destructuring in `import.meta.main`; the rendered merge-range line; the `dry_run` guard scope; `mkdirSync` immediately preceding the unconditional `writeFileSync`.
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` - pure-export-only convention, `HALT:` prefix assertion style, and the `/.spec/admin/logs/reconcile.md` structural proxy this patch retargets.
- `.claude/hooks/infrastructure/skill-registry.ts` - unexported `PREFIX_TO_CATEGORY`; the `require.main === module` CLI entry block that the retired typecheck risk concerned.
- `.claude/hooks/infrastructure/paths.ts` - `resolveRepoPathField`, `specBaseDir`, `rootSpecPath`; the `TAMDOMA_TEST_SPEC_ROOT` sandboxing that forces `rootSpecPath` over `resolveInRepo`.
- `.claude/hooks/validation/validate-spec-path.ts` - `buildValidSpecPatterns` root-pattern unconditionality; `buildRootOutputPatterns` skill-execution-log `[a-z0-9-]+` task stem; the private `PREFIX_TO_CATEGORY` duplicate left untouched. Read-only; not modified by this issue.
- `package.json` - `skills:typecheck` explicit two-file list, `hooks:typecheck` project reference, and the bare-`bun` `test:apply-framework-update-reconcile` runner with no spec-sandbox preload.
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts` - configured grounding surfaces and lifecycle phase resolution.

## Doc/Code Tensions

- **Verified, no divergence — `skills:typecheck` coverage gap.** `skills:typecheck` is an explicit file list naming only `admin-pre-update-check/scripts/run-risk-scan.ts` and its fixtures, and `hooks:typecheck` runs `tsconfig.hooks.json`, which does not include skill scripts. Confirmed: the file this issue changes is type-checked by nothing today. The planning brief's four verification commands verify runtime behavior only.
- **Verified, no divergence — the transitive registry typecheck is clean.** Running the exact `skills:typecheck` flag set over `run-reconcile.ts`, `test/run-fixtures.ts`, and `skill-registry.ts` against the current tree exits 0 with no diagnostics, despite `skill-registry.ts` using `require.main === module` under `--module ESNext --moduleResolution bundler`. The disputed risk is retired by measurement.
- **Confirmed index gap.** `.claude/docs/reference-index.md` carries a row for `admin-apply-framework-update/scripts/` but none for `admin-apply-framework-update/test/run-fixtures.ts`, while the sibling `admin-fetchmerge/test/run-fixtures.ts` has one describing its `framework:verify` wiring. Adding the missing row is a deliverable of this patch.
- **Confirmed corpus drift.** The fixture harness's own `resolveHandoffPaths` structural proxy uses `/.spec/admin/logs/reconcile.md` — the legacy unauthorized root plus a date-less stem — i.e. the test corpus currently models the exact shape this issue removes. Retargeted in Step 6.
- **Enforcement-path clarification, carried forward from the grounding pass.** The `[a-z0-9-]+` task-stem constraint that settles SHA normalization comes from the validator's declared grammar, but this script writes via `writeFileSync` inside a Bun process, so the PreToolUse guard never observes it. Lowercase normalization is a consistency requirement against the declared grammar, not a hook dependency. Stated here so implementation does not mistake it for enforcement.
- Planning-phase tensions (`architecture.md` root-scoped placement claim, `created:` renderer/template drift, dry-run self-description, the `-reconcile` vs `-update` stem conflict, the duplicate `admin: 'administration'` declaration) are recorded in `planning/plan.md`, `## Doc/Code Tensions` and are repaired by the deliverables above rather than restated here.

## Addendum Log

- 2026-07-24: Scaffold created during seed import.
- 2026-07-24: Implementation synthesis — merged both consultant positions and both rebuttals into one execution brief. Rebuild-and-compare replaces the parsed-identity validator (Codex conceded); SHA validation moves to the handoff inputs with lowercase normalization grounded in the root log grammar; `mkdirSync` is assigned explicitly to the top of the mutation stage after mutation-free preflight (Codex on placement, Claude on the unassigned-step gap); the `EEXIST` mutation disclosure becomes a derived parameter of the single shared diagnostic builder rather than a hardcoded claim (Codex). `findRangeCollision` adopts the date-stripped-identity signature in place of the planning-locked `rangeKey`/`dryRun` one. The disputed `skills:typecheck` transitive-registry risk was resolved by running the flag set: exit 0, risk retired.
