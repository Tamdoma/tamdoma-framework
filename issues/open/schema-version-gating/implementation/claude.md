# Position

The synthesized planning decision is executable as written; nothing in the live tree contradicts it. My implementation position pins the concrete file set, the module boundaries, the exact git invocations, the registration mechanics, and the execution order — and resolves three mechanics the planning brief deliberately left to implementation: how the producer gate is registered in `package.json`, how untracked schemas enter the producer's candidate set, and how rename evidence interacts with the `.claude/schemas/` path filter.

Key grounding facts the execution plan rests on:

- The pattern donor is exact and small: `run-delta-scan.ts` is a pure exported core (`classifyDelta`, `classifyPath`) plus an `import.meta.main` CLI that shells `git` via `execFileSync` with an argument array and prints one JSON object to stdout (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`). The new analyzer should copy this shape file-for-file.
- The fixture-runner convention is a plain Bun script importing the pure core, a local `assert` counter, and a one-line pass summary — no test framework (`.claude/skills/admin-factory-update/test/run-fixtures.ts`).
- Registration is mechanical: `test:factory-update-delta-scan` maps to the skill's `test/run-fixtures.ts` and is invoked from the `framework:verify` chain (`package.json#scripts`). A chained fixtures-plus-live-run inside one script entry already has precedent in `docs:check-merge-recipe-coverage`, which runs `--self-test` and then real-input passes in a single `&&` chain (`package.json#scripts`).
- New TypeScript under `.claude/skills/**` is automatically covered by the strict skills typecheck surface — `tsconfig.skills.json` includes `.claude/skills/**/*.ts` by glob, so no config edit is needed (`tsconfig.skills.json#include`).
- `js-yaml` with types is already a dependency; no dependency work (`package.json#dependencies`, `#devDependencies`).
- The two SKILL.md edit targets are confirmed: `admin-schema-sync/SKILL.md` is 27 lines with a bare `Usage`, the tier table, and the `.spec/` protection sentence; `admin-factory-update/SKILL.md` Step 5 invokes schema sync with no arguments while Steps 1 and 3 capture `pre_merge_sha`/`post_merge_sha` (`.claude/skills/admin-schema-sync/SKILL.md#Usage`; `.claude/skills/admin-factory-update/SKILL.md#5. Conditional schema sync`).

# Recommended Direction

Three new scripts, one test runner, two SKILL.md edits, two doc rows, one package.json edit — in this dependency order.

## Step 1 — pure analysis core

`.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts`

- Exported discriminated union `SchemaChange`:
  - `{ kind: "modified", path, preVersion, postVersion, bytesChanged }`
  - `{ kind: "renamed", prePath, postPath, preVersion, postVersion, bytesChanged }`
  - `{ kind: "added", path, version }`
  - `{ kind: "deleted", path, version }`
- Exported `SchemaVersionError` (typed error carrying `path`, `ref`, `cause`) thrown when a blob's top-level `version:` is missing, non-string, or not a valid `MAJOR.MINOR.PATCH` semantic version. Version extraction parses the whole document once with `js-yaml` and validates at that boundary — never a line regex (`package.json#dependencies`; the object-boundary parse precedent is `.claude/hooks/infrastructure/frontmatter-utils.ts#parseYamlObject`).
- Exported pure `analyzeSchemaChanges(inputs)` taking pre-fetched `{ status, prePath?, postPath?, preContent?, postContent? }` records (no git inside the pure core, mirroring `classifyDelta`'s injected-paths design; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#classifyDelta`) and returning `{ evidence, unbumped_paths, confirmation_required }` with `evidence` and `unbumped_paths` sorted for stable JSON.
- The mismatch rule, verbatim from planning: a `modified` or `renamed` record is unbumped iff `bytesChanged && preVersion === postVersion` on YAML-validated versions. `added`/`deleted` are evidence, never unbumped. Whole-byte comparison; no stripping, no hashing, no line-ending normalization.
- Path normalization: backslashes to forward slashes, as the donor does (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#classifyPath` normalize).

## Step 2 — fixture runner

`.claude/skills/admin-schema-sync/test/run-fixtures.ts`, same style as the donor runner (import pure core, local assert counter, summary line; `.claude/skills/admin-factory-update/test/run-fixtures.ts`). Fixture matrix is the planning Workstream 3 list verbatim: no change; unbumped modify; patch/minor/major bumps; version-only edit; mixed multi-schema set (sorted, one aggregate flag); added; deleted; pure rename; rename-plus-edit unbumped; missing/non-string/malformed version → `SchemaVersionError` with path and cause asserted; backslash paths. The end-to-end operator-consequence assertion is `confirmation_required === true` with the unbumped path present in `unbumped_paths` — the SKILL.md prose branches on exactly that field, so the fixture pins the contract the skill consumes.

## Step 3 — consumer CLI

`.claude/skills/admin-schema-sync/scripts/run-version-check.ts`

- `import.meta.main` block requires exactly two args; anything else halts with the exact required usage string (`usage: run-version-check.ts <pre_merge_sha> <post_merge_sha>`) — this is the deterministic half of the "bare call halts" contract; the SKILL.md prose half points at it.
- Resolve both refs with `git rev-parse --verify <ref>^{commit}`; on failure, propagate the git stderr with both requested refs in the message.
- Change list: `git diff <pre> <post> --name-status --find-renames -- .claude/schemas/` parsed into `M`/`A`/`D`/`Rnnn` records. Note: the path filter applies to both sides of a rename, so a schema renamed *out of* or *into* `.claude/schemas/` surfaces as `D` or `A` rather than `R` — correct behavior, asserted by fixture, documented in the SKILL.md.
- Blob reads via `git show <sha>:<path>` per side. All git calls through `execFileSync` argument arrays, donor-style (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#captureChangeSet`).
- Output: one JSON object `{ merge_range, evidence, unbumped_paths, confirmation_required }` to stdout. A `SchemaVersionError` exits nonzero printing the structured diagnostic (path, ref, cause) — the composed flow surfaces it; it is not a stack trace.

## Step 4 — producer gate

`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`

- Baseline: `git merge-base main HEAD`; if `main` or the merge base is unresolvable, exit nonzero with a contextual error naming the missing ref — never a silent baseline switch (planning Decision item 2; merge-base-vs-`main` precedent `issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan`).
- Candidate set = one snapshot boundary: `git diff <merge-base> --name-status --find-renames -- .claude/schemas/` against the *working tree* (two-arg diff form, so staged and unstaged edits are both included), plus `git ls-files --others --exclude-standard -- .claude/schemas/` for untracked schemas, which enter as `added` records. Pre-side blobs from `git show <merge-base>:<path>`; post-side content read from the working-tree file.
- Feed the same pure core. Exit nonzero when `unbumped_paths` is non-empty, printing each offending schema and the repair ("bump `version:` in <path>"). A `SchemaVersionError` in the candidate set also fails — a malformed version must not ship — with the same structured diagnostic.
- On clean `main`, merge-base equals HEAD, the candidate set is empty, and the gate passes in milliseconds; the documented direct-on-main blind window costs nothing at verify time (planning Residual Risks item 1).

## Step 5 — registration

One `package.json` entry following the `docs:check-merge-recipe-coverage` chained precedent (`package.json#scripts`):

```
"test:schema-version-gate": "bun .claude/skills/admin-schema-sync/test/run-fixtures.ts && bun .claude/skills/admin-schema-sync/scripts/run-producer-gate.ts"
```

appended to the `framework:verify` chain adjacent to `test:factory-update-delta-scan`. One entry keeps registration mechanical while the two commands keep their distinct exit semantics; if synthesis prefers two entries, the split is trivial and changes nothing else.

## Step 6 — skill contract rewrites

- `admin-schema-sync/SKILL.md`: Usage becomes `/admin-schema-sync <pre_ref> <post_ref>` with an explicit "invoked without both refs, halt and print the required usage" sentence; new deterministic Step 1 running `run-version-check.ts`; `confirmation_required` routes the complete sorted unbumped set to one aggregate minor show-diff-and-confirm gate; `bumped` schemas continue through the unchanged Version Logic tiers; `SchemaVersionError` documented as a structured halt (merge intact, reconciliation pending — Step 5 runs post-merge-commit per `.claude/skills/admin-factory-update/SKILL.md#3. Fetch and merge (connector-owned transaction)`); the `.spec/` Protection section preserved verbatim; frontmatter `description` updated to mention evidence-based gating; `argument-hint` added for the two refs.
- `admin-factory-update/SKILL.md` Step 5: the invocation gains `"$pre_merge_sha" "$post_merge_sha"` — the two variables Steps 1 and 3 already capture. No other change to that file; its Acceptance Criteria remain satisfied as written (`.claude/skills/admin-factory-update/SKILL.md#Acceptance Criteria`).

## Step 7 — docs

- `.claude/docs/commands.md` Update Commands: `/admin-schema-sync` row gains the mandatory two-ref contract; the Step 5 composed-flow sentence gains the ref pass-through (`.claude/docs/commands.md#Update Commands`).
- `.claude/docs/reference-index.md`: the `admin-schema-sync` row's purpose/related surfaces gain the scripts and test runner (`.claude/docs/reference-index.md`, row `.claude/skills/admin-schema-sync/`).

## Step 8 — verification

`tsc --noEmit -p tsconfig.skills.json` (new files are inside the existing include glob; `tsconfig.skills.json#include`), then `bun run test:schema-version-gate` in isolation, then the full `bun run framework:verify` — which now exercises the producer gate live on the implementation branch, so the issue's own worktree is the first real consumer of the check.

# Risks

1. **The producer gate runs inside `framework:verify` on every invocation, in every checkout state.** On a detached HEAD or a checkout without a local `main` it hard-errors by design; that is correct for issue worktrees (which always branch from `main`; `issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan` assumes the same) but means `framework:verify` acquires a new environmental precondition. The error message must name the precondition so an operator in an unusual checkout knows why verify failed. Mitigation is message quality, not a fallback.
2. **This issue's own branch trips the gate if fixtures touch `.claude/schemas/`.** Fixture content must live inline in the test runner (donor style — injected records, no fixture files under the schemas root), otherwise `framework:verify` on the implementation branch fails on the issue's own test data. The donor runner already models inline fixtures (`.claude/skills/admin-factory-update/test/run-fixtures.ts`).
3. **Rename detection across the path-filter boundary degrades to add/delete.** A schema moved out of `.claude/schemas/` loses its rename identity. Acceptable — an added schema needs a valid version and a deleted one gates nothing — but the SKILL.md should say so, or the first operator to hit it will read it as a detector bug.
4. **Whole-byte comparison flags line-ending churn.** Accepted in planning (Residual Risks item 3); the cheapest legal response is a patch bump. `.gitattributes` questions stay out of scope.
5. **One chained package script couples fixture failure and live-gate failure into one exit.** The two commands' outputs are distinct enough to disambiguate, and the `docs:check-merge-recipe-coverage` precedent accepts the same coupling; if reviewers want separate lines in `framework:verify`, splitting is a two-line diff.

# Simpler Alternative

Fold the producer gate into the consumer CLI as a flag (`--producer`) and register one script. Rejected: the two entrypoints have opposite success semantics (evidence-with-zero-exit versus fail-on-mismatch), and a flag-driven multi-mode CLI contradicts both the planning decision and the codebase's single-purpose script convention (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` is single-mode). The honest simpler cut is dropping `run-producer-gate.ts`'s untracked-file handling — but an untracked new schema with a malformed version would then ship unchecked, so the ~10 lines of `git ls-files --others` are worth keeping.

# Checklist

- [ ] `scripts/analyze-schema-versions.ts`: discriminated `SchemaChange`, `SchemaVersionError`, YAML-boundary version validation, pure `analyzeSchemaChanges` with sorted output.
- [ ] `test/run-fixtures.ts`: full planning Workstream 3 matrix inline, donor assert style, `confirmation_required` end-to-end assertion.
- [ ] `scripts/run-version-check.ts`: two mandatory refs, `rev-parse --verify`, `--name-status --find-renames -- .claude/schemas/`, `git show` blobs, stable JSON, structured nonzero halt on `SchemaVersionError`.
- [ ] `scripts/run-producer-gate.ts`: merge-base baseline with contextual hard error, working-tree diff plus untracked schemas, nonzero on unbumped or malformed, repair-naming failure output.
- [ ] `package.json`: add `test:schema-version-gate` (fixtures && producer gate), append to `framework:verify` beside `test:factory-update-delta-scan`.
- [ ] Rewrite `admin-schema-sync/SKILL.md`: two-ref Usage + halt sentence, deterministic Step 1, aggregate confirm gate, unchanged tiers, structured-halt semantics, Protection preserved, frontmatter description/argument-hint.
- [ ] Edit `admin-factory-update/SKILL.md` Step 5: pass `"$pre_merge_sha" "$post_merge_sha"`.
- [ ] Update `.claude/docs/commands.md` (ref contract, Step 5 wording) and `.claude/docs/reference-index.md` (`admin-schema-sync` row surfaces).
- [ ] Verify: `tsc --noEmit -p tsconfig.skills.json`; `bun run test:schema-version-gate`; full `bun run framework:verify` on the implementation branch.
- [ ] Regressions: `test:factory-update-delta-scan` unchanged and passing; no fixture files under `.claude/schemas/`; `.spec/` protection wording byte-identical; no-structural-delta path still skips schema sync entirely.

## Rebuttal Addendum

Rebuttal to Codex's independent implementation position, round 1 (2026-07-15).

**Where we independently converged — no synthesis fork.** One pure core, two thin CLIs, one fixture runner under `admin-schema-sync`; the identical mismatch predicate `bytes_changed && old_version === new_version` on YAML-boundary-validated versions; validating the extant side of `added`/`deleted` records while keeping them out of `unbumped_paths`; a local exact three-component version check rather than importing `pack-manifest-shared.ts`'s `SEMVER_PATTERN` (Codex's ownership-inversion argument is correct); no import of `admin-fetchmerge`'s embedded `GitCommandError`; argument-array git execution; stable sorted JSON with `confirmation_required`; essentially identical SKILL.md, Step 5, and doc edits; and the same rejection of a mode-flag multi-purpose CLI.

**Point 1 — producer snapshot adapter: concede the observation, contest the remedy.** Codex is right that my `git diff <merge-base> --find-renames -- .claude/schemas/` plus `git ls-files --others` composition loses rename identity while the rename destination is still untracked: the pair degrades to `deleted` + `added`, so an equal-version body edit in that state rides through as an `added` record instead of an unbumped `renamed` one. But the state that produces the false pass is unshippable. An untracked file cannot be committed, merged, or arrive upstream; the moment the rename is committed — a precondition of ever shipping it — both sides are tracked, the same two-arg diff reports `R`, and the gate fires. The planning coverage guarantee is that `framework:verify` runs on issue branches before merge, i.e. against committed state (planning Residual Risks item 1), and anything that reaches `main` unbumped is caught downstream by the consumer gate. Even inside the transient window, the untracked destination enters as `added` and receives full version validation, so a malformed version still cannot pass. Against that residual, the isolated `GIT_INDEX_FILE` adapter buys correctness on a state git itself refuses to ship, at the cost Codex names as its own top risk: one missed environment assignment on one git call stages the operator's real files. My composition is read-only — it has no failure mode that can mutate operator state — and it matches the donor's plain-diff-wrapper shape (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#captureChangeSet`). No `GIT_INDEX_FILE`, `read-tree`, or temporary-index usage exists anywhere under `.claude/skills/**` today (bounded grep of the skills tree in this pass), so the temp-index technique would be a first-in-codebase git primitive introduced to close a gap that cannot reach `main`. Recommendation for synthesis: keep the read-only two-source composition; document the untracked-rename degradation in the SKILL.md next to the path-filter rename degradation my position already documents; add a fixture asserting the degraded state still version-validates. If synthesis judges intermediate-state fidelity worth the index plumbing, Codex's design is implementable as specified — this fork is a cost/benefit call, not a correctness dispute, and the deciding fact is that the missed classification lives only in a state that cannot ship.

**Point 2 — temporary-repository fixtures: concede precedent, adopt a bounded version.** My independent position implied inline pure fixtures were the only host convention. That was too narrow: `admin-fetchmerge/test/run-fixtures.ts` builds throwaway git repositories with `mkdtempSync` plus `git init -b main` and is registered in `framework:verify` as `test:fetchmerge-root-artifacts` (`package.json#scripts`). Codex's temp-repo proof of the producer adapter is host-conventional, and I adopt a bounded version regardless of which adapter wins: committed, staged, unstaged, and untracked schema cases plus the invalid-`main` contextual error. My unchanged constraint: no fixture data ever lives under the real `.claude/schemas/` root, or the implementation branch trips its own gate.

**Point 3 — parsing and error hardening: adopt.** Codex's NUL-delimited `--name-status -z` parsing with a hard fail on unrecognized status codes is stricter than my newline parsing — rename records change the field count, and misalignment there corrupts every subsequent record — and costs nothing; adopted. Its four-way taxonomy (`SchemaVersionError` / `GitCommandError` / `GitChangeParseError` / `UsageError`) with catch-known-format-and-exit, rethrow-unknown is a better CLI boundary than my single-error catch; adopted.

**Point 4 — registration: two entries over my chained one.** Codex's separate fixture and live-scan `test:` entries give `framework:verify` per-stage failure attribution; both shapes are precedented in `package.json#scripts` (`docs:check-merge-recipe-coverage` chains, the `test:*` block enumerates). I flagged my own chained entry as trivially splittable; I now prefer the split.

**Point 5 — file naming: cosmetic, converge at synthesis.** Our four files are the same modules under different names. One donor-fit nit: CLI entrypoints in the update chain carry the `run-` prefix (`run-delta-scan.ts`, `run-reconcile.ts`, `run-root-artifact-merge.ts`), which Codex's `verify-schema-version-bumps.ts` breaks, though `verify-*` naming exists on test-side scripts. Synthesis picks one set; nothing structural rides on it.

Net: the only real fork left for synthesis is Point 1, the producer snapshot adapter. Points 2–4 I concede or adopt outright; Point 5 is cosmetic.

## Addendum Log

- Scaffolded at issue import.
- 2026-07-15: Independent implementation position written against the approved planning synthesis and live donor surfaces (delta-scan core, fixture runner, package.json chains, tsconfig.skills.json glob).
- 2026-07-15: Rebuttal round 1 against Codex's independent implementation position; conceded temp-repo fixture precedent and adopted `-z` parsing, the four-way error taxonomy, and split registration; contested the isolated-index producer adapter, leaving it as the sole synthesis fork.
