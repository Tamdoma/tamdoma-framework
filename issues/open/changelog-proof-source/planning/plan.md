# Planning Brief

Seed: `issues/open/changelog-proof-source.md`
Issue root: `issues/open/changelog-proof-source/`

## User Intent Snapshot

- Requested change: Broaden `cast-draft-changelog`'s proof-source contract so a validated changelog can be generated from any trustworthy source of truth — the working tree, a committed git range, an operator-attested file list, or an operator-supplied claim set — not only from an uncommitted working tree. *(settled)*
- Outcome sought: An operator whose changes are already committed can run the skill without a manual out-of-band workaround, while the anti-fabrication guarantee (every claim traces to the selected proof set) still holds at a known, recorded evidence tier. *(settled)*
- Why this matters now: In the triggering session the proof gate rejected an operator-supplied file list because the committed paths were absent from the working-tree change set (`CLAIMED_FILE_UNCHANGED`), forcing a hand-built bypass of the skill's own gate. *(settled)*
- Constraints and exclusions: Render, link-check, humanizer validation, and atomic-write stages stay untouched; existing `git-workspace` and `provided-file-list` behavior stays byte-identical and remains the default; anti-fabrication must not silently weaken — where verification is weaker by design, the run must say so. *(settled)*
- Decision trigger: Met — both consultants debated the mode semantics through one full rebuttal round plus an operator-requested second round; this synthesis names the final contract. Awaiting operator approval to advance to implementation planning.

## Scope

- `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — three additive `proof_source` oneOf branches; `$schema` stays `handoff-v1`. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts` — extend `ProofSource` union, add `EvidenceTier`, extend `ProofResult`, extend `parseInputs` normalization and defaults. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts` — mode dispatch plus new observation helpers (committed-range diff, lookback membership, claim-set existence floor). *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts` — four additive halt codes. *(settled)*
- New thin top-level runner + typed execution-log writer at the script layer (exact filename settled in implementation planning); `atomic-write.ts` itself stays byte-identical. *(settled — both consultants verified no log writer exists today)*
- `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md` — per-mode contract with evidence-tier ranking. *(settled)*
- `.claude/skills/cast-draft-changelog/SKILL.md` and `.claude/skills/cast-draft-changelog/kit/quickref.md` — inputs, validation checklist rows, log documentation. *(settled)*
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` (registered as `test:cast-draft-changelog` in `package.json`) — per-mode fixtures plus regressions. *(settled; verified during the rebuttal round)*

## Non-Goals

- No changes to `render-changelog.ts`, `link-check.ts`, `humanizer-wrapper.ts`, `atomic-write.ts`, or `preflight.ts` beyond accepting the richer `ProofResult` object where proof is already passed today.
- No behavior change of any kind to the existing `git-workspace` and `provided-file-list` modes (operator-locked: byte-identical; `git-workspace` remains the default).
- No evidence-tier text in the client-facing changelog markdown — the tier lives in the execution log only (operator-locked).
- No `since_ref` / date-based lookback variant for attested mode (rejected in debate: turns attestation into a second range mode; commit-count satisfies operator lock #6).
- No narrative parsing inside `reconcile.ts` — `renderChangelog` stays the only narrative parser.
- No project-specific remediation for the triggering session.
- No weakening of `UNSOURCED_CLAIM` enforcement in `assertClaimsSourced`.

## Operator-Locked Decisions (grill round 1)

1. **All three new proof modes are in scope**: committed-range, attested file list, and direct claim set.
2. **Committed-range input shape**: two explicit endpoints (pre/post refs), with "post" defaulting to the latest commit; matches the framework's existing `git diff <pre> <post> --name-only` delta-scan pattern.
3. **Attested-list verification**: each listed file must exist AND appear in recent committed history (bounded lookback).
4. **Mixed state under committed-range proof**: the proof set is the range only; concurrent uncommitted edits are ignored.
5. **Existing strict `provided-file-list` mode stays byte-identical**; new modes are separately named types.
6. **Lookback window is operator-settable with a sane default** (last 50 commits) when unspecified.
7. **Evidence tier is stamped in the execution log** for every run; not in the client deliverable.
8. **Claim-set mode keeps the existence floor**: claimed source files must exist on disk or the run halts.

## Deliverables

- Expanded `ProofSource` union + schema + reconcile implementation for the three new modes, per the Decision contract below.
- Four new halt codes and their enforcement.
- A typed execution-log writer (new, the log does not exist today) stamping proof mode + evidence tier for every run.
- Updated `gather-change-proof.md`, `SKILL.md`, and `kit/quickref.md` consistent with the implementation.
- Test coverage for each new proof mode (pass and halt paths) plus byte-identical regressions, wired into `bun run test:cast-draft-changelog`.

## Inputs Reviewed

- Seed report `issues/open/changelog-proof-source.md`.
- Live reads: `reconcile.ts`, `lib/types.ts`, `lib/halt-codes.ts`, `data/handoff.schema.json`, `SKILL.md`, `subroutines/prep/gather-change-proof.md`, `run-dry-run.ts`, `atomic-write.ts`, `kit/quickref.md` (via consultant citations), `test/run-fixtures.ts`, `package.json`.
- `.claude/docs/reference-index.md` (partial), `.claude/docs/llm-context.md`.
- Operator grill answers, 2026-07-06 (eight locked decisions).
- Both consultant positions and both rebuttal addendums, including the operator-requested round-2 exchange.

## Findings

- `reconcileProof` has exactly two modes; `provided-file-list` narrows against `observeChangedFiles` (working-tree status + unstaged diff) and halts `CLAIMED_FILE_UNCHANGED` for any clean path — the seed's symptom is confirmed at `reconcile.ts:18`. *(settled)*
- `observeChangedFiles` reads `git status --porcelain --untracked-files=all` plus `git diff --name-only`; nothing consults committed history. *(settled)*
- Downstream is proof-mode-agnostic: `assertClaimsSourced` and link checking consume only the normalized `ProofResult`; new modes plug in without touching later pipeline stages. *(settled — verified by both consultants independently)*
- **The execution log the docs promise does not exist in code**: `outputs.log_path` appears in `handoff.schema.json`, `lib/types.ts:34`, and the `kit/quickref.md` example, but `runDryRun` returns only `RenderedChangelog` and `atomicWrite` writes only the markdown deliverable. Operator lock #7 requires creating the writer, not extending one. *(settled — surfaced by Codex, verified live by Claude)*
- The handoff vocabulary is snake_case throughout (`workspace_root`, `proof_source`, `change_narrative`, `log_path`); new fields must match. *(settled)*
- The framework already has a committed-range diff pattern: `admin-factory-update/scripts/run-delta-scan.ts` uses `git diff <pre> <post> --name-only`. *(settled per reference-index description; the script file itself was never opened — carried as residual risk)*
- Halt taxonomy in `lib/halt-codes.ts` is a small const map of condition-specific codes; new codes are additive. *(settled)*
- The regression fixture `PROVIDED_FILE_LIST_UNCHANGED_FAIL` pins the strict mode's clean-path rejection at `test/run-fixtures.ts:200`; it must remain intact. *(settled)*

## Decision

Both consultants converged on the architecture: all changes stay in the proof layer, every mode produces the same normalized `ProofResult`, and downstream stages are untouched. The debate resolved every fork; the contract below is final.

**Handoff contract (schema + types, snake_case):**

```ts
type ProofSource =
  | { type: 'git-workspace' }                                              // unchanged
  | { type: 'provided-file-list'; files: string[] }                        // unchanged, byte-identical
  | { type: 'committed-range'; pre_ref: string; post_ref?: string }        // post_ref defaults to HEAD in parseInputs
  | { type: 'attested-file-list'; files: string[]; lookback_commits?: number }  // defaults to 50 in parseInputs
  | { type: 'trusted-claim-set'; files: string[] };                        // flat union of claimed source files

type EvidenceTier = 'working-tree' | 'git-verified-range' | 'attested-list' | 'trusted-claim-set';

interface ProofResult { workspaceRoot: string; changedFiles: string[]; evidenceTier: EvidenceTier; }
```

**Verification semantics per mode:**

- `committed-range`: validate both endpoints resolve to commits (`git rev-parse --verify`-class check) before diffing; observe via `git diff <pre_ref> <post_ref> --name-only`; never consult the working tree (operator lock #4); no on-disk existence check (ranges legitimately contain deletions); halt `GIT_REF_INVALID` on a bad endpoint, `COMMITTED_RANGE_EMPTY` on an empty diff, `NOT_GIT_WORKSPACE` on a non-git root.
- `attested-file-list`: each file must exist on disk (reuse `CLAIMED_FILE_MISSING`) AND appear in committed history within the last `lookback_commits` commits — strictly committed history, no working-tree union (operator lock #3, settled in debate); halt `ATTESTED_FILE_NOT_IN_LOOKBACK` on a history miss, `NOT_GIT_WORKSPACE` on a non-git root. Never degrade to existence-only.
- `trusted-claim-set`: existence floor only (reuse `CLAIMED_FILE_MISSING`, operator lock #8); `changedFiles` is the normalized, deduplicated `files` array. Reconcile never parses `change_narrative`; the mode verifies file existence and source-membership, never the truth of operator prose.
- Both new git-backed modes are git-required: they halt (never silently degrade) on non-git workspaces, and a fixture pins the `NOT_GIT_WORKSPACE` halt for each.

**Halt codes (additive in `halt-codes.ts`):** `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, `ATTESTED_FILE_NOT_IN_LOOKBACK`, `NOT_GIT_WORKSPACE`. Existing codes and their behavior for existing modes stay exact.

**Execution log (new writer):** a thin top-level runner at the script layer composes the existing dry-run/write functions and writes a typed JSON log for every run — `atomic-write.ts` and `run-dry-run.ts` internals stay byte-identical, existing call sites keep working. The log records at minimum: `proof_source.type`, `evidence_tier` (both fields — the mode discriminator and the strength label), the proof file list, run mode (dry-run vs write), and output path/write result when applicable. `log_path` defaults in `parseInputs` (the single normalization boundary) to `.spec/broadcasting/logs/client-changelog/run.json` when the handoff omits it, making "every run logs its tier" literally true. No tier text in the client deliverable.

**Fork resolutions (judge rationale):**

- *Field naming (Fork A)* — **Codex**: snake_case `pre_ref`/`post_ref`/`lookback_commits` match the existing handoff vocabulary. Claude conceded.
- *Claim-set payload (Fork B)* — **Claude**: flat `files: string[]`. Codex's nested `claims: [{ source_files }]` is flattened on reconcile's first line, validated per-claim never, and read by no consumer; the flat shape matches the sibling `provided-file-list` payload and states honestly what the mode verifies. The "claim set" vocabulary lives in the mode name and docs. Tradeoff accepted: the handoff does not record per-claim grouping — nothing consumes it.
- *Halt taxonomy (Fork C)* — **Merged**: Codex's three condition-specific names plus Claude's `NOT_GIT_WORKSPACE` as a distinct fourth class (a non-git root and a lookback miss demand different operator repairs), under Codex's rider that both git-backed modes document the git requirement and pin the halt in fixtures.
- *Lookback expression (Fork D)* — **Codex**: `lookback_commits?: number` only, default 50. Claude's `since_ref` variant rejected as YAGNI; the branch-history imprecision of commit-count windows is documented in `gather-change-proof.md` instead.
- *Evidence tier + log (Fork E)* — **Merged**: Codex's discovery that no log writer exists, and Codex's strength-vocabulary tier labels logged alongside the mode discriminator; Claude's placement refinements (thin top-level runner rather than touching `atomic-write.ts`; `log_path` default in `parseInputs` rather than in the writer).

## Detailed Checklist

Workstream 1 — contract (schema + types):
- [ ] `handoff.schema.json`: add `committed-range`, `attested-file-list`, `trusted-claim-set` oneOf branches with snake_case fields; `$schema` stays `handoff-v1`; existing two branches untouched.
- [ ] `types.ts`: extend `ProofSource`; add `EvidenceTier`; add `evidenceTier` to `ProofResult`; keep all types strict.
- [ ] `parseInputs`: normalize paths for all new file arrays; default `post_ref → 'HEAD'`, `lookback_commits → 50`, `log_path → '.spec/broadcasting/logs/client-changelog/run.json'`.

Workstream 2 — reconcile dispatch:
- [ ] `observeCommittedRangeFiles(root, preRef, postRef)` via `git diff --name-only`; endpoint validation first; unique sorted output.
- [ ] Lookback membership check over the last `lookback_commits` commits via `git log --name-only`; committed history only.
- [ ] Claim-set branch: existence floor, dedupe, return flat set.
- [ ] Every branch returns the correct `evidenceTier`; existing two branches return `'working-tree'` with no other behavior change.
- [ ] `halt-codes.ts`: add `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, `ATTESTED_FILE_NOT_IN_LOOKBACK`, `NOT_GIT_WORKSPACE`.

Workstream 3 — execution log:
- [ ] New thin top-level runner composing preflight→dry-run→(write) plus typed log write; `atomic-write.ts` and `run-dry-run.ts` internals unchanged.
- [ ] Log fields: `proof_source.type`, `evidence_tier`, proof files, run mode, output path/write result when applicable.
- [ ] Confirm no evidence-tier text lands in the changelog markdown.

Workstream 4 — docs:
- [ ] `gather-change-proof.md`: per-mode contract with tier ranking; document commit-count lookback's branch-history caveat; document that both git-backed modes halt on non-git roots.
- [ ] `SKILL.md`: inputs, narrative-lane note for `trusted-claim-set`, validation checklist rows, log step.
- [ ] `kit/quickref.md`: updated example handoffs including new modes and the now-real log.

Workstream 5 — tests (in `test/run-fixtures.ts`):
- [ ] Committed-range: pass, bad-ref halt, empty-range halt, mixed-state-ignored, deleted-file-in-range, rename case.
- [ ] Attested-list: pass, missing-file halt, lookback-miss halt, non-git halt.
- [ ] Trusted-claim-set: pass, phantom-path halt.
- [ ] Log: evidence-tier assertion per mode.
- [ ] Regression: `PROVIDED_FILE_LIST_UNCHANGED_FAIL`, `UNSOURCED_CLAIM_FAIL`, link-check, humanizer, atomic-write expectations all unchanged; `git-workspace` and `provided-file-list` outputs byte-identical.
- [ ] `bun run test:cast-draft-changelog` green.

Preservation constraints:
- [ ] `NO_CHANGED_FILES`, `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED`, `UNSOURCED_CLAIM` behavior for existing modes stays exact.
- [ ] `git-workspace` remains the default proof source.

## Acceptance Criteria

- A changelog can be generated with a clean working tree via committed-range proof, without out-of-band workarounds.
- An attested file list passes when every file exists and appears within the configured lookback; halts otherwise; halts on non-git roots.
- A claim-set run passes with existing source files and halts on phantom paths.
- Every claim's source files still trace to the selected proof set; unsourced claims still halt (`UNSOURCED_CLAIM`).
- Existing `git-workspace` and `provided-file-list` behavior is byte-identical and `git-workspace` remains the default.
- Every run writes an execution log naming both its proof mode and its evidence tier; the client deliverable carries no tier text.
- Schema, docs, and implementation describe the same expanded contract; `bun run test:cast-draft-changelog` passes.

## Residual Risks

- `admin-factory-update/scripts/run-delta-scan.ts` was cited from the reference index but never opened; implementation planning should confirm the diff invocation shape before reusing the pattern. *(unverified-against-live-surface)*
- Commit-count lookback windows are imprecise across merge topologies (first-parent walks may miss freshly merged file lists); accepted by design, mitigated in docs. Check phase should verify the documented caveat exists.
- The new runner's exact filename and CLI shape were deliberately left to implementation planning; the binding constraints are: `atomic-write.ts`/`run-dry-run.ts` byte-identical, log written for every run, `log_path` defaulted in `parseInputs`.
- Tier legibility drift ("just use trusted mode") is a social risk; the log stamp plus the tier ranking in `gather-change-proof.md` are the mitigations.

## Done Means

Planning is synthesized into this single decision brief fixing the exact handoff shapes, verification semantics, halt codes, log contract, and touched surfaces for the three new proof modes; the operator approves advancing to implementation planning.

## Grounding Anchors

- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`
- `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`
- `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json`
- `.claude/skills/cast-draft-changelog/SKILL.md`
- `.claude/skills/cast-draft-changelog/kit/quickref.md`
- `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`
- `package.json`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- `gather-change-proof.md` rule 3 ("reject listed paths that are not changed") matches `reconcile.ts:18` exactly; the defect is the contract itself, as the seed asserts. *(confirmed)*
- The execution log the docs promise does not exist in code: `outputs.log_path` appears in `handoff.schema.json`, `lib/types.ts:34`, and the `kit/quickref.md` example, but no script writes a log — `atomic-write.ts` emits its `WriteResult` to stdout only. Resolved by this synthesis: the plan adds the typed log writer, closing the gap in the code's favor of the documented promise. *(diverged → resolved by Decision)*

## Addendum Log

- 2026-07-06: Issue imported from seed `issues/open/changelog-proof-source.md`; planning brief seeded.
- 2026-07-06: Planning grill round 1 — two category batches answered; eight operator decisions locked into the brief.
- 2026-07-06: Rebuttal round — execution-log writer gap and test surface verified against live code; Doc/Code Tensions and scope tags updated.
- 2026-07-06: Round-2 rebuttal exchange at operator request; field naming, lookback shape, attested semantics, and tier labels converged.
- 2026-07-06: Planning synthesis — all five forks resolved; decision contract finalized; awaiting operator approval to advance.
