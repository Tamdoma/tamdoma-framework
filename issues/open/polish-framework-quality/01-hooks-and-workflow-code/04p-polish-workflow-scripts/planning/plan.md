# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `01-hooks-and-workflow-code`
Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/`

## User Intent Snapshot

Polish .claude/workflow/scripts (7 TS files, ~2.4k lines) of merge/docs/contracts tooling.

- Requested change: bring `.claude/workflow/scripts/` up to `.claude/docs/quality-standards.md` Part I with identical script behavior.
- Outcome sought: identical outputs and self-test results with cleaner structure.
- Why this matters now: these scripts gate merges, docs review, and contract verification; they are operator-facing tooling that must stay trustworthy.
- Constraints and exclusions: seed Operator-Locked Decisions bind in full; `issues/.scripts/` is explicitly leaf 17's territory.
- Decision trigger: operator grill rounds locked all forks; lifecycle-source question settled in the Phase-01 round (2026-07-01); the in-leaf shared-module fork settled by the consultation rounds (see `## Decision`).

## Observed Symptom

Workflow tooling scripts predate the quality standard.

Concretely: 7 TS files (~2.4k lines) — `contracts-verify.ts` (670 lines, the `contracts:verify` gate), `test-satellite-network-blueprint.ts` (602, blueprint integration fixture harness), `git-executor.ts` (417, drains the `git_queue[]` from hook-state with a peek-then-remove crash-safety pattern), `check-merge-recipe-coverage.ts` (345, validates both global merge-issue SKILL.md mirrors against transcript fixtures), `classify-merge-for-docs-review.ts` (178), `generate-skill-deps.ts` (165), and `pull-init-issues-payload.ts` (13, thin shim delegating to the global sync lane).

## Expected Behavior

Identical script outputs and self-test results with cleaner structure.

Observable end state: every script's stdout contract, exit codes, `--self-test` lane, and fixture verdicts are unchanged; `contracts:verify`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, and `issues:pull-init-payload` behave identically.

## Scope Of The Leaf

.claude/workflow/scripts/** only.

Named surfaces: the 7 TS files. `issues/.scripts/**` (leaf 17), `.claude/workflow/**/*.md` (leaf 13), and workflow fixtures (read-only test data) are out.

## Non-Goals

- No output-format, exit-code, or classification changes; no new script capabilities.
- No edits to fixtures under `.claude/workflow/fixtures/`.
- No touching `pull-init-issues-payload.ts`'s byte-identity contract semantics — leaf 17 depends on it exactly as-is (Locked Decision 15).
- No cross-territory dedup: `splitMarkdownRow` and the third `normalizeRepoPath` copy in `issues/.scripts/audit-reference-index-drift.ts` are recorded, not touched.
- No behavior change to error paths, path anchoring, or shared-state mutation without operator approval (Decision 16) or a deferred finding.

## Deliverables

- Polished TS for six files (`pull-init-issues-payload.ts` untouched) with a parity note per changed file.
- A named frozen-surface inventory carried into `implementation/plan.md` as the diff-audit target list.
- A deferred-findings ledger (behavior-sensitive items excluded from the polish pass).
- One operator-approval flag: the `process.cwd()` output-path anchor in `generate-skill-deps.ts`.
- Cross-leaf tripwire notes propagated to leaves 15 and 17.
- Index-row updates only where purposes changed (expected: none).

## Inputs Reviewed

Parent seed, quality-standards Part I, package.json script wiring, reference-index Workflow section, live reads of all seven scripts, both consultant independent positions plus both rebuttal addendums and one operator-invoked deeper-debate round (`planning/claude.md`, `planning/codex.md`), hook test files `test-contracts-verify.ts` and `test-merge-docs-scripts.ts`.

## Findings

- Each script exposes a `--self-test` lane wired into `framework:verify`/docs gates — the built-in parity instrument for this leaf.
- Verified wiring (`package.json`): `framework:verify` chains `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, the lifecycle self-test, `docs:check-merge-recipe-coverage`, and `test:satellite-network-blueprint`. It does NOT chain `issues:pull-init-payload` (operator-invoked sync lane, must stay a separate explicit baseline/verification entry) or `hooks:git-drain`. `hooks:test-git` ends with `test-git-executor.ts` and is the focused git-executor parity lane.
- `check-merge-recipe-coverage.ts` reads the GLOBAL `~/.claude` and `~/.codex` merge-issue SKILL.md files: it will also serve as an acceptance check for leaf 17's edits; its matching logic (frozen) defines part of what leaf 17 must preserve.
- Frozen-surface inventory (named, not category-level): the stdout contracts (`contracts: ok`, `contracts: verify skipped (…)`, the `contracts: verify failed - …` stderr family, `check-merge-recipe-coverage: self-test ok`, `classify-merge-for-docs-review: self-test ok`, the `[git-executor]` line prefix, `PASS|FAIL <name>: <detail>` rows); exit-code semantics (`toExitCode` covered by 29 test cases in leaf 03's territory); the `KNOWN_COVERAGE` 22-entry token→regex map (`check-merge-recipe-coverage.ts:22`); `REGISTRY_HEADER_LINE` and the 18-element `expectedPhases` array compared via ordering-sensitive `JSON.stringify` (`test-satellite-network-blueprint.ts:47`); `BLOCKLIST_PATTERNS` (`git-executor.ts:34`); CLI usage strings, JSON keys, failure prefixes, and generated-header text.
- Duplication map (all live-verified): `assert()` byte-identical in `check-merge-recipe-coverage.ts:208` and `classify-merge-for-docs-review.ts:131`; `defaultRoot()` byte-identical in `contracts-verify.ts:143` and `classify-merge-for-docs-review.ts:25`; `normalizeRepoPath` DIVERGED between `classify-merge-for-docs-review.ts:29` and `test-satellite-network-blueprint.ts:248` (the latter lacks `trim()` and leading-slash stripping); `parseArgs` loops parse disjoint flag sets (`--repo`/`--base`/`--head` vs `--fixture`/`--fixture-dir`/`--skill`) — not a shared contract; `ExistingDeps`/`ExistingProducerEntry` declared divergently in `generate-skill-deps.ts:17` (wide, producer-owned) and `contracts-verify.ts:33` (narrow copy typing a value passed into `generateYaml`, which is imported from the producer); the two `loadExistingDeps` functions have genuinely different contracts (producer reads `OUTPUT_PATH` from disk; verifier parses a caller-supplied string) and stay separate.
- Type findings: `(signal as any).action` in git-executor's statically-`never` switch default (`git-executor.ts:385`); blind `yaml.load(...) as ExistingDeps` casts (`generate-skill-deps.ts:46`); three `.value!` assertions tied to a non-discriminated `Result` type whose real fix is leaf 01's (log, don't chase).
- Structure finding: `validateFixtureBehavior` is a ~140-line monolith while every sibling validator in the same file follows a `validateXxx(): Result` factoring — the file's own convention is the refactoring template (`test-satellite-network-blueprint.ts:404`).
- Behavior-sensitive operator-rule violations (deferred, not fixed inline): empty `catch {}` swallowing log-summary read errors (`git-executor.ts:213`); the broad catch in the producer's `loadExistingDeps` that turns corrupt YAML into `{}` and would silently wipe curated metadata on the next `generate:deps` run (`generate-skill-deps.ts:41`); body-vs-subject mismatch in classify-merge's trigger reporting (`classify-merge-for-docs-review.ts:46`); git-executor's in-place hook-state mutation via `getGitState()`/`setGitState()` (`git-executor.ts:241`).
- `generate:deps` writes `.claude/workflow/skill-dependencies.yaml`; any verification probe must diff-audit rather than accept the regenerated file. Its output path anchors to `process.cwd()` while every sibling anchors to `__dirname` (`generate-skill-deps.ts:15`) — one-line fix, flagged for operator approval because it changes write targets in the already-broken invocation case.
- The blueprint harness builds its network root under `.spec/workspaces/seo/deliverables/...`; fixture cleanup is part of its observable contract.
- Scripts are cold paths (operator/merge-time), so §11 performance work is free-wins only (Locked Decision 6).

## Recommended Direction

Review against Part I; keep one-line stdout contracts and self-test lanes byte-stable.

Expansion: apply §§2–9 per file at full uniform depth (Decision 20) under a conservative implementation contract — any edit that could affect output, exit behavior, or write targets requires proof of parity or becomes a deferred finding. Per-file order: `generate-skill-deps.ts` → `classify-merge-for-docs-review.ts` → `check-merge-recipe-coverage.ts` → `git-executor.ts` → `test-satellite-network-blueprint.ts` (including the `validateFixtureBehavior` factoring to the in-file `validateXxx` pattern) → `contracts-verify.ts` last (largest, most output-frozen). `pull-init-issues-payload.ts` untouched. Leave CLI argument surfaces and all matched output untouched.

## Judge Synthesis

Both consultants agreed on the spine from their first passes: baseline-first, byte-frozen matched text, parity notes per file, deferred findings for behavior-sensitive error handling, and high caution on `pull-init-issues-payload.ts` and `git-executor.ts`. Two rebuttal rounds (one operator-invoked deeper round) resolved everything else on live evidence:

- Codex's category-level freeze list was replaced by Claude's named frozen-surface inventory (adopted by Codex in its deeper round); a named inventory makes the diff audit mechanical.
- Codex's grounding claim that `issues:pull-init-payload` runs inside `framework:verify` was corrected against `package.json` and conceded; the sync lane stays a separate explicit verification entry.
- Codex's blanket "prove at implementation time" dedup gate was narrowed: byte-identity of `assert`/`defaultRoot` is a planning-time fact from live reads (Codex conceded); the `ExistingDeps` divergence is real (Claude conceded the shapes differ) but is the defect itself — the narrow copy exists only to type a value passed into the producer-imported `generateYaml`, so producer-type import is a compile-time-only fix proven by `hooks:typecheck` plus an empty runtime diff (both sides' final positions converge on type-only import).
- Claude's shared-module default was tempered by Codex's over-consolidation risk and KISS: a new file housing only two three-line helpers does not clear the bar. The membership rule below dissolves the brief's one open fork.
- Both sides' strongest risk contributions were merged: `generate:deps` diff-audit discipline and blueprint fixture cleanup (Codex); `JSON.stringify` ordering sensitivity, mirror-state baselines, and the `hooks:test-git` parity lane (Claude).

Neither simpler alternative was adopted: types-and-comments-only forfeits the diverged-copy hazards, and the no-shared-helper pass is subsumed by the membership rule (it becomes the outcome automatically if the `normalizeRepoPath` proof fails).

## Decision

All forks resolved; no user choice remains.

1. Full-depth Part I pass per file (Decision 20), conservative implementation contract: edits affecting output, exit behavior, or write targets need parity proof or become deferred findings.
2. `ExistingDeps`/`ExistingProducerEntry`: export from `generate-skill-deps.ts`, import type-only in `contracts-verify.ts`; delete the narrow redeclaration. Parity proof: `hooks:typecheck` green plus empty runtime diff. The two `loadExistingDeps` functions stay separate.
3. `assert` + `defaultRoot`: extraction authorized (byte-identity proven at planning time), but a new in-leaf shared module is created only if it houses at least three members — i.e., only if the `normalizeRepoPath` input-domain proof also lands at implementation. Otherwise both pairs stay duplicated with a one-line deferred-findings entry.
4. `normalizeRepoPath`: unify only with input-domain proof that the test-satellite call sites never see padded or leading-slash inputs; otherwise leave both and log the divergence.
5. `parseArgs`: stays per-file (disjoint flag sets; no shared contract exists).
6. `process.cwd()` → `__dirname` anchor in `generate-skill-deps.ts`: operator-approval flag under Decision 16, not default polish.
7. Deferred findings (not polish edits): empty catch (`git-executor.ts:213`), metadata-wiping broad catch (`generate-skill-deps.ts:41`), classify-merge trigger mismatch (`classify-merge-for-docs-review.ts:46`), non-discriminated `Result`/`.value!` pattern (leaf 01 coupling), git-executor in-place state mutation.
8. Verification instruments: `framework:verify` chain for the wired gates; `issues:pull-init-payload` as a separate explicit entry; `hooks:test-git` for git-executor parity (no live queue drain as a probe); `generate:deps` probes diff-audited; recipe-coverage baselines record global-mirror state (line counts suffice).
9. Cross-leaf tripwires propagated: `KNOWN_COVERAGE` exact-phrase regexes constrain leaf 17's polish of the global merge-issue SKILL.md; `expectedPhases` constrains leaf 15's blueprint surfaces; freeze `normalizePhase` field order with a constraint comment rather than restructuring it.

## Detailed Checklist

Workstream A — baseline:
- [ ] Run all entry lanes and record verdict baselines: `bun run contracts:verify`, `bun run docs:audit-drift`, `bun run docs:classify-merge`, `bun run docs:check-merge-recipe-coverage`, `bun run issues:pull-init-payload` (global payload permitting), `bun run test:satellite-network-blueprint`, `bun run hooks:test-git`, plus direct `--self-test` invocations of `classify-merge-for-docs-review.ts` and `check-merge-recipe-coverage.ts`.
- [ ] Record which global mirror contents the recipe-coverage baseline ran against (mirror line counts suffice) so a later leaf-17 edit is not misread as a leaf-04 regression.
- [ ] Run `bun run generate:deps` only with a planned diff audit of `.claude/workflow/skill-dependencies.yaml`; do not accept regenerated changes.
- [ ] Snapshot the frozen-surface inventory from `## Findings` into `implementation/plan.md` as the diff-audit target list.
- [ ] Map exported symbols and importers before any rename; preserve names used by `.claude/hooks/tests/test-contracts-verify.ts`, `.claude/hooks/tests/test-merge-docs-scripts.ts`, and sibling workflow scripts.

Workstream B — polish:
- [ ] Part I pass per file in the decided order (types, functions, control flow, errors, comments; Operator rules 1–11); free performance wins only (Decision 6).
- [ ] Export `ExistingProducerEntry`/`ExistingDeps` from `generate-skill-deps.ts`; import type-only in `contracts-verify.ts`; delete the narrow redeclaration.
- [ ] Replace `(signal as any).action` with a proper `never` exhaustiveness handling in `git-executor.ts:385`; `let`→`const` and local cleanups only in git-executor.
- [ ] Factor `validateFixtureBehavior` to the in-file `validateXxx(): Result` pattern without altering output order.
- [ ] Attempt the `normalizeRepoPath` input-domain proof; unify only on success, else log the divergence.
- [ ] Create the in-leaf shared module only if it houses ≥3 members (`assert`, `defaultRoot`, plus proven `normalizeRepoPath`); otherwise leave duplication with a deferred-findings entry.
- [ ] Freeze `normalizePhase` field order with a constraint comment (ordering-sensitive `JSON.stringify` comparison).
- [ ] Do not add or remove any stdout/stderr line in `git-executor.ts`; dedup helpers must not normalize path separators differently than the originals (`path.sep` composition in contracts-verify).

Workstream C — verification and preservation:
- [ ] `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `hooks:typecheck`, `hooks:test-git`, `test:satellite-network-blueprint`, `framework:verify` all green.
- [ ] Diff audit against the named frozen-surface inventory: stdout contracts, exit codes, matched strings, JSON keys, generated headers byte-identical.
- [ ] `pull-init-issues-payload.ts` byte-identical (`git --no-pager diff` empty for that path).
- [ ] Blueprint fixture cleanup under `.spec/workspaces/seo/deliverables/...` verified after structural edits.
- [ ] Parity note per changed file; deferred-findings ledger complete; operator-approval flag (`process.cwd()`) recorded.
- [ ] Cross-leaf tripwire notes delivered to leaf 15 and leaf 17 plans.

## Acceptance Criteria

All gates green including each script's --self-test; parity note per changed file.

Checkable: the nine Workstream C commands exit 0; self-test verdicts unchanged from baseline; `pull-init-issues-payload.ts` byte-identical; parity notes complete; deferred-findings ledger and the one operator-approval flag recorded; shared module exists only if it has ≥3 members.

## Constraints And Exclusions

issues/.scripts is leaf 17's territory; script CLI contracts and matched output frozen.

Binding operator-locked decisions: 1, 2, 4, 6 (cold — free wins only), 7, 8, 9, 15 (respect the sync lane), 16 (operator approval for behavior-adjacent one-liners), 20 (full uniform depth) (see seed).

## Done Means

All seven scripts conform to Part I or carry justifications, every gate and self-test is green, and script behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/scripts/generate-skill-deps.ts`
- `.claude/workflow/scripts/git-executor.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/workflow/scripts/pull-init-issues-payload.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/hooks/tests/test-merge-docs-scripts.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass. One consultant-claim divergence was resolved during consultation: an early position placed `issues:pull-init-payload` inside the `framework:verify` chain; live `package.json` shows it is not chained — it is an operator-invoked sync lane and stays a separate verification entry.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-01 round (lifecycle sources fork) bound this brief (2026-07-01).
- Planning synthesis: both independent positions, both rebuttal addendums, and one operator-invoked deeper-debate round merged; shared-module fork dissolved via the ≥3-member rule; `framework:verify` wiring re-confirmed against live `package.json` (2026-07-02).
