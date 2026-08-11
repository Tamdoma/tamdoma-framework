# Position

Interview scan:
- Scope — no material fuzz. Operator-locked on record: validator fix plus coverage test, then repair exactly what the test proves broken; no proactive sweep of the 39 at-risk phases, no deferred-failure follow-ups.
- Decision triggers — no material fuzz. Operator-locked: provenance inferred from existing `outputs_written`, not declared per-input; no hybrid override path.
- Acceptance criteria — no material fuzz on intent. AC6's wording is defective against that settled intent and is corrected by C9, which is a drafting fix, not an unresolved choice.
- Non-goals — no material fuzz. Exclusions list is closed and now names the rejected marker field and the untouched count rule.
- Risk/rollout posture — no material fuzz. The change is additive to one validator with the existing guarantee preserved by C5; rollout risk is carried in `# Risks` rather than requiring an operator decision.

The brief's direction is right and the root cause it names is the real one. My disagreement is about where the fix lands. The brief describes the change as happening to `verified_inputs`; the surface that must actually change is the manifest-driven enforcement path, and the matching machinery it needs already exists in the framework, one function away from the bug. The fix should be assembled from existing primitives, and it must add a check as it removes one — an exemption alone converts a deadlock into a hole.

# Recommended Direction

Add a single provenance resolver in the handoff validator that, for a blueprint-mode handoff, walks the selected subroutine sequence in declared order and returns the set of required input keys whose path value is satisfied by an `outputs_written` entry of a strictly earlier subroutine (`.claude/hooks/validation/validate-handoff-schema.ts`). Feed that set into both enforcement points as an exemption, and add one new blocking error for the case the exemption creates.

Build it from `.claude/hooks/infrastructure/subroutine-registry.ts` exports that are already used for exactly this kind of matching: `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape`, `outputPathSatisfiesDeclaredPath`. `validateSubroutineOutputParity` already composes all four to decide whether a concrete output path satisfies a declared subroutine output (`.claude/hooks/validation/validate-handoff-schema.ts`); the provenance resolver is that same composition pointed at input values instead of the handoff's declared output.

## Numbered Claims

C1 — Do not change `resolveEffectiveInputManifest`'s return shape.
Recommendation: leave the flattened manifest as-is; add a separate resolver rather than threading provenance through it.
Evidence: `.claude/hooks/pretool/declared-output-window.ts:openDeclaredOutputAuthority` consumes `resolveEffectiveInputManifest` to grant orchestrator write authority.
Smallest safe change: a new function taking `(handoff, subroutineEntries)` and returning `Set<string>` of in-phase input keys.
Verify: `bun run hooks:selftest` — `test-declared-output-window.ts` and `test-blueprint-output-declarations.ts` pass unchanged.

C2 — Provenance must be order-sensitive, resolved by walking the entry list directly.
Recommendation: an input counts as in-phase only when a *strictly earlier* subroutine declares its path; a later producer stays a blocking error.
Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest` flat-concatenates `required` across entries and loses the originating subroutine entirely.
Smallest safe change: the resolver loops `subroutineEntries` by index, loading each entry's `loadSubroutineInputs` and the prior entries' `outputs_written`.
Verify: a fixture with the producer declared *after* the consumer still fails with the existence error.

C3 — Reuse the existing path matcher; fail closed on unresolved placeholders.
Recommendation: match with `substituteTemplateSegments` then `outputPathSatisfiesDeclaredPath` under `declaredOutputShape`; when substitution leaves a `[key]` unresolved, grant no exemption.
Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:validateSubroutineOutputParity` performs exactly this sequence and treats `unresolvedTemplateKeys` as a hard stop.
Smallest safe change: reuse the four `subroutine-registry` exports; write no new normalizer or comparator.
Verify: a fixture whose producer declares `[site-slug]/findings.json` with no matching input gets no exemption and blocks.

C4 — The exemption must be applied at both enforcement points.
Recommendation: exempt in-phase keys from the `verified_inputs` listing requirement *and* from the existence check.
Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:validateVerifiedInputs.enforceEntry` raises the listing error; `validatePathInput` raises `references non-existent file` via `validateInputsAgainstManifest`.
Smallest safe change: pass the resolved set into both `validateVerifiedInputs` and `validateInputsAgainstManifest`.
Verify: `technical-seo-audit` `seo-analysis` fixture dispatches with neither error and no pre-created findings file.

C5 — Removing the existence check without adding a wiring check creates a hole.
Recommendation: add one blocking error when a required path input is absent from disk *and* matches no earlier subroutine's declared output — the honest failure the current code reaches by accident.
Evidence: the brief's own acceptance criterion that cross-phase inputs still be refused when absent (`issues/open/intra-phase-dependency/planning/plan.md`).
Smallest safe change: the resolver returns matched keys; unmatched non-existent required paths keep blocking with the existing message.
Verify: a fixture consuming a path no subroutine in the phase writes still blocks.

C6 — Do not route this into the existing producer-consumer binding validator.
Recommendation: leave `.claude/hooks/validation/validate-producer-consumer-bindings.ts` untouched.
Evidence: it models skill-level `produces[].consumers[]` deliverable bindings across skills and blueprints (`.claude/hooks/types/contracts.ts:ProducesEntry`), a different granularity from subroutine `outputs_written` inside one dispatch.
Smallest safe change: none there; state the boundary in the plan so implementation does not extend it.
Verify: `test-producer-consumer-bindings.ts` passes with no edits to that file.

C7 — The skill-manifest fallback is a correctness trap for any index-based variant.
Recommendation: treat entries whose subroutine manifest is missing as contributing no in-phase provenance.
Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest` substitutes `skillManifest` when `loadSubroutineInputs` returns null, duplicating skill-level required inputs across every index.
Smallest safe change: the resolver calls `loadSubroutineInputs` directly and skips null results rather than falling back.
Verify: a fixture whose second subroutine file is absent grants no exemption for skill-level path inputs.

C8 — Leave the PCC-DLPR-003 hardcoded block alone, explicitly.
Recommendation: state in the plan that `validateDataLedPrResearchBuildHandoff` is out of scope.
Evidence: `.claude/hooks/validation/validate-handoff-schema.ts:validateDataLedPrResearchBuildHandoff` runs its own existence and `verified_inputs` checks over four checkpoint artifacts produced by *earlier phases*, not in-phase.
Smallest safe change: no code change; one scope-fence line.
Verify: its four inputs still block when absent.

C9 — AC6 is mis-stated and must be corrected before it becomes a test.
Recommendation: restate "no shipped phase requires an artifact that only that phase produces" as "no shipped phase lists an in-phase-produced artifact in `verified_inputs`."
Evidence: as literally written it forbids the exact wiring this issue makes legal (`issues/open/intra-phase-dependency/planning/plan.md`).
Smallest safe change: reword the criterion in the synthesized plan; the test asserts the fabrication guard.
Verify: the written test fails on a handoff that lists an in-phase key in `verified_inputs`.

C10 — New test files are inert unless registered in the `hooks:selftest` chain.
Recommendation: add verified-inputs semantics to `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` and shipped-blueprint coverage to `.claude/hooks/tests/test-blueprint-output-declarations.ts` rather than creating new files.
Evidence: `package.json:hooks:selftest` is an explicit `&&` chain of named test paths; `.claude/hooks/tests/test-verify-script-graph.ts` asserts against that manifest.
Smallest safe change: extend two existing test files; no package.json edit needed.
Verify: `bun run hooks:selftest` exercises the new assertions.

C11 — The documented contract must move with the code.
Recommendation: update the warning/error tables in `.claude/workflow/orchestrator/handoff-schema.md` so the forward-reference row states the in-phase rule.
Evidence: that file lists non-existent input paths as a forward-reference *warning* while the required-path row blocks — the divergence recorded in the brief's `## Doc/Code Tensions`.
Smallest safe change: amend the two table rows plus the `verified_inputs` description.
Verify: `bun run docs:audit-drift` passes and the row matches the shipped behavior.

# Risks

- Silent over-exemption is the main risk. If the match is loose — directory-shaped declared outputs, or normalization that treats a parent as satisfying a child — a genuine cross-phase precondition could be excused. C3's reuse of `outputPathSatisfiesDeclaredPath` inherits the shape discipline `validateSubroutineOutputParity` already applies, which is why reuse beats a fresh comparator here.
- Ordering is inferred from declared sequence, not from actual execution. If any executor ever runs a phase's subroutines out of declared order or conditionally skips one, the exemption would be granted for a file that never gets written. The consumer then fails at read time rather than dispatch time — a later, quieter failure than today's. Worth a stated assumption in the plan and worth confirming against the executor during implementation.
- Registry availability is a silent-skip path. `validateVerifiedInputs` returns early when the registry throws, so a resolver that depends on the same registry must not turn a load failure into an exemption; it must yield an empty set.
- The blueprint coverage test in C10 asserts over live shipped content, so it will red on any future blueprint that adds a bad chain. That is the point, but it makes the test a gate on unrelated blueprint work and should be called out in the plan rather than discovered later.
- The brief's framing ("give `verified_inputs` a notion of provenance") invites an implementer to add a field to the handoff schema. Nothing in the recommended fix touches the handoff schema; the plan should say so in as many words.

# Simpler Alternative

Exempt only, and add no wiring check: skip the existence and listing requirements for any required path input that matches any selected subroutine's declared output, ignoring order. This is perhaps fifteen lines and clears the deadlock immediately.

Reject it. Dropping the ordering constraint (C2) means a consumer wired to a *later* subroutine's output validates clean and fails at read time, and dropping the positive check (C5) means an input matching nothing at all keeps its old error only by accident of implementation order. The cost of the fuller version is one loop index and one error branch — too small to trade the guarantee for.

A genuinely smaller variant worth keeping in view: if implementation finds that no shipped blueprint declares a consumer before its producer, C2's ordering check is unfalsifiable against live content and its only value is future-proofing. Keep it anyway, but fixture-test it rather than expecting live coverage.

# Checklist

## Ground First

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`, `validateVerifiedInputs`, `validateInputsAgainstManifest`, `validatePathInput`, `validateSubroutineOutputParity`, `getCanonicalSubroutines`. The whole fix lives in this file; `validateSubroutineOutputParity` is the template to copy.
- [ ] `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineOutputsWrittenResult`, `loadSubroutineInputs`, `substituteTemplateSegments`, `declaredOutputShape`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath`. Confirm exact signatures and the `SubroutineOutputsWrittenResult` status union before writing the resolver.
- [ ] `.claude/hooks/pretool/declared-output-window.ts` — confirm what it needs from `resolveEffectiveInputManifest`, so C1's no-change constraint is grounded rather than assumed.
- [ ] `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` and `.claude/hooks/tests/test-blueprint-output-declarations.ts` — match the existing fixture and harness conventions; do not invent a new test style.
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-{ingest,triage}.md` — read the actual `findings_path` declarations on both sides, including any template segments.

## Execution Checklist

1. Provenance resolver.
   - [ ] Add one exported-for-test function in `validate-handoff-schema.ts` taking the handoff plus the canonical subroutine entries and returning `Set<string>`. Basis: C1, C2. Verify: `bun run hooks:typecheck`.
   - [ ] Walk entries by index; for entry *i*, load its `loadSubroutineInputs` required entries with `type: 'path'`, and test each against the `outputs_written` of entries `0..i-1` only. Basis: C2, C7. Verify: fixture with reversed order still blocks.
   - [ ] Skip entries whose `loadSubroutineInputs` is null; never fall back to the skill manifest. Basis: C7. Verify: missing-subroutine-file fixture grants no exemption.
   - [ ] Match via `substituteTemplateSegments` → `outputPathSatisfiesDeclaredPath` with `declaredOutputShape`; on any unresolved `[key]`, return no exemption for that input. Basis: C3. Verify: unresolved-placeholder fixture blocks.
   - [ ] On registry load failure return an empty set. Basis: risk 3. Verify: fixture with unparseable subroutine frontmatter blocks rather than exempting.
2. Enforcement wiring.
   - [ ] Thread the set into `validateVerifiedInputs` and have `enforceEntry` return early for exempt keys. Basis: C4. Verify: no `is not listed in verified_inputs` error for `findings_path`.
   - [ ] Thread it into `validateInputsAgainstManifest` so `validateManifestInput` skips `validatePathInput`'s existence branch for exempt keys, while still running `validatePathSecurity`. Basis: C4. Verify: a traversal path in an exempt input still blocks.
   - [ ] Add the new blocking error for a required path input that neither exists nor matches an earlier declared output, with a message naming the input key and the candidates considered. Basis: C5. Verify: unwired-consumer fixture blocks with the new message.
   - [ ] Leave `validateDataLedPrResearchBuildHandoff` and `validate-producer-consumer-bindings.ts` untouched. Basis: C6, C8. Verify: `git diff --stat` shows neither file.
3. Tests.
   - [ ] Extend `test-handoff-schema-verified-inputs.ts` with: in-phase forward reference accepted; reversed order rejected; unresolved placeholder rejected; unmatched path rejected; cross-phase absent path still rejected. Basis: C5, C10. Verify: `bun run hooks:selftest`.
   - [ ] Extend `test-blueprint-output-declarations.ts` with the shipped-blueprint sweep: every phase declaring two or more subroutines has at least one legal handoff encoding. Basis: C10. Verify: `bun run hooks:selftest`.
   - [ ] Add the fabrication guard in AC6's corrected form: no shipped phase lists an in-phase-produced artifact in `verified_inputs`. Basis: C9. Verify: `bun run hooks:selftest`.
   - [ ] Repair exactly the phases these two sweeps prove broken, and no others. Basis: operator scope lock. Verify: both sweeps green with the repair list enumerated in the PR body.
4. Documentation.
   - [ ] Amend the warning and error tables plus the `verified_inputs` description in `.claude/workflow/orchestrator/handoff-schema.md`. Basis: C11. Verify: `bun run docs:audit-drift`.

## Constraints

- No new field in the handoff schema, no new field in subroutine contract frontmatter, no change to the exact subroutine-count rule.
- No change to `.claude/hooks/validation/validate-orchestrator-work.ts` or the declared-output-window mechanism.
- No new path-normalization or path-matching helper; reuse `subroutine-registry` exports.
- No proactive edits to the 39 at-risk phases beyond what the new sweeps prove broken.

## Verification

- `bun run hooks:typecheck` then `bun run hooks:selftest` then `bun run hooks:verify`.
- Walk-through: construct a blueprint-mode handoff for `technical-seo-audit` phase `seo-analysis` carrying both subroutines in declared order, with `findings_path` set to the path `spider-findings-ingest` declares and no file at that path. Expected: validation returns valid with no errors. Then delete `findings_path` from the handoff inputs entirely. Expected: the ordinary missing-required-input error, unchanged.

## Rebuttal Addendum

### Rebuttal Round 1

Agreed with b-C2; A-C4's listing half is withdrawn. I was wrong that the exemption must reach both enforcement points. The listing requirement and the existence check share no gate: `enforceEntry` raises the unlisted error purely from `requiresVerification` and the verified set, and `validatePathInput` calls `fs.existsSync` independently of `verified_inputs` entirely (`.claude/hooks/validation/validate-handoff-schema.ts:validateVerifiedInputs`, `:validatePathInput`). Exempting existence alone therefore clears the deadlock, and keeping the listing preserves the orchestrator's on-record assertion at no cost. A-C4 stands only for the existence branch inside `validateInputsAgainstManifest`.

Agreed with b-C4; it corrects A-C10 and my reading of AC5. The shipped-phase sweep is not work to add — it exists, and this phase is waived out of it by name: `SIBLING_BLOCKED_PHASES` maps `seo/technical-seo-audit:seo-analysis` to this issue and short-circuits before `dispatchHandoff` (`.claude/hooks/tests/test-blueprint-output-declarations.ts:SIBLING_BLOCKED_PHASES`). The deliverable is deleting that entry. b also found the falsification hazard I missed: `manifestValue` mints an independent `fixturePath` per input key rather than wiring it to the producer's declared output, and `fixturePath` calls `fs.mkdirSync` on the result, so the forward target exists on disk before validation runs (`:manifestValue`, `:fixturePath`). Without b-C4's builder change the suite would pass whether or not the fix works. Adopt b-C4 whole, including its assertion that the target is absent immediately before validation, and move A-C10's focused cases to `test-handoff-schema-subroutine-contracts.ts`, which is where effective-manifest resolution is already tested and where existence-branch behavior belongs once b-C2 wins; both files are already in the `hooks:selftest` chain, so A-C10's no-package.json-edit point survives unchanged.

Conceded, A-C5. Under b-C2's shape an unmatched required path retains `Input path "<key>" references non-existent file` by construction, so no new blocking error is warranted. I retain only the diagnostic ask: the message should name the earlier declared outputs considered, so an operator sees why the match failed. That is message text, not a rule.

Disputed, b Risk 1; amends both A-C3 and b-C3. b says directory-shaped declarations "can legitimately authorize descendants" and to lean on the shape-aware matcher. That containment branch is correct for output parity — asking whether a write landed inside what a subroutine declared — and too loose for provenance, which asks whether one specific file will be created. `outputPathSatisfiesDeclaredPath` returns true for any `startsWith(declared + '/')` target under a directory shape, and `declaredOutputShape` assigns that shape on a trailing slash alone (`.claude/hooks/infrastructure/subroutine-registry.ts:outputPathSatisfiesDeclaredPath`, `:declaredOutputShape`). A subroutine declaring a deliverable root would then exempt every later required path input beneath it, including genuine cross-phase preconditions. The live contracts show the exposure: triage declares `[deliverable_dir]` in `outputs_written` while both subroutines take `deliverable_dir` as a required `type: path` input (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `spider-findings-ingest.md`). It is harmless here only because triage is last in the phase. Amendment: grant provenance solely on a file-shaped prior declaration matched by exact normalized equality; reuse `normalizeDeclaredOutputPath` for the comparison, but never the directory branch.

Agreed with b Risk 2; amends A-C1's return shape. A key-set is the right carrier because a handoff key holds one value, but the key must be excluded when any subroutine at or before the first matching producer also requires it. A-C1's resolver adds that occurrence check rather than marking a key on first match.

Retained, A-C11, unopposed. b-C5 confines edits to validation and tests, which leaves `handoff-schema.md` stating a forward-reference warning the code will still not implement in that form. The doc rows are part of the change, not follow-up.

## Addendum Log
