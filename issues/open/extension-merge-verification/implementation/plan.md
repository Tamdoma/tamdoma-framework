# Implementation Brief

Status: synthesized, awaiting execution approval.

## Inherited Intent Snapshot

- Requested change: Static merge-conflict detection in the extension verification lane plus the identical-value inputs dedupe relaxation in both the runtime-contract docs and the verifier (see `planning/plan.md`).
- Execution outcome sought: `framework:verify` blocks every statically decidable merge conflict; runtime and docs agree on the relaxed inputs rule.
- Why this implementation matters now: Unblocks productizing the strategy extension without mid-walk halts.
- Constraints and exclusions: Inherited from `planning/plan.md` — no schema/hook/manifest/activation changes; subroutine duplicates stay blocking; strategy extension excluded.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

- One file of verifier code: `.claude/hooks/tests/test-extension-verify-gates.ts` — extend `BlueprintPhase`/`readBlueprint`, add `'merge-conflict'` to `ExtensionVerifyCheck`, add one `mergeConflictFindings` collector, wire it into `collectExtensionVerifyFindings`, add the new `test()` blocks.
- Seven new fixture directories under `.claude/hooks/tests/fixtures/extension-verify-gates/` (six red, one green), each a self-contained mini-repo in the existing corpus shape.
- Two runtime-contract docs: `.claude/workflow/orchestrator/extension-composition.md` (Contribution Merge step 8, Forward Verification Handoff list) and `.claude/docs/extensions.md` (Contribution Merge section).
- Nothing else. No changes to `extension-registry.ts`, schemas, hooks, manifests, or any blueprint outside the fixture corpus.

## Non-Goals

Inherited from `planning/plan.md`: no merge-order/splice-order/resume changes; no new hook, schema field, manifest field, gate type, or activation mode; no relaxation for subroutine duplicates; no conditional/per-host contribution variance; no strategy-extension work; no new verification mechanism; no new `ExtensionVerifyFinding` fields. Additionally out of scope for implementation: widening `tsconfig.hooks.json` or reviving the dormant `tsconfig.tests.json` (it has pre-existing errors across many test files).

## Deliverables

1. `mergeConflictFindings` collector emitting blocking `merge-conflict` findings for the six conflict classes in `planning/plan.md` Deliverable 1, with identical-value inputs collisions passing silently.
2. Six red fixtures + `pass-input-dedupe` green fixture, each conflict-only (red fixtures emit `merge-conflict` findings and nothing else).
3. Lockstep doc edits stating the identical-value dedupe / differing-value halt rule in both runtime-contract docs, with the Forward Verification Handoff list rewritten to mark both checks encoded.
4. All existing fixtures and the production-registry test green; `hooks:typecheck` and `hooks:verify` clean.

## Judge Synthesis

Both implementation positions converge on the entire execution core (same file, one collector, one check id, no new finding fields, provenance accumulator, `Bun.deepEquals`, six red + one green fixture, lockstep docs, same verify commands). Four deltas, all resolved on evidence with no operator fork:

- **`Bun.deepEquals` gate condition — vacuous, dropped (Claude's discovery, accepted by Codex's rebuttal).** The planning brief conditioned the primitive on `hooks:typecheck` accepting it, but `tsconfig.hooks.json` excludes `.claude/**/tests/**`, so that gate never sees this file; the real gate is Bun runtime execution via `hooks:selftest`. Verified live semantics match the requirement exactly (object key-order-insensitive, array order-sensitive, exact scalars, strict null-vs-absent). Decision: use `Bun.deepEquals(prior, next, true)` unconditionally; no fallback-helper branch. This supersedes the planning brief's conditional wording (recorded in Doc/Code Tensions).
- **Fixture compactness vs conflict-only isolation — merged.** Codex's anti-sprawl preference stands, but the constraint is explicit: every red fixture ships real on-disk subroutine files and valid `extension.md` Phase Contracts so its only findings are `merge-conflict` findings. Compactness comes from cloning one shared mini-repo shape across the seven cases, never from omitting the files that keep the other checks green.
- **Skip-contract reuse (Claude's shape, accepted).** The collector skips unregistered extension ids (owned by the `attach-point` check) and contributions whose `target_phase` does not resolve (owned by the existing `subroutine` check), mirroring `contributionSubroutineFindings`' established patterns rather than inventing a prevalidation lane.
- **Production-registry precheck — kept, with expected-green evidence (Claude's item, Codex's refinement).** Confirmed live: blueprint phase `fixture-final-check` declares only `verify/render-coverage` and no `inputs`; the extension contributes `verify/invariant-adherence` plus `fixture_evidence_path`. No overlap, so the production test stays green; if it ever reds after wire-in, that is a true registry conflict, not a collector bug.

Adopted from Codex: this plan rewrite itself as a named synthesis obligation, the `git --no-pager diff` scope review as a final step, and the `node_modules/bun-types/bun.d.ts` typing citation (`deepEquals(a: any, b: any, strict)` — keep the `any` surface contained to the one call site as authoring discipline; nothing compile-enforces it here).

## Ordered Execution Structure

1. **Types and parsing.** Extend `BlueprintPhase` with `inputs?: Record<string, unknown>` and `subroutines?: string[]`; parse both in `readBlueprint` from the YAML-parsed frontmatter using the file's existing guard style (`isRecord` for `inputs`, string-array filter for `subroutines`). Add `'merge-conflict'` to the `ExtensionVerifyCheck` union.
2. **Collector.** `mergeConflictFindings(root, blueprints, registry)`: per blueprint, build the ordered union of extension ids across `extension_points[]` (point index order, allowlist order within a point, first occurrence wins — mirroring Effective Sequence Derivation steps 2–6); resolve ids to registered manifests, silently skipping unregistered ids. For each (blueprint, target phase) named by any contribution where the phase exists: seed provenance maps from the phase's own material — `Map<key, {owner, value}>` for inputs, `Map<entry, owner>` for subroutines, owner `<phase>` — then visit extensions in union order and `contributions[]` in manifest order. Contributed subroutine with an exact-string map hit → blocking finding. Contributed inputs key with a map hit: `Bun.deepEquals(prior, next, true)` → silent merge, ownership unchanged; unequal → blocking finding; no hit → record with the contributing extension as owner.
3. **Finding shape.** `check: 'merge-conflict'`, `file` = extension manifest path, `field` = `contributions[<i>].inputs.<key>` or `contributions[<i>].subroutines[<j>]`, `extension_id` = contributor, plus `blueprint`, `phase`, and `subroutine` when applicable; `reason` names the prior owner (`<phase>` or peer extension id) and the collision. No new `ExtensionVerifyFinding` fields.
4. **Pre-wire-in check.** Confirm the live `fixture-extension-proof` → `fixture-final-check` pair is conflict-free (verified at synthesis; re-confirm at implementation time), then spread the collector into `collectExtensionVerifyFindings` after the existing five sources. Sort and rendering untouched.
5. **Fixtures.** Clone the `fail-subroutine`/`pass` mini-repo shape into six red cases — phase-vs-extension inputs (differing value), extension-vs-extension inputs (differing value, two extensions at two different attach points: the blueprint-wide-scope proof), self-conflict inputs, phase-vs-extension subroutine, extension-vs-extension subroutine, self-conflict subroutine — plus the `pass-input-dedupe` green case (identical-value collision, zero findings). Every red fixture ships real on-disk subroutine files and valid Phase Contracts so it is conflict-only. Test blocks assert `hasCheck(findings, 'merge-conflict')`, the exact finding count, and the prior-owner attribution substring in `reason`.
6. **Docs, same change.** `extension-composition.md`: rewrite Contribution Merge step 8 to the identical-value dedupe / differing-value halt rule worded as "identical value after YAML parsing (structural equality)"; keep step 7 (duplicate-subroutine halt) verbatim; reword the Forward Verification Handoff list so both checks read as encoded. `extensions.md` Contribution Merge: same conditional rule, preserving never-silent-override for differing values.
7. **Verify.** `bun .claude/hooks/tests/test-extension-verify-gates.ts` directly (the real gate for this file), then `bun run hooks:typecheck`, then `bun run hooks:verify`. Finish with a `git --no-pager diff` scope review.

## Risks

- **Runtime-only type errors** (highest): `hooks:typecheck` excludes tests, so collector type mistakes surface as runtime crashes in `hooks:selftest`. Mitigation: run the test file directly and early; keep the file's defensive-parse style. Widening the tsconfig is out of scope.
- **Fixture contamination:** a red fixture co-emitting `subroutine`/`phase-contracts`/`extension-schema` findings cannot prove which check caught the conflict. Mitigation: conflict-only fixture rule above; count assertions enforce it.
- **Attribution drift:** detection is order-insensitive but `reason` attribution depends on visit order. Mitigation: union rule mirrors Effective Sequence Derivation; fixtures assert attribution.
- **Doc/verifier drift:** the rule lives on three surfaces. Mitigation: cross-read step in the regression checklist; `pass-input-dedupe` pins the verifier side.

## Review Addendum

QA review 2026-07-02 (all gates rerun independently; no code fixes required):

- [x] Minor, accepted: `.claude/docs/reference-index.md` was edited (two rows) although not listed in Implementation Scope. Justified — the merge-time drift audit (`issues/.scripts/audit-reference-index-drift.ts`, wired into `classify-merge-for-docs-review.ts`) requires index rows to track indexed-file changes; content of both rows is accurate.
- [x] Minor, no fix needed: the `root` parameter of `mergeConflictFindings` is unused in the body. It matches the plan-specified signature `mergeConflictFindings(root, blueprints, registry)` and the file's collector convention; `hooks:typecheck` does not cover this file, so no diagnostic fires.
- [x] Minor test-coverage nit, fixed post-QA: the `fail-merge-subroutine-ext` test block now asserts `field === 'contributions[0].subroutines[0]'` like its sibling red blocks; test file rerun green (14 passed) after the one-line addition.

## Regression Checklist

- [x] All six pre-existing fixtures (`pass`, `fail-attach`, `fail-schema`, `fail-missing-doc`, `fail-contracts`, `fail-subroutine`) pass unchanged.
- [x] Production-registry test passes with the collector active.
- [x] Each red fixture's findings are `merge-conflict`-only (exact count asserted).
- [x] `pass-input-dedupe` yields zero findings.
- [x] Cross-read: verifier behavior, `extension-composition.md`, and `extensions.md` state the same rule; Forward Verification Handoff no longer lists the two checks as pending.
- [x] `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun run hooks:typecheck`, `bun run hooks:verify` all clean.
- [x] `git --no-pager diff` review: no schema, hook, manifest-field, activation-mode, merge-order, or splice-order changes; no edits outside the scoped surfaces.

## Rollout Notes

Single-change rollout; no migration or runtime-state impact. The only behavior change outside the verifier is prose: the runtime merge rule for identical-value inputs collisions relaxes from halt to dedupe in both docs, per the operator-locked decision. If implementation uncovers a YAML equality trap that makes "identical value" contentious, the honest fallback recorded in planning is strict parity (block every collision) — escalate to the operator before taking it.

## Done Means

`framework:verify` statically rejects every merge conflict the runtime would halt on, identical-value inputs collisions merge cleanly in verifier and docs alike, and every pre-existing green surface still passes.

## Grounding Anchors

- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/tests/fixtures/extension-verify-gates/`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/docs/extensions.md`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/workspaces/global/blueprints/fixture-extension-proof.md`
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `tsconfig.hooks.json`
- `tsconfig.tests.json`
- `package.json`
- `node_modules/bun-types/bun.d.ts`

## Doc/Code Tensions

- The approved planning synthesis conditioned `Bun.deepEquals` on `hooks:typecheck` accepting the global type; the implementation grounding pass found that gate excludes `.claude/**/tests/**` entirely (`tsconfig.hooks.json`), making the condition vacuous. Resolved: use `Bun.deepEquals(a, b, true)` unconditionally; `hooks:selftest` runtime execution is this file's actual gate. `tsconfig.tests.json` would cover tests but is referenced by no script and carries pre-existing errors — dormant, and out of scope to revive.
- `extension-composition.md` step 8 and `extensions.md` Contribution Merge still state the unconditional inputs-collision halt; this is the known delta the issue closes in Workstream/step 6.

## Addendum Log

- 2026-07-02: Scaffold created during issue import.
- 2026-07-02: Implementation synthesis: both positions plus both rebuttals merged; `Bun.deepEquals` condition dropped as vacuous (typecheck excludes tests), conflict-only fixture constraint made explicit, skip-contract reuse adopted, production pair verified conflict-free live; plan rewritten from scaffold to execution grade. No operator fork remains.
- 2026-07-02: Implementation executed in the issue worktree per the Ordered Execution Structure; QA reviewer pass returned merge-ready with three minor notes (one fixed post-QA, two accepted); all verification gates green.
