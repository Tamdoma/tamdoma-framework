# Implementation Brief

Seed: `issues/open/contract-artifact-resolution.md`
Planning: `issues/open/contract-artifact-resolution/planning/plan.md`

## Inherited Intent Snapshot

**Requested change**: Carry the locked planning decision into code — add a third `## Phase Contracts` artifact-cell state (typed logical/runtime tokens) inside `checkArtifactPair`, gated to `test-verify` rows and validated by shape alone, then rewrite the four image-slot-coverage blueprint rows into that state so `contracts:verify` is green on clean `main` without erasing the rows' provenance.

**Execution outcome sought**: `bun run contracts:verify` exits 0 and `bun run framework:verify` is green end-to-end on a clean checkout, the image-slot-coverage boundary stays honestly represented, and the new artifact-cell state is documented and regression-locked by fixtures.

**Why this implementation matters now**: The green gate is currently dishonest — it reds out on eight pre-existing, correctly-intended rows (2 cells × 4 blueprints) on clean `main`. This unblocks honest verification.

**Constraints and exclusions**: No free-text relaxation of the resolver; validation is shape-only (no subroutine cross-check); the new state is gated to `test-verify` rows only; preserve path-or-`-` behavior for every non-`test-verify` row that already conforms; preserve the authored provenance (collapsing to `-`/`-` is excluded); edit the four blueprint rows only in lockstep with the resolver, messages, and template note. Out of scope: the broadcast-skill change, any other in-flight issue, and adding `inputs`/`outputs_written` frontmatter to `image-coverage.md`.

**Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**: Implementation begins once the operator approves this brief to `I-ready`.

## Implementation Scope

A narrow resolver-and-fixture change that lands the locked grammar decision with no parallel artifact model. Five surfaces, edited in lockstep:

1. `checkArtifactPair` in `.claude/workflow/scripts/contracts-verify.ts` — two module-level regex constants plus one gated guard added to each of the two existing per-cell resolution checks, and three reworded message strings.
2. The authoring note at `.claude/workspaces/global/blueprints/_template.md:143` — document the third accepted state.
3. The four `test-verify` image-slot-coverage rows across the four declaring blueprints — rewrite the two artifact cells only.
4. `.claude/hooks/tests/test-contracts-verify.ts` — four new T-cases.
5. Verification: `bun run contracts:verify` and `bun run framework:verify`.

No parser change, no new column, no new call site, no new `CoverageFindingKind`, no change to the pairing check.

## Non-Goals

- No change to what `test-verify` verifies at runtime.
- No relaxation of path resolution for genuine path artifacts.
- No change to the binary for non-`test-verify` rows that already conform.
- No new `CoverageFindingKind`; no classifier enum; no subroutine-frontmatter cross-check.
- No new reject branch in the pairing check.
- No touching the broadcast-skill or any other in-flight issue.

## Deliverables

- Aligned `checkArtifactPair` accepting typed logical tokens on `test-verify` rows, shape-only, gated.
- Three reworded artifact-cell message strings naming the accepted states.
- Updated `_template.md:143` authoring note documenting the `test-verify`-only logical state.
- Four rewritten blueprint rows: source `handoff:fidelity_sources->approved_image_sources`, consumer `runtime:image-coverage-report`.
- Four new fixtures in `test-contracts-verify.ts`.
- Green `contracts:verify` and `framework:verify` on clean `main`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Fixture false-green / false-red (highest).** The two accept fixtures must be otherwise-fully-valid `test-verify` rows. `assertClean` asserts *zero* findings, and a `test-verify` row is cross-checked outside `checkArtifactPair`: `blocks_at_kind` must be `verification-phase` and the evidence path must start with `.claude/skills/test-verify/subroutines/verify/` (`.claude/workflow/scripts/contracts-verify.ts:228-230`). If the accept rows are not modeled on the existing T04 valid `test-verify` rows (`.claude/hooks/tests/test-contracts-verify.ts:195-197`), they red out on `enforced-by-mismatch` / `evidence-predicate-fail` and the failure is misattributed to the logical-token branch. Mitigation: model both accept rows on T04 exactly; reuse the evidence files `baseTree` already ships (`content-extraction-coverage.md` etc.). For the malformed-reject, use an obviously-bad token (space + uppercase) so it cannot accidentally satisfy the shape.
- **Row rewrite drops the arrow spaces.** The live source cell is `fidelity_sources -> approved_image_sources` with spaces around the arrow, and `normalizeReportPath` trims only the outer ends — it does not strip internal spaces (`.claude/workflow/scripts/contracts-verify.ts:253-255`). The locked source shape `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$` has no spaces, so the rewrite is a deliberate typed-token authoring step (`handoff:fidelity_sources->approved_image_sources`), not a mechanical `handoff:` prepend onto the existing prose. Verify each rewritten cell against the regex, not against the old text.
- **Prefix collision with a real path (low).** A pre-existing artifact cell literally beginning `handoff:`/`runtime:` could be reinterpreted — but only on a `test-verify` row, and repo paths don't contain `:`. Mitigation: a broad collision grep for any `handoff:`/`runtime:` artifact cell (not only the four new tokens) before and after, confirming the only matches are the four intended rows.
- **Message wording drift.** The three strings are independent literals; rewording two and forgetting the third leaves an inconsistent diagnostic surface. Treat the three edits as one atomic change; confirm a `-` still pairs only with a `-`.
- **Regex over/under-strictness.** `^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$` rejects a trailing/double hyphen and a leading digit; `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$` rejects a trailing `->` and a leading digit/underscore in any segment. Both are intentional escape-hatch insurance; the malformed-reject fixture documents the boundary so the strictness is a tested contract.

## Ordered Execution Structure

### Step 1 — Resolver predicates and gated guards (`.claude/workflow/scripts/contracts-verify.ts`)

- Add two module-level constants beside the existing compile-once tables (`CROSS_CHECK_MATRIX`, `CANONICAL_EVIDENCE`, lines 200-239):
  - `const LOGICAL_SOURCE_ARTIFACT = /^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$/;`
  - `const LOGICAL_CONSUMER_ARTIFACT = /^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$/;`
- Inside `checkArtifactPair`, after `source`/`consumer` are normalized (line 782), derive two row-gated booleans:
  - `const sourceLogical = row.enforced_by === 'test-verify' && LOGICAL_SOURCE_ARTIFACT.test(source);`
  - `const consumerLogical = row.enforced_by === 'test-verify' && LOGICAL_CONSUMER_ARTIFACT.test(consumer);`
- Append `&& !sourceLogical` to the source resolution guard (line 797) and `&& !consumerLogical` to the consumer resolution guard (line 800). This is the entire behavioral change: accepted logical tokens skip `pathExists` on gated rows; everything else still resolves on disk.
- Leave the `empty-artifact-cell` checks (788-792) and the `paired-artifact-mismatch` sentinel check (794) **byte-identical**. The pairing check fires only on `-` sentinel asymmetry, so a logical/logical pair and a path/logical pair are both non-sentinel and already pass — the mixed-pair allowance is by construction, with no new branch.
- **Style note (free call):** the two predicates are each used once. The host codebase supports both module-level constants used directly (the validation tables) and named predicate helpers (`isEnforcedBy`, `isBlocksAtKind`; inline `evidencePredicate` arrows). Using the regex constants directly in the gated booleans is the lowest-net-complexity expression and is recommended; wrapping them in `isLogicalSource`/`isLogicalConsumer` helpers is an equally host-faithful readability choice. Either is acceptable; do not add a classifier enum.

### Step 2 — Reword three message strings in lockstep (same file)

Reword so a malformed or out-of-gate token gets an honest diagnosis, naming the legal cell states (a repo path that resolves on disk; `-`; or, on a `test-verify` row only, a `handoff:`/`runtime:` shape-validated token):

- `paired-artifact-mismatch` (line 795): name the legal states — a `-` must pair with a `-`; otherwise both cells are non-empty values (a repo path, or on `test-verify` rows a `handoff:`/`runtime:` token).
- `unresolved-source-artifact` (line 798): e.g. "source_artifact must be a repo path, `-`, or a `test-verify` `handoff:` token; does not resolve: ${source}".
- `unresolved-consumer-artifact` (line 801): same shape, `runtime:` token.

Keep all three internally consistent (a `-` still pairs only with a `-`).

### Step 3 — Authoring note (`.claude/workspaces/global/blueprints/_template.md:143`)

- Extend the existing line-143 note to document the third accepted state without inviting free text: keep the `-` guidance; add that `test-verify` rows may name a `handoff:<snake_case_chain>` source and a `runtime:<kebab-name>` consumer, validated by shape only (a label, not a resolved path), and that this form is rejected on any non-`test-verify` row.
- No new subheading. The template's own five blocking rows are all `-`/`-` and stay untouched.

### Step 4 — Rewrite the four blueprint rows (lockstep, identical edit)

All four rows are byte-identical today, so the edit is the same four times — source cell → `handoff:fidelity_sources->approved_image_sources`, consumer cell → `runtime:image-coverage-report`, dropping the arrow spaces:

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1046` (PCC-LAND-027, `landing-image-slot-coverage`)
- `.claude/workspaces/website/blueprints/national-brand-website.md:1207` (PCC-NBW-033)
- `.claude/workspaces/website/blueprints/local-business-website.md:1128` (PCC-LBW-911)
- `.claude/workspaces/website/blueprints/ecommerce-website.md:1144` (PCC-ECOM-033)
- Leave `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, and `evidence` unchanged — only the two artifact cells change.

### Step 5 — Fixtures (`.claude/hooks/tests/test-contracts-verify.ts`)

Add four new T-cases via the existing `contracts()` helper (lines 81-103), continuing the T-numbering after the last case:

- **Accept — logical/logical**: a `test-verify` row, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`, a declared `blocks_at_target`, source `handoff:fidelity_sources->approved_image_sources`, consumer `runtime:image-coverage-report` → `assertClean` (zero findings).
- **Accept — mixed path/logical**: same valid row shape, source a real on-disk path (reuse an evidence file), consumer `runtime:image-coverage-report` → `assertClean`. Pins the by-construction mixed-pair allowance so a future pairing-check refactor cannot silently flip it to a rejection.
- **Reject — malformed token on a `test-verify` row**: source `handoff:Bad Token` (space + uppercase fails the shape) → `assertFinding(..., 'unresolved-source-artifact')`.
- **Reject — gate lock**: a logical token on a non-`test-verify` row (e.g. `enforced_by: handoff-schema`, consumer `runtime:image-coverage-report`) → `assertFinding(..., 'unresolved-consumer-artifact')`, proving the gate, not the shape, admits the token.

Model both accept rows on the T04 valid `test-verify` rows (lines 195-197) so they reach zero findings. Confirm T17-T20 (lines 289-311) still pass unchanged.

### Step 6 — Verify

- `bun run hooks:typecheck` clean.
- `bun run contracts:verify` exits 0.
- `bun run framework:verify` green end-to-end.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-10
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No findings. The implementation matches the plan, stays scoped to the contracted surfaces, and verification is green in the active worktree.

#### Fix Checklist

- [x] No required fixes identified.
  - [x] Resolver change is limited to the planned regex constants, `test-verify`-gated booleans, and existing resolution guards.
  - [x] Four logical-token fixtures pass, including mixed path/logical acceptance and non-`test-verify` gate-lock rejection.
  - [x] Four blueprint rows changed only the artifact cells, with old prose cells absent.
  - [x] Verification passed: `bun run hooks:typecheck`, focused contracts verifier fixtures, `bun run contracts:verify`, and `bun run framework:verify`.

## Regression Checklist

- [x] `bun run contracts:verify` exits 0 on clean `main`.
- [x] `bun run framework:verify` green end-to-end.
- [x] `bun run hooks:typecheck` clean.
- [x] T17-T20 pass unchanged; the four new fixtures pass.
- [x] No new finding kinds for any other blueprint row.
- [x] All existing conforming non-`test-verify` rows still pass unchanged (path-or-`-` behavior preserved).
- [x] `paired-artifact-mismatch` still fires on a half-filled `-`/named row.
- [x] Re-grep `image-slot-coverage` across `.claude/workspaces/` → exactly four rows changed, none missed.
- [x] Broad collision grep for any `handoff:`/`runtime:` artifact cell → only the four intended rows match.
- [x] Each rewritten source cell matches `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$` (arrow spaces dropped).

## Rollout Notes

Single-commit, lockstep change on `main`; no migration residue and no runtime behavior change. The five surfaces must land together — rewriting the four rows without the resolver guard keeps the gate red, and updating the resolver without the rows leaves the eight findings in place. Verify the full `framework:verify` gate before considering the issue execution-complete.

## Done Means

The resolver accepts typed logical tokens on `test-verify` rows by shape, gated; the three messages name the accepted states; the `_template.md:143` note documents the `test-verify`-only logical state; the four blueprint rows are rewritten with the arrow spaces dropped; four fixtures lock accept/reject/gate-lock/mixed-pair behavior; and both `contracts:verify` and `framework:verify` are green on clean `main` with no new finding kinds on any other row.

## Grounding Anchors

- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`

## Doc/Code Tensions

- **`checkArtifactPair` (lines 779-805) — confirmed.** Two per-cell resolution checks at 797/800 gate on `!sourceEmpty && !sourceSentinel` / `!consumerEmpty && !consumerSentinel`; appending `&& !sourceLogical` / `&& !consumerLogical` is the minimal insertion. Verified this pass.
- **`normalizeReportPath` (lines 253-255) — confirmed.** Trims outer ends, strips leading slashes, flips backslashes; does NOT strip internal spaces. This is why the row rewrite must drop the arrow spaces rather than prepend a prefix. Verified this pass.
- **`CROSS_CHECK_MATRIX['test-verify']` (lines 228-230) — confirmed.** Requires `blocks_at_kind: verification-phase` and evidence under `.claude/skills/test-verify/subroutines/verify/`; this is why the accept fixtures must be otherwise-fully-valid `test-verify` rows to reach zero findings. Verified this pass.
- **`paired-artifact-mismatch` (line 794-795) — confirmed.** Fires only on `-` sentinel asymmetry, so mixed path/logical pairs pass by construction with no new branch; only the message wording goes stale and is updated in lockstep.
- **`image-coverage.md` — confirmed (no machine-readable frontmatter).** The subroutine reads optional `approved_image_sources` and emits a coverage report through prose, not `inputs`/`outputs_written` metadata; shape-only validation keeps that frontmatter out of scope.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
- 2026-06-10: Implementation synthesis. Both consultant positions and both rebuttal addendums converged with no surviving fork. Rewrote this brief from scaffold into the execution contract: five-edit lockstep spine (resolver guards + three messages + template note + four rows + four fixtures), plus the two execution constraints Claude's position grounded (drop the arrow spaces on the row rewrite; build the accept fixtures as valid `test-verify` rows) and the broader `handoff:`/`runtime:` collision grep Claude preferred. Helpers-vs-inline recorded as a free style call (direct constants recommended). Resolver contracts re-confirmed against live `contracts-verify.ts` (797/800/794, 253-255, 228-230).
- 2026-06-10: Codex QA reviewer pass. Checked the implementation against the active plan, changed-file list, and regression checklist. Verified the resolver gate, mixed path/logical acceptance, four blueprint row rewrites, absence of parser/finding-kind/classifier/frontmatter drift, and green verification (`hooks:typecheck`, focused contracts fixture test, `contracts:verify`, `framework:verify`).
- 2026-06-10: Codex check-issue review. Checked by agent: Codex. Checker LLM: GPT-5. Re-reviewed the active worktree diff, grounding anchors, row/token counts, issue-folder state, and verification commands; no required fixes found, issue remains C-ready and merge-ready awaiting operator approval.
