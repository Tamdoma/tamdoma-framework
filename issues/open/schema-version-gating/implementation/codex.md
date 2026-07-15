# Position

The planning synthesis is executable without another architecture fork. Implement one pure analyzer, two thin Git-backed entrypoints, and one fixture runner under the existing `admin-schema-sync` owner. The consumer entrypoint proves the exact pre/post merge range; the producer entrypoint proves one candidate snapshot from the merge base of `main` through the current worktree. Both must feed the same discriminated evidence model so the two gates cannot drift.

The current skill is a 27-line prose-only command with a bare invocation, three version tiers, and the `.spec/` non-deletion protection; there is no existing deterministic schema-sync core to reshape (`.claude/skills/admin-schema-sync/SKILL.md`). The closest implementation pattern is the sibling factory-update delta scan: exported pure functions in `scripts/`, an `import.meta.main` CLI boundary, argument-array Git execution, and an inline fixture runner registered in `package.json` (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`; `.claude/skills/admin-factory-update/test/run-fixtures.ts`; `package.json`).

The highest-risk implementation surface is not YAML parsing. It is representing the producer's "current worktree" as one real Git snapshot. A plain `git diff <base>` sees tracked staged and unstaged changes but omits untracked files; bolting `git ls-files --others` onto it would also miss rename-with-edit semantics across a tracked deletion and an untracked destination. Use an isolated temporary Git index: load the merge-base tree, overlay `.claude/schemas/` from the worktree with `git add -A`, then diff that temporary index against the base with rename detection. This preserves one snapshot boundary, includes untracked schemas, and never mutates the operator's real index.

Implementation should remain strict and local. `js-yaml` and its types are already installed, skill TypeScript is compiled under `strict: true`, and every live schema currently exposes a quoted top-level three-component `version:` (`package.json`; `tsconfig.skills.json`; `.claude/schemas/`). Parse YAML once at the external-data boundary, validate the root object and version string there, and expose only non-nullable typed evidence to the rest of the core.

# Recommended Direction

## 1. File shape

Add only these implementation files:

- `.claude/skills/admin-schema-sync/scripts/schema-version-gate.ts` — pure types, YAML/version boundary parsing, NUL-delimited name-status parsing, evidence classification, sorting, and result construction.
- `.claude/skills/admin-schema-sync/scripts/run-schema-version-gate.ts` — consumer CLI for exactly `<pre_merge_sha> <post_merge_sha>`.
- `.claude/skills/admin-schema-sync/scripts/verify-schema-version-bumps.ts` — producer CLI for the merge-base-to-current-worktree candidate snapshot.
- `.claude/skills/admin-schema-sync/test/run-fixtures.ts` — pure-core fixtures plus a bounded temporary-repository proof of the producer adapter.

Do not move logic into hooks and do not import the sibling protected-root merge runner merely to reuse its owner-specific error class. That runner's `GitCommandError` is embedded in the `admin-fetchmerge` root-artifact owner, while its command helper is private (`.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts#GitCommandError`). A small schema-gate Git adapter is the narrower ownership boundary.

## 2. Pure data model

Use one closed input union and one closed evidence union:

- `modified`: `path`, old blob/ref, new blob/ref.
- `renamed`: `old_path`, `new_path`, old blob/ref, new blob/ref.
- `added`: `path`, new blob/ref.
- `deleted`: `path`, old blob/ref.

The output evidence mirrors those four variants. `modified` and `renamed` carry `old_version`, `new_version`, `bytes_changed`, and `unbumped`; `added` carries `new_version`; `deleted` carries `old_version`. Parse every extant side, including added and deleted schemas, so a missing or malformed version cannot enter the system as apparently valid evidence.

For `modified` and `renamed`, define exactly:

```text
unbumped = bytes_changed && old_version === new_version
```

Do not infer whether a change deserved patch, minor, or major. Do not require monotonicity in this detector. Those are tier-policy questions deliberately left to the existing operator-facing skill contract.

The result should be one stable JSON object containing resolved refs, evidence sorted by current display path (then old path for renames), sorted `unbumped_paths`, and `confirmation_required`. A renamed mismatch contributes its `new_path` to `unbumped_paths`; its full two-path identity remains in evidence.

## 3. Boundary parsing and error types

Load each UTF-8 blob through `js-yaml`, require a non-array object root, require an own top-level `version` string, and validate the repository's exact `N.N.N` form. Keep the parser's untyped value inside this function; downstream functions receive a branded or otherwise dedicated `SchemaVersion` string, not `unknown` or a nullable field. The hooks layer demonstrates the same parse-then-object-check boundary shape (`.claude/hooks/infrastructure/frontmatter-utils.ts#parseYamlObject`).

Use specific errors:

- `SchemaVersionError`: `path`, `ref`, and parse/shape/format cause.
- `GitCommandError`: argument array, exit status, stdout, stderr, and launch error.
- `GitChangeParseError`: unsupported or malformed `--name-status -z` record.
- `UsageError`: received argument count and exact required usage.

The CLI formatter should catch only these known gate errors, emit one structured diagnostic to stderr, and exit nonzero. Unknown exceptions must be rethrown. This avoids both raw expected stack traces and success-shaped failure output.

## 4. Consumer range adapter

The consumer CLI should:

1. Require exactly two positional refs.
2. Resolve each with `git rev-parse --verify <ref>^{commit}` and retain the full SHAs in output.
3. Capture changes with `git diff --name-status -z --find-renames <pre> <post> -- .claude/schemas/`.
4. Parse only `M`, `R<score>`, `A`, and `D`; reject any other change code contextually rather than guessing a variant.
5. Read old/new blobs from the resolved commits with argument-array Git calls.
6. Pass the complete change set to the pure analyzer and print stable JSON.

This extends the existing exact-range pattern rather than changing it: `admin-factory-update` already captures pre-merge SHA before `admin-fetchmerge`, captures post-merge SHA only after it returns, and runs the deterministic delta scan over that pair (`.claude/skills/admin-factory-update/SKILL.md#1-capture-the-pre-merge-ref-blocking`; `.claude/skills/admin-factory-update/SKILL.md#3-fetch-and-merge-connector-owned-transaction`; `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts#captureChangeSet`).

## 5. Producer candidate-snapshot adapter

The producer CLI should:

1. Resolve `main` and `HEAD` as commits and compute `git merge-base main HEAD`; any failure is a contextual hard error.
2. Create a temporary directory and an index path inside it.
3. For child Git processes only, set `GIT_INDEX_FILE` to that temporary index.
4. Run `git read-tree <merge-base>`.
5. Run `git add -A -- .claude/schemas/` against the worktree. Because the index is isolated, this captures tracked, staged, unstaged, deleted, renamed, and non-ignored untracked schema state without changing the real index.
6. Run `git diff --cached --name-status -z --find-renames <merge-base> -- .claude/schemas/`.
7. Read old blobs from `<merge-base>:<path>` and candidate blobs from `:<path>` under the same temporary index.
8. Analyze through the shared core; if `unbumped_paths` is non-empty, print every offending path plus `Bump the top-level version: field.` and exit nonzero.
9. Remove only the created temporary directory in `finally`.

This implements the planning decision more faithfully than separate committed/staged/unstaged/untracked passes. The repository already uses `git merge-base main <worktree-branch>` as its branch comparison precedent, but that precedent stops at a committed head and therefore needs this isolated-index extension for the explicitly required worktree snapshot (`issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan`).

## 6. Skill and composed-flow contract

Rewrite `admin-schema-sync/SKILL.md` as a deterministic-first skill while preserving `disable-model-invocation`, `user-invocable`, the patch/minor/major meanings, and the `.spec/` protection (`.claude/skills/admin-schema-sync/SKILL.md`). Add `argument-hint: "<pre_merge_sha> <post_merge_sha>"` and document `/admin-schema-sync <pre_merge_sha> <post_merge_sha>` as the only supported invocation.

The skill flow should be:

1. Halt on missing refs with the exact usage.
2. Run the consumer CLI before any tier decision.
3. Halt on structured analyzer errors, explicitly stating that the merge is intact, schema sync is unresolved, and reconciliation has not run.
4. If `confirmation_required`, show one aggregate diff for all offending evidence and ask once using the existing minor confirmation behavior.
5. Otherwise apply the unchanged patch/minor/major handling using the parsed old/new versions in evidence.
6. Preserve the rule that agent workspace folders under `.spec/` are never auto-deleted.

Change only Step 5 of `admin-factory-update/SKILL.md` to pass `"$pre_merge_sha" "$post_merge_sha"`. Do not alter its `schema_changed` front-gate, merge transaction, reconciliation order, or acceptance criteria. Step 5 already runs schema sync before reconciliation, and Step 7 already treats downstream hard blocks as an update that is not done (`.claude/skills/admin-factory-update/SKILL.md#5-conditional-schema-sync`; `.claude/skills/admin-factory-update/SKILL.md#7-consolidated-report`).

## 7. Verification registration and docs

Register two adjacent scripts in `package.json`:

- `test:schema-version-gate` for the fixture runner.
- `test:schema-version-bumps` for the live producer scan.

Append both to `framework:verify` near `test:factory-update-delta-scan`, with fixtures first and the live scan second. This matches the documented framework pattern of fixture coverage plus a blocking current-repository scan (`.claude/docs/validation.md#Static-Contract-Gates`; `package.json#scripts`).

Update `.claude/docs/commands.md` so both the command table and Update Commands section show the mandatory ref contract and the Step 5 handoff. Update the `admin-schema-sync` row in `.claude/docs/reference-index.md` to list the core, both entrypoints, and fixture runner; the current row indexes only the skill directory (`.claude/docs/commands.md#Update-Commands`; `.claude/docs/reference-index.md#Skills`).

# Risks

1. **Temporary-index leakage or real-index mutation.** A missing `GIT_INDEX_FILE` on even one producer Git call could stage user files. Centralize the producer environment in one adapter, prove the real index is byte-for-byte unchanged in a temporary-repository fixture, and clean the temporary directory in `finally`.
2. **Untracked rename bypass.** A tracked-only diff plus a separate untracked list can classify rename-with-edit as delete+add and skip the unbumped rule. The isolated-index diff is load-bearing; test a tracked file renamed to an initially untracked destination with unchanged version and changed body.
3. **Expected errors rendered as stacks.** Bun will print a stack if a typed gate error escapes. Test the CLI error formatter directly for malformed YAML, missing/non-string/malformed version, bad refs, and failed merge-base resolution; unknown errors still rethrow.
4. **Overcoupling to a browser-specific semver symbol.** The only exported `SEMVER_PATTERN` found in the bounded scan lives in browser-pack infrastructure and imports browser interception/secret registries (`.claude/hooks/infrastructure/pack-manifest-shared.ts#SEMVER_PATTERN`). Importing that module into schema sync would invert ownership. Keep the exact three-component schema-version check local rather than refactoring unrelated browser code in this issue.
5. **Rename parser ambiguity.** `--name-status -z` has a different field count for rename records. Test `R100` and an edited rename score, and hard-fail unsupported status codes instead of misaligning subsequent records.
6. **Gate fatigue through accidental widening.** Added and deleted schemas should remain evidence and version-validity checks, not `unbumped` prompts. Only byte-changed `modified`/`renamed` records with equal versions set `confirmation_required`.
7. **Producer coverage overclaim.** The live check proves only merge-base-to-candidate state. Keep the accepted direct-on-`main` committed-history blind window explicit in diagnostics/docs; do not describe this as a historical audit.
8. **Composed-flow regression.** A schema halt occurs after the merge commit. The halt text and factory-update consolidated report must distinguish "merge completed" from "schema sync/reconciliation unresolved" so operators do not retry the merge.

# Simpler Alternative

The smallest acceptable implementation still has three code files: pure core, consumer CLI, producer CLI. Combining both CLIs behind a mode flag would reduce a filename but create multi-mode behavior and blur two different trust boundaries. Using only `git diff <base>` plus `git ls-files --others` looks simpler but leaves the rename-with-edit bypass. A checked-in ledger, semantic tier inference, a new semver dependency, or a hooks-layer refactor would all add state or ownership changes that the synthesized plan explicitly rejected or does not require.

# Checklist

- [ ] Create `.claude/skills/admin-schema-sync/scripts/schema-version-gate.ts` with closed input/evidence unions, YAML boundary parsing, exact version validation, NUL name-status parsing, deterministic sorting, and the single mismatch predicate.
- [ ] Ensure added/deleted schemas validate their extant version but never populate `unbumped_paths`.
- [ ] Create consumer CLI `run-schema-version-gate.ts` with exact two-argument usage, commit ref resolution, two-tree rename-aware diff, blob reads, stable JSON, and typed error formatting.
- [ ] Create producer CLI `verify-schema-version-bumps.ts` with merge-base resolution and an isolated temporary index that captures the complete current schema snapshot without touching the real index.
- [ ] Make every Git call argument-array based and include argv, status, stdout, stderr, refs, and path context in failures.
- [ ] Add pure fixtures for no change; equal-version body edit; patch/minor/major version movement; version-only edit; mixed deterministic ordering; add/delete; pure rename; edited rename; and malformed version shapes.
- [ ] Add temporary-repository fixtures for committed branch changes, staged changes, unstaged changes, untracked schema additions, tracked-delete/untracked-rename-with-edit, invalid `main`, and unchanged real index.
- [ ] Rewrite `admin-schema-sync/SKILL.md` with mandatory refs, analyzer-first execution, aggregate confirmation, structured halt-state wording, unchanged tier semantics, and preserved `.spec/` protection.
- [ ] Pass the two captured refs from `admin-factory-update` Step 5 and leave its other steps and acceptance criteria unchanged.
- [ ] Register `test:schema-version-gate` and `test:schema-version-bumps`; append both to `framework:verify` beside the existing factory-update fixtures (`package.json`).
- [ ] Update `.claude/docs/commands.md` and the `admin-schema-sync` row in `.claude/docs/reference-index.md`.
- [ ] Run the two new named tests, `test:factory-update-delta-scan`, skill TypeScript typecheck through `bunx tsc --noEmit -p tsconfig.skills.json`, and full `bun run framework:verify`.
- [ ] Manually prove the consumer CLI exits nonzero with actionable JSON for bad refs and malformed versions, and that equal-version body edits emit `confirmation_required: true`.
- [ ] Inspect `git --no-pager diff` to confirm no schema file, tier meaning, `.spec/` protection, or unrelated factory-update behavior changed.

## Rebuttal Addendum

Claude's position converges on the load-bearing architecture: one pure analyzer, separate consumer and producer entrypoints, mandatory consumer refs, YAML-boundary version validation, aggregate confirmation, Step 5 ref plumbing, inline pure fixtures, and no tier-semantics change. Those points should survive synthesis. The live donor supports its narrow role as the placement/export/fixture convention, but not a file-for-file implementation template: `run-delta-scan.ts` parses newline-delimited names and lets ordinary `Error` escape, while this issue requires NUL-delimited rename records and structured expected failures (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`; `.claude/skills/admin-factory-update/test/run-fixtures.ts`).

The producer capture is the material disagreement. Claude calls `git diff <merge-base>` plus `git ls-files --others` one snapshot boundary, but it is two independently classified sets. If tracked `old.schema.yaml` is deleted and an initially untracked `new.schema.yaml` contains the edited body with the same version, the diff reports a deletion and the extra list reports an addition. Because both positions correctly exclude added/deleted records from `unbumped_paths`, the violation passes. The producer must instead materialize the candidate as a tree-like snapshot in an isolated temporary Git index: set `GIT_INDEX_FILE`, `git read-tree <merge-base>`, `git add -A -- .claude/schemas/`, then `git diff --cached --name-status -z --find-renames <merge-base> -- .claude/schemas/`; read candidate blobs from that isolated index. This preserves rename detection across tracked, staged, unstaged, deleted, and untracked schema state without touching the real index. Add a temporary-repository fixture for the tracked-delete/untracked-rename-with-edit case and assert the real index is unchanged. The repository already uses temporary-repository fixtures for Git adapters, so this verification shape fits rather than introducing a new convention (`.claude/skills/admin-fetchmerge/test/run-fixtures.ts`, indexed by `.claude/docs/reference-index.md`).

Expected CLI failures also need a complete typed boundary. `SchemaVersionError` alone does not cover bad arity, ref resolution, merge-base failure, an unsupported/malformed `--name-status -z` record, or blob-read failure. Reuse the repository's error shape: a specific Git error carrying argv, status, stdout, stderr, and launch error, plus specific usage and change-parse errors; format known gate errors into actionable stderr and a nonzero exit, while rethrowing unknown exceptions. The existing fetch/merge connector demonstrates that structured Git-command contract (`.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts#GitCommandError`; `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts#git`). This is necessary to satisfy the planning requirement that malformed versions and unavailable refs halt contextually rather than print an unhandled stack.

Keep fixture verification and live repository enforcement as two named package scripts rather than Claude's single `fixtures && producer` entry. The nearby `test:factory-update-delta-scan` registration is one fixture runner, while `framework:verify` composes separately named gates (`package.json#scripts`). Use `test:schema-version-gate` for the pure/adapter fixture runner and `test:schema-version-bumps` for the live producer scan, then append both beside `test:factory-update-delta-scan`. This keeps failures independently reproducible and preserves the fact that the live scan is an enforcement gate, not merely the second half of a fixture test.

Two Claude details should be adopted explicitly. Keep fixture YAML inline so `framework:verify` does not manufacture candidate schema edits, and document rename-across-path-filter behavior as add/delete evidence. Also keep the hard failure when `main` or the merge base cannot resolve: the repo's issue audit derives `merge-base main <branch>` without a fallback, matching the planning decision (`issues/.scripts/audit-reference-index-drift.ts#buildWorktreeAuditPlan`). With the isolated-index correction, separate registrations, and full error taxonomy, no further implementation fork needs operator input.

## Addendum Log

- Scaffolded at issue import.
- 2026-07-15: Added Codex's independent implementation position from the synthesized planning decision and live implementation surfaces; specified an isolated temporary Git index for the complete producer candidate snapshot.
- 2026-07-15: Added rebuttal round 1; retained Claude's shared architecture, rejected the split tracked/untracked producer scan, and required isolated-index capture, independently runnable gates, and structured expected-error handling.
