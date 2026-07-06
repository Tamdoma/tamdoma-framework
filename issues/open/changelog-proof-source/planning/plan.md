# Planning Brief

Seed: `issues/open/changelog-proof-source.md`
Issue root: `issues/open/changelog-proof-source/`

## User Intent Snapshot

- Requested change: Broaden `cast-draft-changelog`'s proof-source contract so a validated changelog can be generated from any trustworthy source of truth — the working tree, a committed git range, an operator-attested file list, or an operator-supplied claim set — not only from an uncommitted working tree. *(settled)*
- Outcome sought: An operator whose changes are already committed can run the skill without a manual out-of-band workaround, while the anti-fabrication guarantee (every claim traces to the selected proof set) still holds at a known, recorded evidence tier. *(settled)*
- Why this matters now: In the triggering session the proof gate rejected an operator-supplied file list because the committed paths were absent from the working-tree change set (`CLAIMED_FILE_UNCHANGED`), forcing a hand-built bypass of the skill's own gate. *(settled)*
- Constraints and exclusions: Render, link-check, humanizer validation, and atomic-write stages stay untouched; existing `git-workspace` and `provided-file-list` behavior stays byte-identical and remains the default; anti-fabrication must not silently weaken — where verification is weaker by design, the run must say so. *(settled)*
- Decision trigger: Planning is done when both consultants have debated the mode semantics below, synthesis names the final contract for all three new modes, and the operator approves advancing to implementation planning.

## Scope

- `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — extend the `proof_source` oneOf with the three new mode shapes. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts` — extend the `ProofSource` union and `parseInputs` normalization. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts` — mode dispatch for the new proof sources; new observation helpers for committed-range and history-lookback checks. *(settled)*
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts` — halt codes for new failure classes (bad ref, empty range, file absent from lookback window). *(settled)*
- `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md` — documented change-proof contract updated to enumerate all modes and their evidence tiers. *(settled)*
- `.claude/skills/cast-draft-changelog/SKILL.md` — input documentation and validation checklist rows touching proof. *(settled)*
- Execution-log write path — stamp the evidence tier of the run's proof mode. *(settled; small addition at the log step, outside the excluded pipeline stages)*
- Skill test surface: `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`, registered as `test:cast-draft-changelog` in `package.json`. *(settled; verified during the rebuttal round)*

## Non-Goals

- No changes to `render-changelog.ts`, `link-check.ts`, `humanizer-wrapper.ts`, `atomic-write.ts`, or `preflight.ts` beyond what proof-mode plumbing strictly requires.
- No behavior change of any kind to the existing `git-workspace` and `provided-file-list` modes (operator-locked: byte-identical).
- No evidence-tier text in the client-facing changelog markdown itself — the tier lives in the execution log only (operator-locked).
- No project-specific remediation for the triggering session.
- No weakening of `UNSOURCED_CLAIM` enforcement in `assertClaimsSourced`.

## Operator-Locked Decisions (grill round 1)

1. **All three new proof modes are in scope**: committed-range, attested file list, and direct claim set.
2. **Committed-range input shape**: two explicit endpoints (pre/post refs), with "post" defaulting to the latest commit; matches the framework's existing `git diff <pre> <post> --name-only` delta-scan pattern.
3. **Attested-list verification**: each listed file must exist AND appear in recent committed history (bounded lookback).
4. **Mixed state under committed-range proof**: the proof set is the range only; concurrent uncommitted edits are ignored.
5. **Existing strict `provided-file-list` mode stays byte-identical**; new modes are separately named types.
6. **Lookback window is operator-settable with a sane default** (e.g., last 50 commits) when unspecified.
7. **Evidence tier is stamped in the execution log** for every run (git-verified range / attested list / trusted claim set / working-tree); not in the client deliverable.
8. **Claim-set mode keeps the existence floor**: claimed source files must exist on disk or the run halts.

## Deliverables

- Expanded `ProofSource` union + schema + reconcile implementation for the three new modes.
- New halt codes and their enforcement for the new failure classes.
- Evidence-tier stamp in the execution log.
- Updated `gather-change-proof.md` and `SKILL.md` documentation consistent with the implementation.
- Test coverage for each new proof mode (pass and halt paths) wired into `test:cast-draft-changelog`.

## Inputs Reviewed

- Seed report `issues/open/changelog-proof-source.md`.
- `reconcile.ts`, `lib/types.ts`, `lib/halt-codes.ts`, `data/handoff.schema.json`, `SKILL.md`, `subroutines/prep/gather-change-proof.md` (live reads).
- `.claude/docs/reference-index.md` (partial), `.claude/docs/llm-context.md`.
- Operator grill answers, 2026-07-06 (two category batches, eight locked decisions).

## Findings

- `reconcileProof` has exactly two modes; `provided-file-list` narrows against `observeChangedFiles` (working-tree status + unstaged diff) and halts `CLAIMED_FILE_UNCHANGED` for any clean path — the seed's symptom is confirmed at `reconcile.ts:18`. *(settled)*
- `observeChangedFiles` reads `git status --porcelain --untracked-files=all` plus `git diff --name-only`; nothing consults committed history. *(settled)*
- The framework already has a committed-range diff pattern: `admin-factory-update/scripts/run-delta-scan.ts` uses `git diff <pre> <post> --name-only`. *(settled per reference-index description; script itself unverified-against-live-surface)*
- Non-git workspaces already get existence-only behavior in `provided-file-list` (`reconcile.ts:18` guard) — an existence-tier check has precedent inside the same function. *(settled)*
- Downstream, `assertClaimsSourced` only needs `proof.changedFiles`; new modes that produce a file list plug in without touching later pipeline stages. *(settled)*
- Halt taxonomy lives in `lib/halt-codes.ts` as a small const map; new codes are additive. *(settled)*

## Decision Framing

Operator forks are resolved (see Operator-Locked Decisions). Remaining forks for the consultant round are mechanical/contractual, not operator-level:

- Fork A: Exact handoff field shapes for the three new modes (naming, required/optional fields, defaults encoding). *(open — consultants)*
- Fork B: How claim-set mode expresses claims in the handoff and how it derives `ProofResult.changedFiles` (union of claimed source files vs. a distinct claims payload). *(open — consultants)*
- Fork C: New halt-code names and exact halt semantics for bad ref, empty range, and lookback miss. *(open — consultants)*
- Fork D: How the lookback window is expressed (commit count vs. since-ref vs. both). *(open — consultants)*
- Fork E: Where the evidence-tier stamp lands in the execution log shape. *(open — consultants; log writer surface unverified-against-live-surface)*

## Detailed Checklist

- [ ] Consultants: resolve Forks A–E with exact field names, types, and halt semantics.
- [ ] Specify schema additions (`handoff.schema.json` oneOf branches) — additive, `$schema` stays `handoff-v1`.
- [ ] Specify `types.ts` `ProofSource` union changes and `parseInputs` normalization for each mode.
- [ ] Specify `reconcile.ts` dispatch: committed-range observation (`git diff <pre> <post> --name-only`), attested lookback check, claim-set existence floor.
- [ ] Specify new halt codes in `halt-codes.ts`.
- [ ] Specify evidence-tier stamp in the execution log write.
- [ ] Specify doc updates (`gather-change-proof.md` modes + tiers, `SKILL.md` inputs + validation checklist).
- [ ] Specify test additions per mode: pass path, halt path(s), and a regression run proving `git-workspace` and `provided-file-list` outputs are unchanged.
- [ ] Preservation: `NO_CHANGED_FILES`, `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED`, `UNSOURCED_CLAIM` behavior for existing modes stays exact.

## Acceptance Criteria

- A changelog can be generated with a clean working tree via committed-range proof, without out-of-band workarounds.
- An attested file list passes when every file exists and appears within the configured lookback; halts otherwise.
- A claim-set run passes with existing source files and halts on phantom paths.
- Every claim's source files still trace to the selected proof set; unsourced claims still halt (`UNSOURCED_CLAIM`).
- Existing `git-workspace` and `provided-file-list` behavior is byte-identical and `git-workspace` remains the default.
- Every run's execution log names its evidence tier.
- Schema, docs, and implementation describe the same expanded contract; `bun run test:cast-draft-changelog` passes.

## Done Means

Planning is synthesized into one decision brief fixing the exact handoff shapes, verification semantics, halt codes, and touched surfaces for the three new proof modes, and the operator approves advancing to implementation planning.

## Grounding Anchors

- `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`
- `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json`
- `.claude/skills/cast-draft-changelog/SKILL.md`
- `.claude/skills/cast-draft-changelog/subroutines/prep/gather-change-proof.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- `gather-change-proof.md` rule 3 ("reject listed paths that are not changed") matches `reconcile.ts:18` exactly; the defect is the contract itself, as the seed asserts. *(confirmed)*
- The execution log the docs promise does not exist in code: `outputs.log_path` appears in `handoff.schema.json`, `lib/types.ts:34`, and the `kit/quickref.md` example, but no script writes a log — `atomic-write.ts` emits its `WriteResult` to stdout only. Surfaced by Codex's independent position; confirmed against the live scripts during the rebuttal round. Operator lock #7 (tier stamped in the execution log) therefore requires creating the log writer, not extending one. *(diverged — docs/schema promise a log the code never writes)*

## Addendum Log

- 2026-07-06: Issue imported from seed `issues/open/changelog-proof-source.md`; planning brief seeded.
- 2026-07-06: Planning grill round 1 — two category batches answered; eight operator decisions locked into the brief.
- 2026-07-06: Rebuttal round — execution-log writer gap and test surface verified against live code; Doc/Code Tensions and scope tags updated.
