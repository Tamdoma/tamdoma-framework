# Planning Brief

Seed: `issues/open/contract-artifact-resolution.md`

## User Intent Snapshot

**Requested change**: Make the four `test-verify` image-slot-coverage blocking rows expressible in the `## Phase Contracts` artifact-cell grammar so `contracts:verify` (and therefore `framework:verify`) is green on a clean `main`, without erasing the provenance those rows were authored to carry.

**Outcome sought**: `bun run contracts:verify` exits 0 on a clean checkout; the image-slot-coverage boundary stays honestly represented; the accepted artifact-cell states are documented and fixture-locked so the same class of row cannot silently regress.

**Why this matters now**: A reviewer reproduced eight identical findings on clean `main` (402825d7), unrelated to any in-flight change. The green gate is currently dishonest — it reds out on pre-existing, correctly-intended rows.

**Constraints and exclusions**: Systemic fix only, not a per-file patch. Do not relax the resolver to accept arbitrary free-text. Preserve path-or-`-` behavior for all non-`test-verify` rows that already conform. The authored provenance MUST be preserved (operator-confirmed) — collapsing the rows to `-`/`-` is excluded. The new artifact-cell state is gated to `test-verify` rows only and is validated by shape alone (no cross-check against subroutine declarations). Out of scope: the broadcast-skill change and any other in-flight issue.

**Decision trigger**: Resolved by the grill pass. Provenance must survive, so the direction is to extend the grammar with a third artifact-cell state for logical/runtime artifacts (not normalize to `-`/`-`). Validation is shape-only; applicability is `test-verify` rows only. What remains open for the consultant debate is the *design* of that state — its exact syntax, the resolver branch, how the four rows are rewritten, and the fixture shape.

## Scope

The systemic surface is the Phase Contracts artifact-cell grammar and its verifier resolution rule — specifically how `test-verify`-enforced boundaries express artifacts that are handoff fields or runtime-emitted deliverables rather than static repo paths.

In scope (extend-grammar direction, shape-only, `test-verify`-gated):
- `checkArtifactPair` in `.claude/workflow/scripts/contracts-verify.ts` — add a shape-validated third artifact-cell state, gated to `test-verify` rows.
- The authoring note in `.claude/workspaces/global/blueprints/_template.md` (line 143) — document the new accepted state.
- The four `test-verify` image-slot-coverage rows across all four declaring blueprints — rewrite into the new state in lockstep with the resolver.
- A fixture in `.claude/hooks/tests/test-contracts-verify.ts` covering the logical/runtime-artifact case.

Out of scope: editing the four rows as a one-off without the grammar change; runtime behavior of `test-verify`'s image-coverage subroutine (it already performs the real check — this issue only governs how the row is *declared*); adding `inputs`/`outputs_written` frontmatter to `image-coverage.md` (excluded by the shape-only validation choice).

## Non-Goals

- No change to what `test-verify` verifies at runtime.
- No relaxation of path resolution for genuine path artifacts.
- No change to the binary for non-`test-verify` rows that already conform.
- No touching the broadcast-skill or other in-flight issues.

## Deliverables

- A resolved grammar decision (extend vs normalize) recorded in `## Decision`.
- Aligned `checkArtifactPair`, `_template.md` authoring note, and the four blueprint rows.
- A `test-contracts-verify.ts` fixture exercising the chosen artifact-cell handling.
- Green `contracts:verify` and `framework:verify` on a clean `main`.

## Inputs Reviewed

- Seed report: `issues/open/contract-artifact-resolution.md` (imported 2026-06-08T22:55:42+02:00).
- `.claude/workflow/scripts/contracts-verify.ts` — resolver and cross-check matrix.
- `.claude/hooks/tests/test-contracts-verify.ts` — existing artifact-cell fixtures.
- The four declaring blueprints (advertising-landing-page, national-brand-website, local-business-website, ecommerce-website).
- `.claude/workspaces/global/blueprints/_template.md` — authoring note.
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — the enforcing subroutine.
- `.claude/docs/concepts.md` — Phase-Boundary Contract Coverage discipline.

## Findings

1. **The binary is real and narrow.** `checkArtifactPair` (contracts-verify.ts:779-805) admits a non-empty artifact cell in exactly two states: the literal `-` sentinel, or a repo-relative path that exists on disk (`pathExists`). Anything else fires `unresolved-source-artifact` / `unresolved-consumer-artifact`. Source and consumer must both be `-` or both be paths, else `paired-artifact-mismatch`.

2. **The four rows name logical/runtime artifacts.** Each declaring blueprint carries one `*-image-slot-coverage` blocking row with `source_artifact = fidelity_sources -> approved_image_sources` and `consumer_artifact = image coverage report`, `enforced_by = test-verify`. Neither cell is a path on disk → 2 findings × 4 blueprints = 8 findings, cascading red through `framework:verify`.

3. **The framework's own convention contradicts these four rows.** Every `test-verify` row in the test fixtures and elsewhere uses `-`/`-` (test-contracts-verify.ts:195-197). The four image-slot-coverage rows are the *only* `test-verify` rows that name artifacts. So "normalize to `-`/`-`" (option 2) is not an invented shortcut — it is the framework's existing norm for `test-verify` rows.

4. **The doc invites the divergence.** `_template.md:143` says use `-` "when the contract is not tied to a framework-owned artifact path," implying that when a row *is* tied to an artifact, the author should name it. The four rows followed that implication and named real-but-non-file artifacts. The doc and the resolver diverge precisely at logical/runtime artifacts.

5. **A cross-check landmine for option 1.** The seed suggests a new state could "cross-check against the `test-verify` subroutine's declared inputs/outputs." But `image-coverage.md` has no machine-readable `inputs`/`outputs_written` frontmatter — it is prose. A cross-check against declared inputs/outputs would require first *adding* that frontmatter to the subroutine(s), a real scope expansion. A purely structural validation (shape regex, no subroutine cross-reference) avoids that expansion — and the grill resolved on exactly that shape-only path, so this landmine is defused and `image-coverage.md` frontmatter stays out of scope.

## Decision Framing

### Fork A: Extend the grammar vs normalize to `-`/`-`

Resolved by the grill pass. The operator confirmed the authored provenance must be preserved, which excludes normalizing to `-`/`-`. The direction is to **extend the grammar** with a third artifact-cell state for logical/runtime artifacts (e.g. `handoff:<field>` / `runtime:<name>`, or a dedicated sentinel distinct from `-`), validated structurally rather than by path existence. The discarded alternative (collapse the four rows to `-`/`-`, matching the framework's existing `test-verify` convention) was rejected only because it loses the `fidelity_sources -> approved_image_sources` and report signal the operator wants kept.

### Sub-fork (validation strictness)

Resolved: **shape-only**. The resolver validates that the cell matches the new state's structural shape; it does not cross-check the value against the `test-verify` subroutine's declared inputs/outputs. This avoids adding `inputs`/`outputs_written` frontmatter to `image-coverage.md` (see Finding 5).

### Sub-fork (applicability)

Resolved: **`test-verify` rows only**. The new state is gated to `test-verify` boundaries — the only place the problem occurs today — keeping the verifier change and fixtures narrow.

## Detailed Checklist

### Workstream 1 — Grammar direction (resolved by grill)
- [x] Fork A resolved: extend the grammar (provenance must be preserved).
- [x] Validation strictness resolved: shape-only, no subroutine cross-check.
- [x] Applicability resolved: `test-verify` rows only.
- [ ] Consultants design the concrete new-state syntax and resolver branch and record it in synthesis.

### Workstream 2 — Align the resolver (implementation)
- [ ] Update `checkArtifactPair` in `.claude/workflow/scripts/contracts-verify.ts` per the decision.
- [ ] Preserve `empty-artifact-cell`, `paired-artifact-mismatch`, and path resolution for all existing conforming rows.

### Workstream 3 — Align authoring grammar (implementation)
- [ ] Update the `_template.md:143` authoring note to document the accepted artifact-cell states.
- [ ] Keep `_template.md`'s own rows valid under the updated rule.

### Workstream 4 — Align the four blueprint rows (implementation, lockstep)
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1046`
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md:1207`
- [ ] `.claude/workspaces/website/blueprints/local-business-website.md:1128`
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md:1144`

### Workstream 5 — Lock with fixtures and verify (implementation)
- [ ] Add a `test-contracts-verify.ts` fixture covering the new logical/runtime artifact-cell state (accept-case) plus a reject-case for a malformed cell.
- [ ] `bun run contracts:verify` exits 0.
- [ ] `bun run framework:verify` is green end-to-end.
- [ ] Confirm no new finding kinds appear for any other blueprint row.

## Acceptance Criteria

- `bun run contracts:verify` exits 0 on a clean `main`, and `framework:verify` is green end-to-end.
- The image-slot-coverage boundary's intent (rendered images trace to approved sources via `test-verify`) remains represented — either through a new artifact-cell state or a deliberate, documented `-`/`-` decision.
- The grammar's accepted artifact-cell states are documented in `_template.md` and exercised by a `test-contracts-verify.ts` fixture.
- No new finding kinds appear for any other blueprint row.

## Done Means

The grammar decision is recorded, the resolver / template / four rows / fixture are aligned in lockstep, both gates are green on clean `main`, and the same class of row is regression-locked by a fixture.

## Grounding Anchors

- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`
- `.claude/docs/concepts.md`

## Doc/Code Tensions

- **`contracts-verify.ts` — confirmed.** `checkArtifactPair` (lines 779-805) admits a named artifact cell only when it resolves on disk; otherwise `-`/`-`. The seed's "binary" claim matches the live code.
- **The four blueprint rows — confirmed.** All four `*-image-slot-coverage` rows carry `fidelity_sources -> approved_image_sources` / `image coverage report` with `enforced_by: test-verify`, none of which is a path. The 8-finding count (2 × 4) matches.
- **`_template.md:143` — confirmed.** The authoring note says use `-` "when the contract is not tied to a framework-owned artifact path," which implies naming the artifact otherwise — the exact guidance the four rows followed.
- **`image-coverage.md` — confirmed, with a new tension.** The subroutine does read optional `approved_image_sources` and emits a coverage report at runtime, so the authored labels describe real things. But the subroutine file has **no** machine-readable `inputs`/`outputs_written` frontmatter — it is prose. Any Option-1 design that cross-checks the new state against declared subroutine inputs/outputs must first add that frontmatter; this is a scope dependency the seed did not flag.
- **`test-contracts-verify.ts` — confirmed divergence.** The framework's own `test-verify` fixtures (lines 195-197) all use `-`/`-`. The four production rows are the only `test-verify` rows naming artifacts, so they diverge from the framework's own established convention.
- **`concepts.md` — confirmed.** The Phase-Boundary Contract Coverage section frames `## Phase Contracts` as an authoring coverage discipline, consistent with the seed.

## Addendum Log

- 2026-06-08: Imported from seed `issues/open/contract-artifact-resolution.md`. Planning grill signal present; grill pass run in place of the first independent planning position.
- 2026-06-08: Grill round 1 — operator answers integrated: preserve provenance (extend grammar, exclude `-`/`-`), shape-only validation, `test-verify`-gated state.
