# Implementation Brief

Status: Synthesized — awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

Requested change: Enforce that schema content changes move the declared `version:` field and make `admin-schema-sync` gate on verifiable content-diff evidence instead of trusting the declared version alone.

Execution outcome sought: An unbumped schema content change is deterministically detected, refused auto-apply, and put in front of the operator; an upstream check fails framework changes that ship schema edits without a bump.

Why this implementation matters now: The open failure mode — a breaking schema change shipped without a bump silently auto-applies — defeats the migration gate the framework exists to provide.

Constraints and exclusions: Tier model semantics unchanged; no prompt-on-every-change; no consumer-app remediation; the exposing enum extension needs no fix. No version ledger, no second registry, no semantic tier inference, no guessed-range fallback (planning Constraints).

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Operator approval of this synthesized implementation plan (`I-synth` → `I-ready`).

## Implementation Scope

- New pure analyzer core, consumer CLI, and producer CLI under `.claude/skills/admin-schema-sync/scripts/`; new fixture runner under `.claude/skills/admin-schema-sync/test/`.
- Two new `test:` registrations in `package.json`, both appended to `framework:verify` beside `test:factory-update-delta-scan`.
- Rewrite of `admin-schema-sync/SKILL.md` to the mandatory two-ref contract; one-line invocation change in `admin-factory-update/SKILL.md` Step 5.
- Doc rows in `.claude/docs/commands.md` and `.claude/docs/reference-index.md`.

## Non-Goals

- No change to tier semantics, no prompt-on-every-change, no consumer-app remediation, no fix to the exposing enum extension (inherited).
- No isolated temporary Git index or any other mutation-capable git primitive in the producer adapter (Fork 1 below).
- No import of `admin-fetchmerge`'s embedded `GitCommandError` or of `pack-manifest-shared.ts`'s `SEMVER_PATTERN`; the gate's types stay local to its owner.
- No fixture files under the real `.claude/schemas/` root.
- No historical audit of `main`; the producer gate is pre-ship only (inherited residual).

## Deliverables

1. `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts` — pure typed core.
2. `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` — consumer CLI, mandatory `<pre_merge_sha> <post_merge_sha>`.
3. `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` — producer gate CLI, merge-base-vs-worktree, read-only.
4. `.claude/skills/admin-schema-sync/test/run-fixtures.ts` — inline pure fixtures plus bounded temporary-repository adapter fixtures.
5. `package.json`: `test:schema-version-gate` (fixture runner) and `test:schema-version-bumps` (live producer scan), both in `framework:verify`.
6. Rewritten `admin-schema-sync/SKILL.md`; Step 5 ref pass-through in `admin-factory-update/SKILL.md`.
7. Updated `.claude/docs/commands.md` and `.claude/docs/reference-index.md`.

## Judge Synthesis

Both consultants independently converged on the load-bearing architecture: one pure analyzer with discriminated `modified | renamed | added | deleted` evidence, the mismatch predicate `bytes_changed && old_version === new_version` over YAML-boundary-validated versions, two thin single-purpose CLIs over one core, mandatory consumer refs with a usage halt, aggregate confirmation, the Step 5 ref handoff, local version validation (no `SEMVER_PATTERN` import — Codex's ownership-inversion argument, accepted by both), no fetchmerge error-class import, argument-array git execution, stable sorted JSON, and identical SKILL.md/doc edits. The rebuttal round then merged four of five differences without a judge call: Claude adopted Codex's NUL-delimited `--name-status -z` parsing with hard failure on unrecognized status codes, Codex's four-way error taxonomy (`SchemaVersionError` / `GitCommandError` / `GitChangeParseError` / `UsageError`) with a catch-known-format-and-exit, rethrow-unknown CLI boundary, Codex's split two-script registration, and — after conceding the `admin-fetchmerge` temp-repo fixture precedent — Codex's temporary-repository proof of the producer adapter. Codex adopted Claude's inline-fixture constraint and path-filter rename documentation.

Fork 1 — producer snapshot capture (the only judged fork). Codex required an isolated temporary Git index (`GIT_INDEX_FILE` + `read-tree` + `git add -A` + `diff --cached`) so the candidate is one true tree-like snapshot, closing a real classification gap: with Claude's `git diff <merge-base> --find-renames -- .claude/schemas/` plus `git ls-files --others` composition, a tracked schema deleted and re-created as an edited, equal-version, still-untracked file classifies as `deleted` + `added` and escapes the unbumped rule. **Decided for Claude's read-only composition, with the gap documented and fixture-pinned.** The deciding evidence: (a) the escaping state is unshippable — an untracked file cannot be committed or merged, and on committed state the same diff reports `R` and the gate fires, so the gap is a transient local false pass, never a shippable bypass; even inside the window the untracked destination is version-validated as `added`; (b) anything that still reaches `main` unbumped is caught by the consumer gate at update time — the defense-in-depth the planning decision already documents for the producer gate's other accepted window (direct-on-main); (c) the temp-index adapter's own stated top risk is mutating the operator's real index if one child git call misses the environment override — a verification gate that runs on every `framework:verify` must not carry a corrupt-operator-state failure mode when the alternative is read-only; (d) no `GIT_INDEX_FILE`/`read-tree` usage exists anywhere under `.claude/skills/**`, so the technique would be a first-in-codebase primitive, against the inherited lowest-net-complexity posture, to close a window that cannot ship. Tradeoff accepted: the producer gate's contract now names two windows — direct-on-main history (inherited) and uncommitted rename-with-edit state (new) — both covered downstream.

Naming (cosmetic, settled here): CLIs keep the update-chain `run-` prefix (`run-delta-scan.ts`, `run-reconcile.ts`, `run-root-artifact-merge.ts` precedent); the core is named for its pure function. Package script names take Codex's pair, which separates the fixture gate from the live enforcement gate.

## Ordered Execution Structure

### Step 1 — pure core: `scripts/analyze-schema-versions.ts`

- Discriminated union `SchemaChange`: `{ kind: "modified", path, preVersion, postVersion, bytesChanged }` / `{ kind: "renamed", prePath, postPath, preVersion, postVersion, bytesChanged }` / `{ kind: "added", path, version }` / `{ kind: "deleted", path, version }`.
- Local typed errors: `SchemaVersionError` (path, ref, parse/shape/format cause), `GitCommandError` (argv, exit status, stdout, stderr, launch error), `GitChangeParseError` (offending `--name-status -z` record), `UsageError` (received arity, exact usage).
- Version extraction: parse each UTF-8 blob once with `js-yaml`, require a non-array object root and an own top-level `version` string matching the exact `N.N.N` form; downstream code receives validated non-nullable versions only. `added`/`deleted` records validate their extant side but never enter `unbumped_paths`.
- Pure `analyzeSchemaChanges(inputs)` over pre-fetched `{ status, prePath?, postPath?, preContent?, postContent? }` records — no git inside the core; returns `{ evidence, unbumped_paths, confirmation_required }`, evidence sorted by current display path (then old path for renames), `unbumped_paths` sorted; a renamed mismatch contributes its new path.
- Mismatch rule, verbatim from planning: unbumped iff `bytesChanged && preVersion === postVersion`. Whole-byte comparison; no stripping, hashing, or normalization beyond backslash→forward-slash path normalization.
- NUL-delimited `--name-status -z` record parsing lives beside the core as a pure function: accept `M`/`A`/`D`/`R<score>` only; any other status code is a `GitChangeParseError`, never a guessed variant.

### Step 2 — fixture runner: `test/run-fixtures.ts`

- Donor style: import the pure core, local `assert` counter, one summary line.
- Inline pure matrix (planning Workstream 3, verbatim): no change; body changed + version equal (asserts `confirmation_required === true` and path in `unbumped_paths` — the exact field the SKILL.md branches on); patch/minor/major bumps → no mismatch; version-only edit → no mismatch; mixed multi-schema set → deterministic sorted evidence, one aggregate flag; added/deleted → evidence only; pure rename → clean; rename-plus-edit equal versions → unbumped; missing/non-string/malformed version → `SchemaVersionError` with path and cause asserted; unsupported status code → `GitChangeParseError`; backslash paths normalize.
- Bounded temporary-repository adapter fixtures (fetchmerge precedent: `mkdtempSync` + `git init -b main`, cleanup in `finally`): committed, staged, unstaged, and untracked schema edits each classified correctly; an equal-version staged edit remains blocking when the working-tree copy is restored to merge-base content; invalid/missing `main` → contextual hard error; the Fork 1 degradation pinned both ways — tracked-delete + untracked equal-version rename-with-edit classifies as `deleted` + `added` (versions validated, no unbumped flag), and the same rename once committed classifies as unbumped `renamed` and fails the gate.
- No fixture data under the real `.claude/schemas/` root.

### Step 3 — consumer CLI: `scripts/run-version-check.ts`

- `import.meta.main` block requires exactly two positional args; anything else is a `UsageError` printing `usage: run-version-check.ts <pre_merge_sha> <post_merge_sha>`.
- Resolve both refs via `git rev-parse --verify <ref>^{commit}`; failures carry both requested refs plus git stderr.
- Change capture: `git diff --name-status -z --find-renames <pre> <post> -- .claude/schemas/`; blob reads via `git show <sha>:<path>`; all git through `execFileSync` argument arrays.
- Output: one stable JSON object `{ merge_range, evidence, unbumped_paths, confirmation_required }` on stdout.
- CLI error boundary: catch the four known gate errors, emit one structured diagnostic to stderr, exit nonzero; rethrow unknown exceptions.

### Step 4 — producer gate: `scripts/run-producer-gate.ts`

- Baseline: resolve `main`, `HEAD`, and `git merge-base main HEAD`; any failure exits nonzero with a contextual error naming the missing precondition (never a silent baseline switch).
- Read-only candidate capture (Fork 1 decision, corrected by QA): evaluate both `git diff --cached --name-status -z --find-renames <merge-base> -- .claude/schemas/` with post-side blobs from the real index and `git diff --name-status -z --find-renames <merge-base> -- .claude/schemas/` with post-side content from the working tree; add `git ls-files --others --exclude-standard -z -- .claude/schemas/` as working-tree `added` records. Analyze both snapshots independently, preserve their evidence, and union their sorted `unbumped_paths`. This remains read-only and covers divergent staged/index and unstaged/working-tree content without a temporary index.
- Same pure core. Exit nonzero when `unbumped_paths` is non-empty, printing each offending schema and the repair (`Bump the top-level version: field in <path>.`); a `SchemaVersionError` in the candidate set also fails — a malformed version must not ship.
- On clean `main` the candidate set is empty and the gate passes in milliseconds.

### Step 5 — registration: `package.json`

- `"test:schema-version-gate": "bun .claude/skills/admin-schema-sync/test/run-fixtures.ts"`
- `"test:schema-version-bumps": "bun .claude/skills/admin-schema-sync/scripts/run-producer-gate.ts"`
- Append both to `framework:verify` beside `test:factory-update-delta-scan`, fixtures first.

### Step 6 — skill contract rewrites

- `admin-schema-sync/SKILL.md`: Usage becomes `/admin-schema-sync <pre_merge_sha> <post_merge_sha>` with an explicit bare-call-halts sentence; new deterministic Step 1 runs `run-version-check.ts`; `confirmation_required` routes the complete sorted unbumped set to one aggregate minor show-diff-and-confirm gate; bumped schemas continue through the unchanged patch/minor/major tier prose using the parsed versions in evidence; structured-halt semantics documented (merge intact, schema sync unresolved, reconciliation pending — Step 5 runs post-merge-commit); rename degradations documented (across the path filter, and the uncommitted-rename producer window); `.spec/` Protection section preserved verbatim; frontmatter `description` updated and `argument-hint: "<pre_merge_sha> <post_merge_sha>"` added.
- `admin-factory-update/SKILL.md` Step 5: invocation gains `"$pre_merge_sha" "$post_merge_sha"` — the two variables Steps 1 and 3 already capture. No other change; Acceptance Criteria remain satisfied as written.

### Step 7 — docs

- `.claude/docs/commands.md` Update Commands: `/admin-schema-sync` documented with the mandatory two-ref contract; Step 5 composed-flow wording gains the ref pass-through.
- `.claude/docs/reference-index.md`: `admin-schema-sync` row gains the core, both CLIs, and the fixture runner.

### Step 8 — verification

- `bunx tsc --noEmit -p tsconfig.skills.json` (new files land inside the existing `.claude/skills/**/*.ts` include glob; no config edit).
- `bun run test:schema-version-gate` and `bun run test:schema-version-bumps` in isolation.
- Full `bun run framework:verify` on the implementation branch — the branch itself is the first live consumer of the producer gate.
- Manual proof: consumer CLI exits nonzero with actionable diagnostics for bad refs and malformed versions; an equal-version body edit emits `confirmation_required: true`.
- `git --no-pager diff` inspection: no schema file, tier meaning, `.spec/` protection wording, or unrelated factory-update behavior changed.

## Risks

1. **`framework:verify` gains an environmental precondition** (resolvable local `main`). By design it hard-errors on detached HEAD or missing `main`; the error message must name the precondition. Mitigation is message quality, not a fallback.
2. **Fixture placement.** Any fixture file under `.claude/schemas/` makes the implementation branch trip its own gate. All fixture content is inline or in temporary repositories outside the working tree.
3. **Producer gate windows.** Direct-on-main history (inherited) and uncommitted rename-with-edit state (Fork 1) are documented, fixture-pinned, and covered downstream by the consumer gate; neither can ship an unbumped change.
4. **Whole-byte comparison flags line-ending churn.** Accepted in planning; the cheapest legal response is a patch bump. `.gitattributes` stays out of scope.
5. **Halt-state ergonomics.** The consumer halt occurs post-merge-commit; its diagnostic must state that the merge is intact and schema sync plus reconciliation are unresolved, or the safety gate reads as a torn transaction.
6. **`-z` rename records change field count.** The parser hard-fails on unrecognized records rather than misaligning subsequent ones; fixture-covered.

## Review Addendum

QA review found one blocking contract defect; the implementation repair closed it and the second QA pass verified the repair.

- [x] Make the producer gate reject an equal-version schema edit that is staged for commit when the working-tree copy of the same path has been restored to the merge-base content. The repaired adapter evaluates the real index and working tree independently without mutation; the temporary-repository regression proves the index snapshot blocks, the worktree snapshot remains clean, the aggregate result blocks, and the CLI repair names the path.
- [x] Focused strict compile passes for all four new TypeScript files.
- [x] The fixture runner passes 52 assertions, including the divergent staged-index/worktree regression, NUL rename parsing through adapter fixtures, bad refs, malformed versions, and the documented uncommitted-rename degradation.
- [x] The live producer gate, factory delta fixtures, skill scan, and reference-index drift self-test pass on the implementation worktree.
- [x] AQ-COMPLEXITY-01 reproduced at cyclomatic 15: base 1; six control statements; six short-circuit operators; two control-flow ternaries. The reported nesting depth 3, 36-line largest function body, maximum three parameters, file line counts, missing optional analyzers, and 15-second fixture budget bases were also confirmed; AQ-CHURN-01 now records the repair's single-call-site evidence merger honestly.
- [ ] Repository-wide verification is not green: `test-browser-path-policy-hooks.ts` reproduces the same unrelated 9-pass/2-fail baseline in the implementation worktree and control root. No issue-owned hook or settings file changed, but the remainder of `framework:verify` cannot be marked verified after this stop.

### Review - Claude

- Last review date: 2026-07-15
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: All seven deliverables verified against the diff with no contract, regression, overscope, or convention findings; the check reproduced the 52-assertion fixture run, the clean live producer gate, the 17-assertion delta-scan regression, and the zero-changed-file project typecheck. The one non-green verification lane is the pre-existing `test-browser-path-policy-hooks.ts` 9-pass/2-fail baseline, reproduced unchanged in the lifecycle control root and untouched by this diff — out of this issue's scope, carried as residual risk, not a required fix.

#### Fix Checklist

No required fixes; the review found no blocking findings.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `parseNameStatusZ` independently re-measured at cyclomatic 15 by manual decision-point count (base 1; loop; trailing-NUL check; single-path status branch with two `||`; path guard with one `||`; two control-flow ternaries; rename regex branch; rename guard with three `||`) versus the at-most-10 advisory threshold, landing at the top of the 11–15 justification band (McCabe/NIST); the smallest promoted remedy remains splitting single-path and rename record decoders.
- AQ-CHURN-01 — medium — Churn and clones — `mergeEvidence` in `run-producer-gate.ts` is a single-call-site abstraction with no named future consumer (GitClear/Nagappan and Ball); the smallest promoted remedy is inlining it into `runProducerGate`.
- AQ-DRY-01 — low — Duplication — `compareText` and `evidencePath` are re-declared in `run-producer-gate.ts` after being defined privately in `analyze-schema-versions.ts`; both are below the 100-token/10-line clone-family threshold (SonarQube new-code guidance), and the smallest remedy is exporting them from the core.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured; no compatible Sonar analyzer is installed (threshold 15, SonarSource/`eslint-plugin-sonarjs`), and the smallest optional analyzer is `eslint-plugin-sonarjs` over the four changed TypeScript files.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured; Halstead Volume was not computed for the Visual Studio rebased MI formula, and the smallest optional analyzer is a TypeScript Halstead/MI calculator over the three scripts.
- AQ-SPEED-01 — low — Execution speed — the fixture runner's own 15-second budget assertion passed within the reproduced 52-assertion run (host timing precedent), and the qualitative hot-loop scan found only linear change/field passes; no remedy indicated.

### Review - Codex

- Last review date: 2026-07-15
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No blocking contract, regression, overreach, placement, naming, grounding, or index-drift findings. Issue-owned verification passes; the repository-wide TypeScript and browser-policy failures remain unchanged baseline gaps outside this diff.

#### Fix Checklist

- [x] No required fixes found; the implementation is merge-ready.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `parseNameStatusZ` measured cyclomatic 15 by manual decision-point count (base 1; six control statements; six short-circuit operators; two control-flow ternaries) versus the at-most-10 advisory target and within the 11–15 justification band (McCabe/NIST); the smallest promoted remedy is splitting single-path and rename record decoders.
- AQ-CHURN-01 — medium — Churn and clones — `mergeEvidence` has one call site and no named future consumer versus the no-single-use advisory target (GitClear/Nagappan and Ball); the smallest promoted remedy is inlining it into `runProducerGate`.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no compatible Sonar analyzer is installed; threshold 15 (SonarSource), and the smallest optional analyzer is `eslint-plugin-sonarjs` over the four changed TypeScript files.
- AQ-NESTING-01 — low — Nesting — maximum lexical control-flow depth measured 3 in `parseNameStatusZ` versus threshold 4 (ESLint/Linux guidance); no remedy indicated.
- AQ-FUNCTION-SIZE-01 — low — Function size — largest changed function body measured 36 physical lines for `formatKnownError` versus threshold 50 (ESLint/Clean Code/Sandi Metz); no remedy indicated.
- AQ-SIGNATURE-01 — low — Signature width — maximum changed-function parameter count measured 3 versus threshold 3 (ESLint/Clean Code); no remedy indicated.
- AQ-DRY-01 — low — Duplication — duplicate-line density was not measured because no clone analyzer is installed; manual token-aware review found no 100-token/10-line clone family, and the smallest optional analyzer is `jscpd` over the four changed TypeScript files.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript Halstead/MI calculator over the three scripts.
- AQ-DEAD-CODE-01 — low — Dead code — `rg -n` reference tracing found zero unused new runtime exports, files, dependencies, or change variants (Knip/ts-prune convention); no remedy indicated.
- AQ-ELEGANCE-01 — low — Elegance — focused compile and behavior fixtures pass, the analyzer remains pure, and the two adapters are single-purpose with no parallel analyzer (Beck/Ousterhout); no remedy indicated.
- AQ-SPEED-01 — low — Execution speed — `bun run test:schema-version-gate` completed in 2358.16 ms for 52 assertions versus the declared 15000 ms budget, and the hot-loop scan found only linear change and field passes (host timing precedent); no remedy indicated.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — changed skill bodies measure 68 and 149 lines versus the 500-line threshold, `commands.md` measures 86 lines, and the 600-line reference index retains its contents map; heading order and locked tier/protection prose remain consistent.
- AQ-DECLARATIVE-01 — low — Applicability — complexity, nesting, function-size, and signature measures are not applicable to the `package.json` registration-only diff because it adds no function body; both registered scripts were exercised directly.

## Regression Checklist

- [x] `test:factory-update-delta-scan` unchanged and passing.
- [x] `admin-factory-update`'s composed flow, `schema_changed` front-gate, merge transaction, reconciliation order, and Acceptance Criteria all unchanged apart from the Step 5 argument pass-through.
- [x] No-structural-delta path never invokes the detector.
- [x] `.spec/` never-auto-delete protection wording preserved byte-identical.
- [x] Tier meanings (patch/minor/major) unchanged in SKILL.md prose and `commands.md`.
- [ ] `hooks:verify` and the rest of the `framework:verify` chain unaffected.
- [x] No fixture or temporary artifact left under the repository tree after test runs.

## Rollout Notes

The producer gate activates for every `framework:verify` consumer the moment this merges; any in-flight branch carrying an unbumped schema edit will start failing verify with the repair-naming message — intended behavior, but worth stating in the merge summary. The consumer contract change (bare `/admin-schema-sync` now halts) lands together with the Step 5 pass-through, so the composed flow never dials the old contract.

## Done Means

`framework:verify` fails any candidate change set carrying an unbumped schema edit with a repair-naming message; `admin-schema-sync` refuses to run without an explicit ref range and routes verified unbumped changes to the operator's confirm gate; all fixtures and the full verify chain pass on the implementation branch.

### Quality Self-Check

Assessed inventory: `.claude/skills/admin-schema-sync/scripts/analyze-schema-versions.ts`, `run-version-check.ts`, `run-producer-gate.ts`, `.claude/skills/admin-schema-sync/test/run-fixtures.ts`, both changed skill `SKILL.md` files, `.claude/docs/commands.md`, `.claude/docs/reference-index.md`, and `package.json`. TypeScript used Tier 1; Markdown used the Agent Markdown band; `package.json` is a declarative registration surface. Dependency/clone relationships inspected were analyzer -> both CLIs -> fixture runner, the shared `hydrateSchemaChangeInputs` two-consumer seam, package scripts -> both executable lanes, and skill/docs -> those registered commands. Measurements used focused strict `tsc`, `rg -n` symbol/reference scans, physical line counts from `Get-Content`, manual decision-point/nesting counts under the sidecar rules, `git --no-pager diff`, and the timed fixture command.

- AQ-COMPLEXITY-01 — medium — Complexity — `parseNameStatusZ` measured cyclomatic 15 by manual count (base 1; six control statements, six short-circuit conditions, two control-flow ternaries) versus the at-most-10 advisory target and 11–15 justification band (McCabe/NIST); the one-pass parser is retained to keep NUL field alignment explicit, and the smallest promoted remedy would split single-path and rename record decoders.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no compatible Sonar analyzer is installed; threshold 15 (SonarSource), and the smallest optional analyzer is `eslint-plugin-sonarjs` over the four changed TypeScript files.
- AQ-NESTING-01 — low — Nesting — maximum lexical control-flow depth measured 3 in `parseNameStatusZ` versus threshold 4 (ESLint/Linux guidance); no remedy indicated.
- AQ-FUNCTION-SIZE-01 — low — Function size — largest changed function body measured 36 physical lines for `formatKnownError` versus threshold 50 (ESLint/Clean Code/Sandi Metz); no remedy indicated.
- AQ-SIGNATURE-01 — low — Signature width — maximum changed-function parameter count measured 3 (`extractVersion`, `normalizeExecFailure`, `runGit`, and `hydrateSchemaChangeInputs`) versus threshold 3 (ESLint/Clean Code); no remedy indicated.
- AQ-DRY-01 — low — Duplication — duplicate-line density was not measured because no clone analyzer is installed; manual token-aware review found no remaining 100-token/10-line clone family after consolidating adapter hydration, and the smallest optional analyzer is `jscpd` scoped to the four changed TypeScript files (SonarQube new-code guidance).
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI not measured because Halstead Volume was not computed; thresholds are green 20–100, yellow 10–19, red 0–9, and the smallest optional analyzer is a TypeScript Halstead/MI calculator over the three scripts.
- AQ-DEAD-CODE-01 — low — Dead code — `rg -n` reference tracing found zero unused new runtime exports, files, dependencies, or representable change kinds; all four `SchemaChange` variants are produced and fixture-covered (Knip/ts-prune convention); no remedy indicated.
- AQ-CHURN-01 — medium — Churn and clones — one repeated adapter hydration family remains consolidated in the two-consumer `hydrateSchemaChangeInputs`, but the repair adds the single-call-site `mergeEvidence` abstraction with no named future consumer versus the sidecar's no-single-use advisory target; it is retained to isolate deterministic cross-snapshot deduplication and sorting, and the smallest promoted remedy would inline it into `runProducerGate` (GitClear/Nagappan and Ball).
- AQ-ELEGANCE-01 — low — Elegance — the focused strict compile, 52-assertion fixture runner, producer scan, and factory delta regression pass; the core is pure, adapters are single-purpose, and no parallel analyzer remains (Beck/Ousterhout); no remedy indicated.
- AQ-SPEED-01 — low — Execution speed — second-QA `bun run test:schema-version-gate` completed in 2.03 seconds for 52 assertions versus the declared 15-second budget, and the qualitative hot-loop scan found only linear change/field passes with no nested I/O loop (host timing precedent); no remedy indicated.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — changed skill bodies measure 67 and 149 lines versus the 500-line threshold, `commands.md` measures 86 lines, and the four-row addition leaves the pre-existing indexed reference at 600 lines with its existing contents map; heading order and tier prose remain consistent (markdownlint/agent-context guidance); no remedy indicated.
- AQ-DECLARATIVE-01 — low — Applicability — complexity, nesting, function-size, and signature dimensions are not applicable to the `package.json` registration-only diff because it adds no executable function body; its two scripts are each exercised directly.

## Grounding Anchors

- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - pattern donor: pure core + `import.meta.main` CLI, `execFileSync` argument arrays, JSON stdout.
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` - inline-fixture assert-counter runner convention.
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` - temporary-repository fixture precedent (`mkdtempSync` + `git init -b main`).
- `.claude/skills/admin-schema-sync/SKILL.md` - rewrite target; confirmed bare Usage, tier prose, `.spec/` Protection.
- `.claude/skills/admin-factory-update/SKILL.md` - Step 5 edit target; confirmed sha capture in Steps 1/3 and bare Step 5 invocation.
- `package.json` - `test:` registration convention, `framework:verify` chain, `js-yaml` dependency.
- `tsconfig.skills.json` - strict glob include of `.claude/skills/**/*.ts`; no config edit needed.
- `issues/.scripts/audit-reference-index-drift.ts` - `merge-base main <branch>` derivation precedent, no fallback.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` - object-boundary YAML parse precedent.
- `.claude/docs/commands.md`, `.claude/docs/reference-index.md` - doc surfaces to update.

## Doc/Code Tensions

1. The donor `run-delta-scan.ts` parses newline-delimited `--name-only` output and lets a plain `Error` escape its CLI; this issue's scripts deliberately exceed that convention (NUL-delimited `--name-status -z`, four typed errors, catch-known/rethrow-unknown boundary) because rename records and structured halts are contract requirements here. A deliberate divergence from the donor, not drift.
2. Inherited from planning: `commands.md` documents `/admin-schema-sync` as a bare no-argument command; this plan lands the mandatory-ref contract in that doc rather than letting it drift.
3. No `GIT_INDEX_FILE`/`read-tree`/temporary-index usage exists under `.claude/skills/**` (bounded grep during the rebuttal pass); recorded as the grounded-absence basis for the Fork 1 decision.
4. The plan-prescribed repository-wide `bunx tsc --noEmit -p tsconfig.skills.json` currently fails on numerous unchanged TypeScript surfaces outside this issue; the same pass reports no changed-file error, and the focused strict compile of all four new TypeScript files passes.
5. `framework:verify` currently stops in `test-browser-path-policy-hooks.ts` because two assertions expect the old relative adapter command while live settings use `$CLAUDE_PROJECT_DIR`; the identical 9-pass/2-fail result reproduces in the lifecycle control root, and this issue changes no hook or settings surface.
6. QA found that one `git diff <merge-base>` snapshot could miss shippable staged content when the working-tree copy differed. The implementation now evaluates merge-base-to-index and merge-base-to-working-tree independently, unions their violations, and pins the divergent state in the temporary-repository fixture while retaining the read-only Fork 1 constraint.

7. Codex review confirmed the configured `admin-schema-sync` index rows against the live analyzer, both CLIs, fixture runner, command documentation, factory-update pass-through, and package registrations. The index and live surfaces agree; no vocabulary or placement drift was found.

## Addendum Log

- Scaffolded at issue import from seed `issues/open/schema-version-gating.md`.
- 2026-07-15: Implementation synthesis after one rebuttal round; four of five differences merged in rebuttals (NUL parsing, error taxonomy, split registration, temp-repo fixtures); Fork 1 (producer snapshot capture) judged for the read-only diff+ls-files composition with the uncommitted-rename window documented and fixture-pinned; file and script names settled.
- 2026-07-15: Implementation pass added the pure analyzer, consumer and producer gates, fixtures, registrations, skill/doc wiring, and proportional Quality Self-Check; focused verification passes, while two pre-existing repository-wide verification failures are recorded under Doc/Code Tensions.
- 2026-07-15: QA reviewer pass reproduced the focused verification and advisory measurements, checked six supported regression items, and found a blocking staged-index/worktree divergence bypass in the producer gate; repair and a fixture remain open in the Review Addendum.
- 2026-07-15: Implementation repair added read-only index and working-tree snapshot analysis plus the staged-content-hidden-by-worktree regression; focused strict compile, 52 assertions, and the live producer scan pass pending the second QA pass.
- 2026-07-15: Second QA pass verified the read-only index/worktree repair and all 52 fixtures with no blocking findings; the prior Review Addendum repair is complete, while the unrelated repository-wide browser-policy baseline remains unchecked.
- 2026-07-15: check-issue contract review by Claude (Claude Fable 5): all deliverables, regressions, and focused verifications independently reproduced; browser-path-policy baseline confirmed pre-existing in the control root; no blocking findings and six advisory items (four measured or reproduced, two not measured for lack of analyzers); merge-ready, awaiting operator approval.
- 2026-07-15: check-issue contract review by Codex (GPT-5): no blocking findings; issue-owned checks pass, the unrelated repository-wide baselines remain residual gaps, and two threshold advisory items remain with cognitive complexity, duplicate density, and maintainability index not measured; merge-ready, awaiting operator approval.
