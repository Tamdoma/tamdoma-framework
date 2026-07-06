# Implementation Brief

Issue root: `issues/open/changelog-proof-source/`
Inherited decision: `issues/open/changelog-proof-source/planning/plan.md` (approved planning synthesis)

## Inherited Intent Snapshot

- Requested change: Implement the approved three-mode proof-source expansion (`committed-range`, `attested-file-list`, `trusted-claim-set`) for `cast-draft-changelog`, with `EvidenceTier`, four additive halt codes, and the new execution-log writer, exactly per the planning Decision contract.
- Execution outcome sought: An operator with committed work runs the skill end-to-end with no out-of-band workaround; every run's proof mode and evidence tier land in a typed JSON log; existing modes stay byte-identical.
- Why this implementation matters now: The triggering session's `CLAIMED_FILE_UNCHANGED` bypass remains the live failure until this lands.
- Constraints and exclusions: `run-dry-run.ts` and `atomic-write.ts` internals stay byte-identical (operator-locked Fork E); no behavior change to `git-workspace` / `provided-file-list`; no tier text in the client deliverable; no narrative parsing in `reconcile.ts`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approval of this synthesized execution brief (advances `I-synth → I-ready`).

## Implementation Scope

- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts` — union, tier, defaults, outputs normalization. *(settled)*
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — three additive `oneOf` branches. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts` — four additive codes. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts` — mode dispatch + new observation helpers. *(settled)*
- New `.claude/skills/cast-draft-changelog/scripts/run-changelog.ts` — runner + execution-log writer. *(settled this synthesis)*
- Docs: `subroutines/prep/gather-change-proof.md`, `SKILL.md`, `kit/quickref.md`. *(settled)*
- Tests: `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`. *(settled)*

## Non-Goals

- No edits of any kind to `run-dry-run.ts`, `atomic-write.ts`, `preflight.ts`, `render-changelog.ts`, `link-check.ts`, or `humanizer-wrapper.ts` — verified byte-identical at check time via `git --no-pager diff` showing no hunks.
- No shared internal pipeline refactor (Codex's proposal): rejected below as reopening the operator-locked Fork E term. It may only re-enter via an explicit operator plan amendment.
- No log write on halted runs: a halted run throws `ChangelogHalt` exactly as today and produces no artifact.
- No `since_ref` lookback variant, no narrative parsing in reconcile, no tier text in the deliverable (all inherited).

## Deliverables

- Expanded contract in `types.ts` + `handoff.schema.json` per the planning Decision.
- Five-branch `reconcileProof` with per-branch `evidenceTier` and four new halt paths.
- `scripts/run-changelog.ts` exporting `runChangelog(handoff): ExecutionLog` with CLI footer.
- Updated three doc surfaces including the log drift caveat and lookback caveats.
- Twelve new fixtures + tier assertions + full regression sweep, green under `bun run test:cast-draft-changelog` and `bun run hooks:typecheck`.

## Judge Synthesis

Both consultants converged on the five-layer order, the additive schema/halt-code shape, the two-tree diff (`git diff <pre> <post> --name-only`, pattern confirmed live at `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts:89`), history-only lookback via one `git log -n <lookback> --name-only` call, the claim-set existence floor, and extending the existing fixture runner.

Settled corrections adopted from both positions:

1. **`log_path` defaults in `parseHandoff`, not `parseInputs`.** Both consultants independently found the planning brief's wording error: `log_path` is an `outputs` field; `parseHandoff` currently passes `record.outputs` through raw (`types.ts:95`). The default is applied in `parseHandoff`'s outputs normalization; normalized `ChangelogOutputs.log_path` becomes required `string` while `ValidatedChangelogOutputs` keeps it optional — mirroring the existing `mode` default pattern. This satisfies the planning lock's intent (single normalization boundary) and is recorded under Doc/Code Tensions.
2. **The git gate reuses the existing `isGitWorkspace`.** Codex's "add a git-required helper; do not reuse the empty-array fallback" conflated `observeChangedFiles`'s empty-array return (`reconcile.ts:33`) with `isGitWorkspace`'s clean boolean (`reconcile.ts:40`). `if (!isGitWorkspace(root)) throw ChangelogHalt(NOT_GIT_WORKSPACE)` is the whole gate; no new helper.
3. **Runner recomputes proof; locked files stay byte-identical.** The one real fork. Codex proposed a shared internal `{ changelog, proof }` pipeline holding only public signatures stable. Ruled for Claude's shape: the approved planning Decision says the two files' *internals* stay byte-identical — an operator-locked term, not an implementation detail, so adopting Codex's reading silently would amend the plan without the operator. On the merits the lock also holds: proof recomputation is deterministic for all three new modes (refs and file lists resolve identically on both calls); drift is possible only in the two working-tree modes, where a workspace mutating mid-run already invalidates the deliverable itself — `atomicWrite` re-runs the entire pipeline internally today (`atomic-write.ts:19`). The accepted tradeoff (Codex's own named fallback) is documented as a one-line caveat in the log docs: for working-tree modes, the logged proof set is re-observed at log time and can differ from the guarded set if the workspace changed mid-run.
4. **Runner filename `run-changelog.ts`; log on successful runs only.** Claude's stances, unopposed: Codex took no filename position, and Codex's rebuttal explicitly endorsed stamping only completed executions. Operator lock #7's "every run" is read as every completed run; a halted run throws and writes nothing.

## Ordered Execution Structure

Interfaces first, mechanical steps last.

### Workstream 1 — Contract (`lib/types.ts` + `data/handoff.schema.json`)

- [x] Extend `ProofSource` (`types.ts:18`) with the three decided variants: `{ type: 'committed-range'; pre_ref: string; post_ref?: string }`, `{ type: 'attested-file-list'; files: string[]; lookback_commits?: number }`, `{ type: 'trusted-claim-set'; files: string[] }`.
- [x] Add `type EvidenceTier = 'working-tree' | 'git-verified-range' | 'attested-list' | 'trusted-claim-set'` and `evidenceTier: EvidenceTier` on `ProofResult` (`types.ts:37`). Additive: `assertClaimsSourced` and `applyAndCheckLinks` read only `changedFiles`/`workspaceRoot`.
- [x] `parseInputs`: replace the two-arm ternary (`types.ts:124`) with an exhaustive per-type mapping (a `never` exhaustiveness check, no runtime default arm — schema rejects unknown types); normalize every file array via `normalizeRepoPath`; default `post_ref → 'HEAD'`, `lookback_commits → 50`.
- [x] `parseHandoff`: default `outputs.log_path → '.spec/broadcasting/logs/client-changelog/run.json'` in the outputs normalization (`types.ts:95`); normalized `ChangelogOutputs.log_path: string` required, validated shape stays optional.
- [x] Schema: three additive `oneOf` branches, `additionalProperties: false`, matching existing branch style; `pre_ref` required `minLength: 1`; `post_ref` optional string; `lookback_commits` optional integer `minimum: 1`; both `files` arrays `minItems: 1`; `$schema` const stays `handoff-v1`; existing branches untouched.

### Workstream 2 — Reconcile dispatch (`reconcile.ts` + `lib/halt-codes.ts`)

- [x] `halt-codes.ts`: add `gitRefInvalid: 'GIT_REF_INVALID'`, `committedRangeEmpty: 'COMMITTED_RANGE_EMPTY'`, `attestedFileNotInLookback: 'ATTESTED_FILE_NOT_IN_LOOKBACK'`, `notGitWorkspace: 'NOT_GIT_WORKSPACE'`; existing codes untouched.
- [x] Move the unconditional `observeChangedFiles` call (`reconcile.ts:10`) inside the two existing branches — behavior-preserving (same call, same point relative to their checks); pinned by `PROVIDED_FILE_LIST_UNCHANGED_FAIL` (`test/run-fixtures.ts:200`). Existing branches return tier `'working-tree'` and change nothing else.
- [x] Git gate for both git-backed modes: `if (!isGitWorkspace(workspaceRoot)) throw new ChangelogHalt(haltCodes.notGitWorkspace, workspaceRoot)`.
- [x] `committed-range`: validate each endpoint with `git -C <root> rev-parse --verify --quiet <ref>^{commit}` (halt `GIT_REF_INVALID` naming the ref); observe via `git -C <root> diff <pre_ref> <post_ref> --name-only`; halt `COMMITTED_RANGE_EMPTY` on empty output; no working-tree consult, no existence checks (deletions are legitimate range content); return `uniqueSorted` repo paths, tier `'git-verified-range'`.
- [x] `attested-file-list`: existence per file reusing `CLAIMED_FILE_MISSING` (same loop shape as `reconcile.ts:16`); lookback membership via one `git -C <root> log -n <lookback_commits> --name-only --pretty=format:` collected into a `Set`; halt `ATTESTED_FILE_NOT_IN_LOOKBACK` naming the file; never degrade to existence-only; tier `'attested-list'`.
- [x] `trusted-claim-set`: existence floor only (`CLAIMED_FILE_MISSING`), `uniqueSorted` dedupe, tier `'trusted-claim-set'`; never reads `change_narrative`.

### Workstream 3 — Runner + execution log (new `scripts/run-changelog.ts`)

- [x] Export `runChangelog(handoff): ExecutionLog`: call `reconcileProof(handoff)` for proof + tier; dispatch `handoff.inputs.mode` to `runDryRun` or `atomicWrite`; write the typed log JSON to `log_path` resolved against `workspace_root` (same `join` convention as `defaultOutputPath`, `preflight.ts:20`); return the log object. CLI footer via `if (import.meta.main)` mirroring sibling scripts.
- [x] Log fields: `proof_source_type`, `evidence_tier`, `proof_files`, `mode`, and for write runs the `WriteResult` fields (`written`, `output_path`, `reason`, `renderer_content_hash`). Plain `mkdirSync` + `writeFileSync`; the atomic temp-rename dance stays exclusive to `atomicWrite`.
- [x] Halt semantics: log written only after the pipeline succeeds; halted runs throw `ChangelogHalt` unchanged and write no log.
- [x] Verify zero hunks in `run-dry-run.ts` and `atomic-write.ts` via `git --no-pager diff`.

### Workstream 4 — Docs

- [x] `gather-change-proof.md`: per-mode contract with the four-tier ranking; commit-count lookback's merge-topology and rename caveats; git-required halt for both git-backed modes.
- [x] `SKILL.md`: inputs rows, narrative-lane note for `trusted-claim-set`, validation checklist rows, log step.
- [x] `kit/quickref.md`: example handoffs per new mode plus the now-real log file.
- [x] Log docs carry the accepted working-tree drift caveat from Judge Synthesis §3.

### Workstream 5 — Tests (`test/run-fixtures.ts`)

- [x] Add `commit(root, message)` helper beside `workspace`/`change` (`run-fixtures.ts:25`); fixture workspaces already `git init` + base-commit, so ranges come free.
- [x] Committed-range: pass, bad-ref halt, empty-range halt, mixed-state-ignored (dirty tree ignored under range proof), deleted-file-in-range, rename case.
- [x] Attested-list: pass, missing-file halt, lookback-miss halt, non-git halt.
- [x] Trusted-claim-set: pass, phantom-path halt.
- [x] Per-mode evidence-tier assertion via `runChangelog`'s returned log.
- [x] Bad-ref halt fixture runs on Windows (pins `^{commit}` peel through `execFileSync` argv).

## Regression Checklist

- [x] `PROVIDED_FILE_LIST_UNCHANGED_FAIL`, `UNSOURCED_CLAIM_FAIL`, link-check, humanizer, `UNPUBLISHED_DEPLOY_GATE_OUTPUT` (atomic no-op), `OUTPUT_PATH_REJECTED_BY_SCHEMA`, and dry-run no-write fixtures all pass unchanged.
- [x] `git-workspace` and `provided-file-list` outputs byte-identical; `git-workspace` remains the default proof source.
- [x] `NO_CHANGED_FILES`, `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED`, `UNSOURCED_CLAIM` behavior for existing modes exact.
- [x] No evidence-tier text in any rendered changelog markdown.
- [x] `bun run test:cast-draft-changelog` and `bun run hooks:typecheck` green.

## Risks

1. **Working-tree log drift (accepted).** For `git-workspace`/`provided-file-list`, the runner's proof observation can differ from the pipeline's internal one if the workspace mutates mid-run — pre-existing property (`atomicWrite` re-runs the pipeline today), documented in the log docs, deterministic for all three new modes.
2. **Lookback misses renames and merge topology.** `git log --name-only` reports historical names; inherent to the operator-locked commit-count design; docs workstream names both cases.
3. **`parseInputs` exhaustiveness.** The replacement mapping must cover the five-variant union with a `never` check; the current ternary silently coerces unknowns to `git-workspace`.
4. **Fork E reopening pressure.** If execution surfaces a hard blocker to the byte-identical lock, halt and surface it to the operator as a plan amendment; do not modify the locked files.

## Rollout Notes

Additive contract; no migration. Existing handoffs validate and behave identically. The log directory `.spec/broadcasting/logs/client-changelog/` is created on first successful run.

## Review Addendum

None yet — populated by the check phase.

## Done Means

All five workstreams landed; both locked files show zero diff hunks; full fixture suite and typecheck green; docs describe the same contract the code enforces; operator approves `C-ready`.

## Grounding Anchors

- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`
- `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`
- `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`
- `.claude/skills/cast-draft-changelog/scripts/preflight.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json`
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`
- `package.json`

## Doc/Code Tensions

- Planning brief said `log_path` defaults "in `parseInputs`"; the live boundary places `outputs` normalization in `parseHandoff` (`types.ts:95`). Both consultants converged; resolved as vocabulary correction — the default lives in `parseHandoff`'s outputs normalization, satisfying the lock's single-boundary intent. *(settled)*
- Planning residual risk "run-delta-scan.ts diff invocation unverified" closed: `execFileSync('git', ['diff', pre, post, '--name-only'])` confirmed live at `run-delta-scan.ts:89`. *(confirmed)*

## Addendum Log

- 2026-07-06: Scaffold created at issue import.
- 2026-07-06: Implementation synthesis — both positions and rebuttals judged; shared-pipeline fork ruled for the runner-recompute shape honoring the Fork E byte-identical lock; `log_path` boundary correction and `isGitWorkspace` reuse settled; runner named `run-changelog.ts`; log-on-success-only semantics fixed.
- 2026-07-06: [deviation] Execution: the plan wrote the new `ProofSource` variants with optional `post_ref?`/`lookback_commits?` while also placing their defaults in `parseInputs`; implemented as a split mirroring the settled `mode`/`log_path` pattern — internal `ValidatedProofSource` keeps the fields optional, public normalized `ProofSource` requires them, so no consumer re-defaults downstream. Exhaustiveness enforced via `satisfies never` after full-switch dispatch in both `parseProofSource` and `reconcileProof`.
- 2026-07-06: QA reviewer pass — contract, locks, and conventions verified; 32/32 fixtures green; findings were verification-hygiene only. Post-QA repairs: added `SCHEMA_DEFAULTS_NORMALIZED` + `SCHEMA_REJECTS_UNKNOWN_PROOF_TYPE` fixtures routing raw handoffs through `parseHandoff` (closes the untested-defaults gap; suite now 34/34); reference-index rows for `run-changelog.ts` and the five-variant schema added per the grounding-index maintenance rule (host convention, outside the plan's scope list). Note for check phase: `hooks:typecheck` does not cover `.claude/skills/`; real type verification ran via `tsconfig.skills.json` (zero cast-draft-changelog errors).
