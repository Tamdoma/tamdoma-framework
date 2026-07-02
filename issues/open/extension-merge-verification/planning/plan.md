# Planning Brief

Seed: `issues/open/extension-merge-verification.md`

## User Intent Snapshot

- Requested change: Add static merge-conflict detection to the extension verification lane, and relax the runtime inputs-merge rule so identical-value duplicate keys merge cleanly while differing-value keys remain hard failures in both lanes.
- Outcome sought: Any statically detectable extension-to-host merge incompatibility fails at `framework:verify` time — for every registry extension, every offering blueprint, and every blueprint-wide extension pair — never mid-walk at runtime.
- Why this matters now: The operator is productizing blueprint extensions; the first real consumer is a strategy extension contributing a `strategy_path` input and subroutines into five phases across three website blueprints. Selecting an extension is an operator commitment; a foreseeable halt firing many phases into a walk breaks the fail-early promise the rest of the verification lane keeps.
- Constraints and exclusions: No new hook, schema field, manifest field, or activation mode. The strategy extension itself is a separate issue. Conditional/per-host contribution variance stays out of scope. The runtime merge rule changes only in the one operator-approved way (identical-value inputs dedupe); everything else about the merge order stays authoritative and unchanged.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and rebuttals exist.

## Operator-Locked Decisions

Settled during the planning grill pass; do not re-open:

1. **Pair scope: blueprint-wide.** Conflict checks compare every pair of extensions allowlisted anywhere in the same blueprint that contribute to the same `target_phase` — not just pairs sharing one attach point's allowlist. This mirrors the runtime merge, which visits all selected extensions per target phase regardless of entry attach point.
2. **Identical-value inputs collisions: relax both lanes.** The runtime merge rule changes so a duplicate contributed `inputs` key with an identical value merges cleanly (dedupe); a duplicate key with a differing value remains a hard runtime halt. The verifier mirrors this exactly: identical-value collisions pass, differing-value collisions are blocking findings. Both `extension-composition.md` (merge step 8) and `extensions.md` (Contribution Merge) are updated in lockstep with the verifier.
3. **Duplicate subroutine semantics: exact string equality, always blocking.** Two `subroutines` entries conflict when the written strings are identical, matching the runtime "exact duplicate final `subroutines` entry" halt verbatim. No resolved-path comparison. Subroutine duplicates are NOT given the identical-value relaxation — a duplicate subroutine entry stays a blocking finding and a runtime halt.
4. **Self-conflicts included.** The verifier simulates the full documented merge order per extension set, so a single extension whose own `contributions[]` duplicate a subroutine or re-supply an inputs key (with a differing value) against the same target phase is caught statically too.

## Scope

- The extension verification lane: `.claude/hooks/tests/test-extension-verify-gates.ts` and its fixture corpus at `.claude/hooks/tests/fixtures/extension-verify-gates/`.
- The two runtime-contract docs whose inputs-merge wording changes: `.claude/workflow/orchestrator/extension-composition.md` (Contribution Merge steps 7–8, Forward Verification Handoff list) and `.claude/docs/extensions.md` (Contribution Merge section).
- Blueprint frontmatter parsing inside the verifier: the current `BlueprintPhase` model reads only `name` and `skill`; it must also read each phase's declared `inputs` and `subroutines[]` to detect phase-vs-contribution conflicts.
- All registry extensions under `.claude/extensions/` evaluated against every blueprint that offers them (today: `fixture-extension-proof` against `global/fixture-extension-proof.md`), including blueprint-wide multi-extension pairs.

## Non-Goals

- No change to the merge order, splice order, attach-point boundary predicate, or resume semantics.
- No new hook, schema field, manifest field, gate type, or activation mode.
- No relaxation for subroutine duplicates.
- No conditional or per-host contribution variance.
- No strategy-extension work (separate issue).
- No new verification mechanism — extend the existing finding model and fixture-driven pattern in `test-extension-verify-gates.ts`.
- No new fields on `ExtensionVerifyFinding` — provenance detail lives in the existing `field` and `reason` strings.

## Deliverables

1. New static merge-conflict checks in the extension verify lane emitting blocking findings for:
   - contributed `inputs` key colliding with the target phase's own declared `inputs` with a differing value;
   - contributed `inputs` key colliding with another offered extension's contribution to the same target phase (blueprint-wide pair) with a differing value;
   - contributed `inputs` key colliding within one extension's own `contributions[]` to the same target phase with a differing value;
   - contributed subroutine exactly equal to an entry already in the target phase's own `subroutines[]`;
   - contributed subroutine exactly duplicating another offered extension's contribution to the same target phase (blueprint-wide pair);
   - contributed subroutine exactly duplicating an entry within the same extension's own contributions to the same target phase.
2. Identical-value inputs collisions produce no finding (clean pass), matching the relaxed runtime rule.
3. Red/green fixtures for each finding class plus an identical-value-dedupe green fixture, alongside the existing corpus.
4. Doc updates: `extension-composition.md` merge steps and Forward Verification Handoff list; `extensions.md` Contribution Merge wording — both stating the identical-value dedupe and differing-value halt.
5. The production registry check (`production extension registry and blueprint attach points verify cleanly`) still passes with the new checks active.

## Inputs Reviewed

- Seed report: `issues/open/extension-merge-verification.md` (imported; `seed_path` in `state.yaml`).
- Grounding index: `.claude/docs/reference-index.md` (partial: skills section span read; extension entries located via seed anchors).
- Live surfaces listed under `## Grounding Anchors`.
- Operator grill answers (four questions plus one scope follow-up), recorded as `## Operator-Locked Decisions`.
- Both consultant independent positions plus both rebuttal addendums (`planning/claude.md`, `planning/codex.md`).

## Findings

- `test-extension-verify-gates.ts` already implements attach-point, extension-schema, phase-contracts, and subroutine-resolution checks with a typed `ExtensionVerifyFinding` model (`check` union of four values) and a fixture corpus of six cases (`pass`, `fail-attach`, `fail-schema`, `fail-missing-doc`, `fail-contracts`, `fail-subroutine`). The new checks slot into `collectExtensionVerifyFindings` the same way.
- The verifier's `BlueprintPhase` interface currently drops phase `inputs` and `subroutines` during frontmatter parse; blueprints do declare both (e.g. `local-business-website.md` phases carry `inputs:` and `subroutines:` blocks).
- `ExtensionManifest` typing in `extension-registry.ts` already exposes `contributions[].inputs` as `Record<string, unknown>` and `contributions[].subroutines` as `string[]` — no registry changes needed.
- The runtime merge contract lives as prose in `extension-composition.md` (steps 1–8 of Contribution Merge); "runtime" here is the orchestrator following the runbook, so the runtime-rule change is a doc edit, not a code edit.
- The existing `target_phase`-existence check already covers contributions aimed at nonexistent phases, so the new conflict checks can assume a resolvable target phase and skip pairs the existing check already flags.
- Inputs values may be nested objects; "identical value" is defined as deep structural equality of the YAML-parsed values (settled below).

## Judge Synthesis

Both consultants converge on every operator-locked decision and on all three open forks; the residual deltas were shape and completeness, and each resolved cleanly on evidence:

- **Detection shape — single merge simulation (Claude's shape, accepted by Codex's rebuttal).** The runtime contract is one ordered sequential merge, not a set of pairwise comparisons; a single provenance-tracking accumulator (phase material first, extensions in allowlist/insertion order, contributions in manifest order) emits all six conflict classes as failures of one walk. Pairwise passes would encode the ordering rules twice and over-report multi-extension collisions relative to what the runtime experiences. Codex's rebuttal explicitly carried this framing forward.
- **Finding shape — no new fields (Codex's constraint, accepted).** Provenance (prior owner: `<phase>` or peer extension id, plus current contributor) goes into the existing `reason`/`field` strings; `ExtensionVerifyFinding` stays shape-stable, keeping blast radius minimal.
- **Equality predicate implementation — platform primitive with a typed escape hatch (merged).** Claude argued DRY favors `Bun.deepEquals(a, b, true)` (strict mode); Codex tightened it: use `Bun.deepEquals` only if `bun run hooks:typecheck` accepts the global type, otherwise a small local recursive helper. Either implementation must satisfy the named requirements: object key-order-insensitive, array order-sensitive, exact scalar equality, compared on YAML-parsed values (never raw text or `JSON.stringify`).
- **Rule authority — the operator-locked rule, not the verifier (Codex's correction, accepted).** "Docs-last" is an edit-ordering convenience only; docs and verifier land together in one change, both encoding the same operator-approved rule. Neither surface is the other's source.
- **Forward Verification Handoff list (Claude's addition, accepted).** `extension-composition.md`'s pending-checks list still assigns these two checks to a future wave; leaving it unedited would recreate the doc/code tension in the opposite direction. The list is rewritten as part of the doc workstream.

## Decision

Implement one `mergeConflictFindings` collector inside `test-extension-verify-gates.ts`, wired into `collectExtensionVerifyFindings` beside the existing five sources, structured as a single provenance-tracking merge simulation per blueprint per target phase over the blueprint-wide union of allowlisted extensions. One new check id `merge-conflict` joins the `ExtensionVerifyCheck` union; findings keep the existing shape with provenance in `reason`. Identical-value inputs collisions (deep structural equality on YAML-parsed values, `Bun.deepEquals` strict if typecheck-clean, else a local recursive helper) emit nothing; differing-value inputs collisions and all exact-string subroutine duplicates emit blocking findings. Six red fixtures plus a dedicated `pass-input-dedupe` green fixture pin the behavior. `extension-composition.md` (steps 7–8 and Forward Verification Handoff) and `extensions.md` (Contribution Merge) are updated in the same change to state the identical rule.

## Detailed Checklist

### Workstream 1 — Verifier checks

- [ ] Extend `readBlueprint` in `test-extension-verify-gates.ts` to parse each phase's `inputs` (object) and `subroutines` (string array) into `BlueprintPhase`.
- [ ] Add one `merge-conflict` value to the `ExtensionVerifyCheck` union; no new `ExtensionVerifyFinding` fields.
- [ ] Add a single `mergeConflictFindings` collector: for each blueprint, gather the ordered union of extension ids across all `extension_points[]` (allowlist order per point, points in author order), resolve to registered manifests, skip ids the attach-point check already flags.
- [ ] Simulate the documented merge per target phase with a provenance accumulator: seed with the phase's own `inputs`/`subroutines[]`, then visit extensions in insertion order and contributions in manifest order; track `key -> owner` (value retained) for inputs and `entry -> owner` for subroutines.
- [ ] Emit blocking findings for the six conflict classes in Deliverable 1, each naming extension id, blueprint qualified name, phase, and the colliding key or subroutine entry, with the prior owner (`<phase>` or peer extension id) in `reason`.
- [ ] Pass identical-value inputs collisions silently: deep structural equality on YAML-parsed values — object key-order-insensitive, array order-sensitive, exact scalar equality. Use `Bun.deepEquals(a, b, true)` if `hooks:typecheck` accepts the global type; otherwise a small local recursive helper with the same semantics, with the divergence reason documented.
- [ ] Wire the collector into `collectExtensionVerifyFindings`; keep finding sort order and rendering unchanged.

### Workstream 2 — Fixtures

- [ ] Red fixtures: phase-vs-extension inputs collision (differing value); extension-vs-extension inputs collision (differing value, cross-attach-point pair — doubles as the blueprint-wide-scope proof); self-conflict inputs collision; phase-vs-extension duplicate subroutine; extension-vs-extension duplicate subroutine; self-conflict duplicate subroutine.
- [ ] Fixture assertions check `reason` attribution (prior owner named) as well as the finding count.
- [ ] Green fixture `pass-input-dedupe`: identical-value inputs collision merges cleanly, no finding.
- [ ] All existing green fixtures (`pass`, production registry) still pass unchanged.

### Workstream 3 — Runtime-contract docs

- [ ] `extension-composition.md` Contribution Merge: replace the unconditional "Halt on an `inputs` key collision" (step 8) with the identical-value dedupe / differing-value halt rule, worded as "identical value after YAML parsing (structural equality)"; keep the duplicate-subroutine halt (step 7) unchanged.
- [ ] `extension-composition.md` Forward Verification Handoff: reword the pending list — the duplicate-subroutines and inputs-collision checks are now encoded, not pending.
- [ ] `extensions.md` Contribution Merge: same rule change in the authoring contract wording.
- [ ] Cross-read the two docs and the verifier to confirm all three surfaces state the same rule (no drift).

### Workstream 4 — Verification and regression

- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts` passes directly, including the production-registry test.
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` (full hook verification) passes.
- [ ] Diff review: no changes to runtime splice/order semantics, schemas, hooks, manifest fields, activation modes, or merge/splice order.

## Acceptance Criteria

- A fixture extension contributing an `inputs` key that a target phase already declares with a differing value produces a blocking finding naming the extension, blueprint, phase, and key.
- Two fixture extensions allowlisted in the same blueprint (including at different attach points) contributing the same `inputs` key with differing values to the same target phase produce a blocking finding.
- A fixture extension contributing an `inputs` key whose value is identical (deep-equal) to the existing phase or peer value produces no finding.
- A fixture extension contributing a subroutine already present in the target phase's `subroutines[]` produces a blocking finding; likewise for two extensions contributing the same subroutine to the same phase, and for one extension duplicating its own contribution.
- `extension-composition.md` and `extensions.md` state the identical-value dedupe / differing-value halt rule, consistent with the verifier, and the Forward Verification Handoff list no longer marks the two checks as pending.
- All existing green extension fixtures still pass; the real registry passes against all offering blueprints.
- Runtime merge order, splice semantics, and the duplicate-subroutine halt remain unchanged.

## Done Means

`framework:verify` statically rejects every merge conflict the runtime would halt on, the runtime and docs agree that identical-value input keys merge cleanly while differing values halt, and every existing green surface still passes.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/extensions.md`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`

## Doc/Code Tensions

- `extension-composition.md` (Forward Verification Handoff) assigns "duplicate final `subroutines` entries after contribution merge" and "contributed `inputs` key collisions" to the verification lane; `test-extension-verify-gates.ts` implements the other listed checks but not these two — confirmed against both live surfaces; this is the delta the issue closes, and the handoff list is rewritten when the checks land.
- Seed says combination checks apply "at the same attach surface"; the live merge in `extension-composition.md` merges contributions per target phase across ALL selected extensions regardless of attach point. Resolved by operator decision to blueprint-wide pairs.
- Seed constraint "do not relax or alter the runtime merge rules" superseded by the operator's grill decision to relax the identical-value inputs collision in both lanes; recorded in `## Operator-Locked Decisions`.
- The seed anchors the three website blueprints, but none of them currently declares `extension_points[]` — only `global/fixture-extension-proof.md` does. The website blueprints are the future consumer surface, not a live conflict surface today.

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/extension-merge-verification.md`; planning grill pass ran (four questions plus one scope follow-up); operator locked blueprint-wide pair scope, identical-value dedupe in both lanes, exact-string subroutine duplicates, and self-conflict coverage.
- 2026-07-02: Planning synthesis: both independent positions plus both rebuttals merged; all three open forks resolved (one `merge-conflict` check id, deep structural equality with `Bun.deepEquals`-or-local-helper, dedicated `pass-input-dedupe` fixture); single-simulation shape and Forward Verification Handoff rewrite adopted; no operator fork remains.
