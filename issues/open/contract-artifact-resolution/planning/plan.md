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

6. **Gating is structurally free.** `BlockingRow` already carries `enforced_by` (contracts-verify.ts:52-64) and `checkArtifactPair` receives the whole row, so a `test-verify`-gated branch needs no parser change, no new column, and no call-site change — only a condition inside the function.

7. **The pairing check survives a third state unchanged.** `paired-artifact-mismatch` (contracts-verify.ts:794-796) only distinguishes the `-` sentinel from non-sentinel cells. Two logical-token cells are both non-sentinel and already pass pairing; a half-filled `-`/logical row keeps firing `paired-artifact-mismatch`, which is the desired guard. Only the per-cell resolution checks (lines 797-802) need the new branch. The check's message text ("must both be paths or both be `-`") becomes slightly stale wording once a third state exists.

8. **Cell normalization is token-safe.** `normalizeReportPath` (contracts-verify.ts:253-255) only trims, strips leading slashes, and flips backslashes, so a prefixed token such as `handoff:...` survives intact. The four live rows already prove non-path cells flow through `pathExists` without crashing — they produce findings on clean `main`, not exceptions.

9. **Fixture harness shape is ready.** `test-contracts-verify.ts` builds in-memory blueprints via a `contracts([blocking], [advisory], [noBlocking])` helper with T-numbered cases; T17-T20 already cover the four artifact-cell finding kinds. Accept and reject fixtures for the new state slot in as new T-cases with no new harness machinery.

## Decision Framing

### Fork A: Extend the grammar vs normalize to `-`/`-`

Resolved by the grill pass. The operator confirmed the authored provenance must be preserved, which excludes normalizing to `-`/`-`. The direction is to **extend the grammar** with a third artifact-cell state for logical/runtime artifacts (e.g. `handoff:<field>` / `runtime:<name>`, or a dedicated sentinel distinct from `-`), validated structurally rather than by path existence. The discarded alternative (collapse the four rows to `-`/`-`, matching the framework's existing `test-verify` convention) was rejected only because it loses the `fidelity_sources -> approved_image_sources` and report signal the operator wants kept.

### Sub-fork (validation strictness)

Resolved: **shape-only**. The resolver validates that the cell matches the new state's structural shape; it does not cross-check the value against the `test-verify` subroutine's declared inputs/outputs. This avoids adding `inputs`/`outputs_written` frontmatter to `image-coverage.md` (see Finding 5).

### Sub-fork (applicability)

Resolved: **`test-verify` rows only**. The new state is gated to `test-verify` boundaries — the only place the problem occurs today — keeping the verifier change and fixtures narrow.

### Remaining design questions for the consultants

1. **Token syntax**: exact shape of the third state — typed prefixes (e.g. `handoff:<field-chain>` / `runtime:<name>`), a single generic prefix (e.g. `logical:<token>`), or a distinct sentinel-plus-annotation form.
2. **One prefix or two**: whether source-side (handoff field) and consumer-side (runtime deliverable) provenance classes deserve distinct prefixes.
3. **Finding-kind posture**: whether a malformed or out-of-gate logical token fires a new `CoverageFindingKind` or falls through to the existing `unresolved-*` kinds (Finding 7-8 show fall-through is mechanically clean).
4. **Pairing allowance**: whether a mixed pair (one path cell, one logical cell) is accepted or rejected; the current pairing check accepts it by construction (Finding 7).
5. **Message wording**: whether `paired-artifact-mismatch` / `unresolved-*` message text is updated to name the accepted states.

## Detailed Checklist

### Workstream 1 — Grammar direction (resolved by grill)
- [x] Fork A resolved: extend the grammar (provenance must be preserved).
- [x] Validation strictness resolved: shape-only, no subroutine cross-check.
- [x] Applicability resolved: `test-verify` rows only.
- [ ] Consultants resolve the five remaining design questions (syntax, prefix count, finding-kind posture, pairing allowance, message wording) and record the answers in synthesis.

### Workstream 2 — Align the resolver (implementation)
- [ ] Add the gated branch inside `checkArtifactPair` (`.claude/workflow/scripts/contracts-verify.ts:779-805`), keyed on `row.enforced_by === 'test-verify'` — no parser, column, or call-site change (Finding 6).
- [ ] Place the shape check ahead of the `pathExists` resolution checks (lines 797-802) so accepted logical tokens never reach disk resolution on gated rows.
- [ ] Preserve `empty-artifact-cell`, `paired-artifact-mismatch`, and path resolution for all existing conforming rows; logical tokens on non-`test-verify` rows must keep failing via the resolution checks (gate lock).
- [ ] Apply the synthesis decision on finding-kind posture and message wording (design questions 3 and 5).

### Workstream 3 — Align authoring grammar (implementation)
- [ ] Update the `_template.md:143` authoring note to document all accepted artifact-cell states, including that the logical state is valid only on `test-verify` rows and is a shape-validated label, not a resolved path.
- [ ] Keep `_template.md`'s own rows valid under the updated rule (its five blocking rows are all `-`/`-` today and stay untouched).

### Workstream 4 — Align the four blueprint rows (implementation, lockstep)
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1046` (`landing-image-slot-coverage`, PCC-LAND-027)
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md:1207` (`national-brand-image-slot-coverage`, PCC-NBW-033)
- [ ] `.claude/workspaces/website/blueprints/local-business-website.md:1128` (`local-business-image-slot-coverage`, PCC-LBW-911)
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md:1144` (`ecommerce-image-slot-coverage`, PCC-ECOM-033)
- [ ] Re-grep `image-slot-coverage` across `.claude/workspaces/` after the rewrite to confirm exactly four rows changed and none were missed.

### Workstream 5 — Lock with fixtures and verify (implementation)
- [ ] Add new T-numbered cases to `test-contracts-verify.ts` via the existing `contracts()` helper (Finding 9): an accept-case (`test-verify` row with the new state in both cells → zero findings), a reject-case for a malformed cell on a `test-verify` row, and a reject-case for the new state on a non-`test-verify` row (gate lock).
- [ ] Confirm existing artifact-cell cases T17-T20 still pass unchanged.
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
- **`paired-artifact-mismatch` message — minor tension introduced by this issue's direction.** The live message text says cells "must both be paths or both be `-`" (contracts-verify.ts:795). Once a third state lands, that wording is incomplete; design question 5 decides whether the message is updated in lockstep or left as-is.

## Addendum Log

- 2026-06-08: Imported from seed `issues/open/contract-artifact-resolution.md`. Planning grill signal present; grill pass run in place of the first independent planning position.
- 2026-06-08: Grill round 1 — operator answers integrated: preserve provenance (extend grammar, exclude `-`/`-`), shape-only validation, `test-verify`-gated state.
- 2026-06-10: Brief strengthened during Claude's grounding pass: Findings 6-9 (gating mechanics, pairing-check behavior, normalization safety, fixture harness shape), the five remaining design questions, and execution-grade checklist detail added.
