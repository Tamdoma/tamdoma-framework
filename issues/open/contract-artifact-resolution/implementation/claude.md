# Position

The planning decision is fully specified and host-faithful; this is an execution-design pass, not a re-litigation. I take the five locked answers as given (two typed prefixes, `->` separator, strict per-side shapes, no new finding kind, accept mixed pairs, messages in lockstep) and resolve *how* to land them as the lowest-net-complexity change.

The change is small and contained: two module-level regex predicates, one gated guard added to each of the two existing per-cell resolution checks inside `checkArtifactPair`, three reworded message strings, one authoring-note edit, four identical row rewrites, and four fixtures. No new function call sites, no parser change, no new column, no new `CoverageFindingKind` (`.claude/workflow/scripts/contracts-verify.ts:779-805`).

Two execution facts the brief did not pin down change how the work must be done, and I treat them as load-bearing:

1. **The row rewrite is not a prefix-and-copy.** The live source cell is `fidelity_sources -> approved_image_sources` *with spaces around the arrow*, and `normalizeReportPath` trims only the ends — it does not strip internal spaces (`.claude/workflow/scripts/contracts-verify.ts:253-255`). The locked source shape `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$` has no spaces, so the authored cell must become `handoff:fidelity_sources->approved_image_sources` — the spaces are dropped, not preserved. Provenance survives as the field-chain + arrow; the visual spacing does not. This is the correct reading of the operator constraint (machine-visible provenance class), but it must be done deliberately, not by mechanically prepending `handoff:`.

2. **The two accept fixtures must be otherwise-fully-valid `test-verify` rows.** `assertClean` asserts *zero* findings, and a `test-verify` row is cross-checked elsewhere: `blocks_at_kind` must be `verification-phase` and the evidence path must start with `.claude/skills/test-verify/subroutines/verify/` (`.claude/workflow/scripts/contracts-verify.ts:228-230`). If the accept fixtures aren't built like the T04 `test-verify` rows (`.claude/hooks/tests/test-contracts-verify.ts:195-197`), they'll red out on `evidence-predicate-fail`/`enforced-by-mismatch` and falsely look like the logical-token branch failed. The fixture tree already ships the needed evidence files (`content-extraction-coverage.md` etc.) via `baseTree` (`.claude/hooks/tests/test-contracts-verify.ts:112-114`), so this is satisfiable without new tree machinery — but it is an explicit constraint, not a free pass.

# Recommended Direction

**Resolver (`.claude/workflow/scripts/contracts-verify.ts`)**

- Add two module-level constants next to the other module constants (`CROSS_CHECK_MATRIX`, `CANONICAL_EVIDENCE`), matching the existing "compile-once regex / typed table" style (`.claude/workflow/scripts/contracts-verify.ts:200-239`):
  - `const LOGICAL_SOURCE_ARTIFACT = /^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$/;`
  - `const LOGICAL_CONSUMER_ARTIFACT = /^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$/;`
- Inside `checkArtifactPair`, after the normalized cells are computed, derive two booleans gated on the row:
  - `const sourceLogical = row.enforced_by === 'test-verify' && LOGICAL_SOURCE_ARTIFACT.test(source);`
  - `const consumerLogical = row.enforced_by === 'test-verify' && LOGICAL_CONSUMER_ARTIFACT.test(consumer);`
- Add `&& !sourceLogical` to the source resolution guard (line 797) and `&& !consumerLogical` to the consumer resolution guard (line 800). That is the entire behavioral change — accepted logical tokens skip `pathExists` on gated rows; everything else still resolves on disk.
- Leave the pairing check at line 794 byte-identical. It fires only on `-` sentinel asymmetry, so a logical/logical pair and a path/logical pair are both non-sentinel and already pass — the mixed-pair allowance is by construction, not a new branch (`.claude/workflow/scripts/contracts-verify.ts:794`).
- Reword three strings in lockstep so a malformed or out-of-gate token gets an honest diagnosis rather than a bare "does not resolve":
  - `paired-artifact-mismatch` (795): name the three legal cell states (a `-` must pair with a `-`; otherwise both cells are non-empty values — a repo path, or on `test-verify` rows a `handoff:`/`runtime:` token).
  - `unresolved-source-artifact` (798): "source_artifact must be a repo path, `-`, or a `test-verify` `handoff:` token; does not resolve: ${source}".
  - `unresolved-consumer-artifact` (801): same shape, `runtime:` token.

**Authoring note (`.claude/workspaces/global/blueprints/_template.md:143`)**

- Extend the existing sentence to document the third state without inviting free-text: keep `-` guidance, add that `test-verify` rows may name a `handoff:<snake_case_chain>` source and a `runtime:<kebab-name>` consumer, validated by shape only (not resolved on disk), and that this form is rejected on any non-`test-verify` row. Do not introduce a new subheading; integrate into the line-143 note.
- The template's own five blocking rows are all `-`/`-` and stay untouched (`.claude/workspaces/global/blueprints/_template.md:149`).

**Four blueprint rows (lockstep, identical edit)**

- Source cell → `handoff:fidelity_sources->approved_image_sources`; consumer cell → `runtime:image-coverage-report`. All four rows are byte-identical today, so the edit is the same four times:
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1046` (PCC-LAND-027)
  - `.claude/workspaces/website/blueprints/national-brand-website.md:1207` (PCC-NBW-033)
  - `.claude/workspaces/website/blueprints/local-business-website.md:1128` (PCC-LBW-911)
  - `.claude/workspaces/website/blueprints/ecommerce-website.md:1144` (PCC-ECOM-033)
- Leave `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, and `evidence` columns unchanged — only the two artifact cells change.

**Fixtures (`.claude/hooks/tests/test-contracts-verify.ts`)**

Four new T-cases via the existing `contracts()` helper (`.claude/hooks/tests/test-contracts-verify.ts:81-103`), continuing the T-numbering after the last case:

- **Accept — logical/logical**: a `test-verify` row, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`, `blocks_at_target` a declared phase, source `handoff:fidelity_sources->approved_image_sources`, consumer `runtime:image-coverage-report` → `assertClean` (zero findings).
- **Accept — mixed path/logical**: same row shape, source a real on-disk path (reuse the evidence file), consumer `runtime:image-coverage-report` → `assertClean`. This pins the by-construction mixed-pair allowance so a future refactor of the pairing check can't silently flip it to a rejection.
- **Reject — malformed token on a `test-verify` row**: e.g. source `handoff:Bad Token` (space/uppercase fails the shape) → `assertFinding(..., 'unresolved-source-artifact')`.
- **Reject — gate lock**: a logical token on a non-`test-verify` row (e.g. `enforced_by: handoff-schema`, consumer `runtime:image-coverage-report`) → `assertFinding(..., 'unresolved-consumer-artifact')`, proving the gate, not the shape, is what admits the token.

Confirm T17-T20 still pass unchanged (`.claude/hooks/tests/test-contracts-verify.ts:289-311`).

# Risks

- **Fixture false-green/false-red (highest).** If the two accept fixtures aren't built as valid `test-verify` rows, they fail on unrelated cross-checks and misattribute the failure to the logical branch; if a reject fixture happens to also satisfy the shape, it silently stops testing the gate. Mitigation: model accept rows on T04's `test-verify` rows exactly, and use an obviously-malformed token (space + uppercase) for the malformed-reject so it can't accidentally match.
- **Row rewrite drops arrow spacing.** A mechanical `handoff:` prepend onto the live cell yields `handoff:fidelity_sources -> approved_image_sources`, which fails the no-space regex and keeps the row red. Mitigation: the rewrite is a typed-token authoring step; verify each rewritten cell against the regex, not against the old prose.
- **Prefix collision with a real path (low).** A pre-existing artifact cell literally beginning `handoff:`/`runtime:` could be reinterpreted — but only on a `test-verify` row, and repo paths don't contain `:`. Mitigation: grep all artifact cells for `handoff:`/`runtime:` before/after and confirm the only matches are the four intended rows.
- **Message wording drift.** The three strings are independent string literals; rewording two and forgetting the third leaves an inconsistent diagnostic surface. Mitigation: treat the three edits as one atomic change and assert the new wording is internally consistent (a `-` still pairs only with `-`).
- **Regex over/under-strictness.** `^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$` rejects a trailing/double hyphen and a leading digit; `^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$` rejects a trailing `->` and a leading digit/underscore in any segment. Both are intentional escape-hatch insurance. Mitigation: the malformed-reject fixture documents the boundary so the strictness is a tested contract, not an accident.

# Simpler Alternative

Within the locked decision, the only meaningful simplification is to skip helper-function wrappers entirely and use the two regex constants directly in the two gated guards (no `isLogicalSource`/`isLogicalConsumer` functions) — which is what I recommend above, since each predicate is used exactly once and a named single-use wrapper adds a layer without removing one. If a reviewer prefers named predicates for readability, that's a neutral style call, not a complexity reduction.

I do **not** propose the genuinely simpler-but-rejected paths (single permissive `^(handoff|runtime):...` regex, or normalize-to-`-`/`-`): the first was weighed and rejected in planning for escape-hatch creep and loss of the source/consumer provenance class; the second is excluded by the operator's provenance constraint. I flag them only so the trade is on record, and would reopen either only on explicit operator instruction.

# Checklist

### Resolver
- [ ] Add `LOGICAL_SOURCE_ARTIFACT` and `LOGICAL_CONSUMER_ARTIFACT` module constants near `CROSS_CHECK_MATRIX` (`.claude/workflow/scripts/contracts-verify.ts:200-239`).
- [ ] Compute `sourceLogical`/`consumerLogical` gated on `row.enforced_by === 'test-verify'` inside `checkArtifactPair`.
- [ ] Add `&& !sourceLogical` to line 797 and `&& !consumerLogical` to line 800; leave line 794 unchanged.
- [ ] Reword `paired-artifact-mismatch` (795), `unresolved-source-artifact` (798), `unresolved-consumer-artifact` (801) in lockstep to name the three legal states.
- [ ] `bun run hooks:typecheck` clean.

### Authoring note
- [ ] Extend `_template.md:143` to document the `handoff:`/`runtime:` state as `test-verify`-only and shape-validated; no new subheading; template's own rows untouched.

### Blueprint rows (lockstep)
- [ ] Rewrite source→`handoff:fidelity_sources->approved_image_sources`, consumer→`runtime:image-coverage-report` in all four rows (LAND-027, NBW-033, LBW-911, ECOM-033); drop the arrow spaces; change only the two artifact cells.
- [ ] Re-grep `image-slot-coverage` across `.claude/workspaces/` → exactly four rows changed, none missed.
- [ ] Grep all artifact cells for `handoff:`/`runtime:` → only the four intended rows match.

### Fixtures
- [ ] Add accept (logical/logical), accept (mixed path/logical), reject (malformed on `test-verify`), reject (gate-lock on non-`test-verify`) as new T-cases via `contracts()`; accept rows modeled on T04's valid `test-verify` rows.
- [ ] Confirm T17-T20 pass unchanged.

### Verify
- [ ] `bun run contracts:verify` exits 0.
- [ ] `bun run framework:verify` green end-to-end.
- [ ] No new finding kinds on any other blueprint row.

## Rebuttal Addendum

Targeting Codex's independent implementation position only. The two positions converge almost completely: same insertion point inside `checkArtifactPair`, two typed predicates gated on `row.enforced_by === 'test-verify'`, skip `pathExists` only for accepted gated cells, no new `CoverageFindingKind`, three messages reworded in lockstep, four fixtures beside T17-T20, four row rewrites, and a shared rejection of normalize-to-`-`/`-`. There is no fork to escalate. I record where Codex's position is under-specified against the live surface and the one neutral style difference, so synthesis inherits a sharper execution contract.

**1. Codex under-specifies the accept-fixture validity constraint (the highest-value gap).** Codex's position asserts the two accept cases "pass" (logical/logical, and real-path/`runtime:`) but never states what a `test-verify` row must additionally satisfy to reach *zero* findings. `assertClean` demands an empty finding set, and a `test-verify` row is independently cross-checked outside `checkArtifactPair`: `blocks_at_kind` must be `verification-phase` and the evidence path must start with `.claude/skills/test-verify/subroutines/verify/` (`.claude/workflow/scripts/contracts-verify.ts:228-230`, enforced at `:761-767`). If the accept fixtures aren't modeled on the T04 valid `test-verify` rows (`.claude/hooks/tests/test-contracts-verify.ts:195-197`), they red out on `enforced-by-mismatch` / `evidence-predicate-fail` and the failure looks like the logical branch when it isn't. This is the single most likely execution stumble in Codex's plan, and it's silent. My position pins it as the top risk; synthesis should carry that constraint into the fixture step explicitly.

**2. Codex's normalization rationale is correct in target but incomplete in reason.** Codex says `normalizeReportPath` "does not disturb ... the `->` separator," and its target string `handoff:fidelity_sources->approved_image_sources` is exactly right. But the reason the rewrite is safe is *not* that normalization preserves the token — it's that `normalizeReportPath` trims only the ends and leaves internal spaces untouched (`.claude/workflow/scripts/contracts-verify.ts:253-255`), so the live cell `fidelity_sources -> approved_image_sources` (spaces around the arrow) would fail the no-space regex unless the author drops the spaces. Strictness, not normalization, enforces the canonical form. Codex would land the right string; the gap is that its stated rationale wouldn't warn an author who assumed normalization tidies spacing. Minor, but it's a grounding gap worth correcting in the brief.

**3. Predicate helpers vs inline constants — neutral, not a fork.** Codex recommends "small, pure predicate helpers near `checkArtifactPair`"; I leaned toward using the two regex constants directly in the guards since each is used exactly once. The codebase supports both patterns — named helpers (`isEnforcedBy`, `isBlocksAtKind`) and inline predicate values (`CROSS_CHECK_MATRIX.evidencePredicate`) coexist (`.claude/workflow/scripts/contracts-verify.ts:761`, `:205-239`). So this is a host-faithful style call either way, not a complexity difference worth a decision. I withdraw it as a disagreement; synthesis can pick either.

**4. Codex's collision check is narrower than the risk.** Codex's verification grep (`rg "image-slot-coverage|handoff:fidelity_sources|runtime:image-coverage-report" .claude/workspaces`) confirms the four rewrites landed, which is good. But it greps for the *specific* new tokens, so it won't catch a pre-existing artifact cell elsewhere that already begins `handoff:`/`runtime:` and would now be reinterpreted by the new gated branch. My position adds a broader collision grep for any `handoff:`/`runtime:` cell. The risk is low (paths don't carry `:`, and the gate is `test-verify`-only), but the broader grep is the cheaper insurance and should be the one synthesis adopts.

**5. Agreement worth promoting: rewrite the stale `implementation/plan.md` before execution.** Codex's risk #4 — the shared implementation plan is still scaffold ("Pending planning decision") — is correct and matters. `implement-issue` should execute against one current `plan.md`, not against either consultant file. The synthesis pass is exactly where that rewrite happens; I concur and flag it as a hard precondition for `I-ready`.

Net: adopt Codex's five-edit spine verbatim, add the two execution constraints my position grounded (accept-fixture validity, space-dropping rationale), prefer the broader collision grep, and treat the helpers-vs-inline choice as free. No user decision is required.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
- 2026-06-10: Initial independent implementation position written against the locked planning decision. Grounded on live `contracts-verify.ts` (checkArtifactPair 779-805, normalizeReportPath 253-255, test-verify cross-check 228-230), the four live blueprint rows, `_template.md:143`, and the fixture harness (test-contracts-verify.ts). Surfaced two execution-critical facts not pinned in the brief: the row rewrite must drop the arrow spaces to satisfy the no-space regex, and the two accept fixtures must be otherwise-fully-valid test-verify rows or assertClean trips on unrelated cross-checks.
- 2026-06-10: Rebuttal addendum against Codex's independent position. Near-total convergence; no fork. Flagged the accept-fixture validity constraint and the space-dropping rationale as gaps in Codex's grounding, preferred the broader collision grep, withdrew the helpers-vs-inline point as neutral, and concurred that synthesis must rewrite the stale implementation plan before execution.
