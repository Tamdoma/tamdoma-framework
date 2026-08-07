# Position

The implementation should be one shared selection-and-provenance pipeline consumed by both gates, not two similar patches. The validator already merges all selected input manifests but drops declaration ownership, while the resolver loads only the first selected subroutine's manifest; the output side already has the path substitution, normalization, and shape primitives needed to derive ownership without changing manifest vocabulary (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`, `validateSubroutineOutputParity`; `.claude/hooks/infrastructure/handoff-resolver.ts` — `parseCliArgs`; `.claude/hooks/infrastructure/subroutine-registry.ts` — `substituteTemplateSegments`, `declaredOutputShape`, `normalizeDeclaredOutputPath`).

The highest-severity implementation finding is independent of that pipeline: D8 resolves negatively. The concrete analysis destination is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`, but the preceding crawl creates `seo/<site-slug>/crawls/<timestamp>/`, `manifest.json`, `raw/`, and `latest.json`; it does not create the analysis destination (`.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `seo-analysis`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — `C2. Verify Crawl Outputs`; `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch`). Both analysis subroutines require that destination itself as an ordinary `type: path`, so the shipped phase remains blocked on `deliverable_dir` even after `findings_path` gains intra-phase provenance (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — `inputs.required`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `inputs.required`). Implementation synthesis must therefore record a separate follow-up seed and must not claim the end-to-end SEO acceptance case by pre-creating that directory in its fixture.

The next implementation risk is attribution loss through deduplication. The resolver currently deduplicates required entries by key after loading one manifest, and its remaining-overlay map stores only `ManifestEntry`; attribution must be attached before either first-occurrence operation or a consumer key can be associated with the wrong selected index (`.claude/hooks/infrastructure/handoff-resolver.ts` — `activeRequiredEntries`, `allManifestEntries`, `createDraftContext`).

The two sibling plans are compatible only with an explicit landing order. `output-declaration-unrepresentable` also edits `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, and the SEO blueprint; `unit-execution-mandate-overreach` changes the dispatch mandate governing the same SEO phases but does not require a blueprint edit under its synthesized decisions (`issues/open/output-declaration-unrepresentable/planning/plan.md` — D13 and `## Dependencies`; `issues/open/unit-execution-mandate-overreach/planning/plan.md` — D10 and `## Dependencies`). The implementation plan should name the merge order and refresh checksums only against the final combined hook content.

# Recommended Direction

## 1. Preserve attribution as a typed selection result

Add an exported attributed resolver beside `resolveEffectiveInputManifest` in `validate-handoff-schema.ts`. Keep `ManifestEntry` and `InputManifest` unchanged. Represent ownership with a discriminated union rather than nullable index/id pairs:

```ts
type ManifestDeclaration =
  | { kind: 'skill' }
  | { kind: 'subroutine'; id: string; index: number };

interface AttributedManifestEntry {
  entry: ManifestEntry;
  declaration: ManifestDeclaration;
}
```

The attributed result should retain required, optional, variant-required, and `one_of` structures, while also exposing the existing flattened `InputManifest` for `validateVerifiedInputs`, structure validation, and `validateOneOfGroups`. With selected subroutines, apply the existing per-subroutine fallback to the parent skill manifest but attribute that fallback to the selected index that caused it; with no selected subroutines, use `{ kind: 'skill' }`. This preserves current fallback behavior while making the ordering proof explicit (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`; `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`).

Extract the body that builds output candidates from `validateSubroutineOutputParity` into one exported collector. Extend each candidate with `producerIndex`; retain subroutine id, raw path, substituted path, normalized path, and shape. Return candidate diagnostics as data so the validator appends each malformed-frontmatter, invalid-entry, and unresolved-placeholder error exactly once; the parity check and path-input check must consume the same collected result rather than re-reading frontmatter independently (`.claude/hooks/validation/validate-handoff-schema.ts` — `validateSubroutineOutputParity`).

Implement one pure predicate over an attributed input, its concrete value, and collected candidates. It returns true only for a subroutine-owned input, a candidate with a lower producer index, candidate shape `file`, and exact normalized path equality. Do not call `outputPathSatisfiesDeclaredPath`: that helper intentionally grants directory containment, which D2 rejects for provenance even though output-authority parity still uses it (`.claude/hooks/infrastructure/subroutine-registry.ts` — `outputPathSatisfiesDeclaredPath`; `planning/plan.md` — D2).

## 2. Thread one validation context through the validator

Have the main validator resolve the attributed manifest and collect output candidates once after canonical subroutine validation. Pass the flattened manifest to existing structural, one-of, and `verified_inputs` enforcement, and pass attributed active entries plus candidates only to value validation. The path sequence must remain:

1. `validatePathSecurity`;
2. existing `workspace-artifact-root` handling;
3. filesystem existence;
4. strictly-earlier exact-file provenance when the filesystem path is absent;
5. the unchanged `Input path "<key>" references non-existent file: <value>` error.

That ordering preserves the current traversal and cross-phase boundary and prevents provenance from becoming a path-security bypass (`.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput`, `validateInputsAgainstManifest`). `requiresVerification`, `validateVerifiedInputs`, and blueprint count/index continuity remain unchanged, so a provenance-satisfied key is still required in `verified_inputs` and a partial phase selection is still refused (`.claude/hooks/validation/validate-handoff-schema.ts` — `requiresVerification`, `validateVerifiedInputs`, `validateBlueprintContinuity`).

## 3. Make resolver reporting provenance-explicit

Remove the CLI's `selectedSubroutines[0]` manifest selection. When no test-injected manifest is supplied, `draft` should resolve the same attributed selection used by the validator; preserve the existing injected-manifest seam for synthetic resolver tests (`.claude/hooks/infrastructure/handoff-resolver.ts` — `ResolverInput`, `parseCliArgs`, `draft`). Run first-occurrence deduplication over attributed entries, not bare entries, and store attributed entries in the overlay lookup map.

In `resolveOverlayEntry` and `validateRemainingOverlayEntry`, run path security first, then accept an absent path only when the shared predicate succeeds. Add a narrow `ResolverSource` value such as `intra_phase_producer`; emit the field as `RESOLVED`, retain `verification_required: true`, and do not emit a filesystem verification action for that missing target. The report then distinguishes a wiring proof from an on-disk proof without pretending the resolver authors `verified_inputs` (`.claude/hooks/types/contracts.ts` — `ResolverSource`, `ResolverField`, `VerificationAction`; `.claude/workflow/orchestrator/handoff-drafting.md` — `ResolverReport` and anti-patterns).

Update `handoff-schema.md`, `invoke-contract.md`, and `handoff-drafting.md` together: the orchestrator may include a missing path in `verified_inputs` only when both resolver and validator derive the same strictly-earlier exact-file producer; every other ordinary path still requires filesystem proof. Delete the false warning-row claim rather than retaining two severity descriptions (`.claude/workflow/orchestrator/handoff-schema.md` — `## Warnings`, `### Input Verification (MANDATORY)`; `.claude/workflow/orchestrator/invoke-contract.md` — Steps 2-3; `.claude/workflow/orchestrator/handoff-drafting.md` — `ResolverReport`). State the trailing-slash directory convention in `skill-shape-contract.md` without changing frontmatter vocabulary (`.claude/workflow/skill-shape-contract.md` — subroutine output contract).

## 4. Separate focused behavior tests from the standing catalog audit

Extend the existing suites instead of adding a parallel test framework:

- `test-handoff-schema-verified-inputs.ts`: exact positive/negative predicate matrix and unchanged existence-error literals.
- `test-handoff-resolver.ts`: both SEO subroutines selected, `findings_path` absent, resolver source is intra-phase provenance; no producer remains `AMBIGUOUS`.
- `test-handoff-schema-subroutine-contracts.ts`: candidate diagnostics, output-parity preservation, blueprint continuity, and the standing shipped-blueprint audit.

These are the current homes for verified-input enforcement, resolver overlay behavior, and selected-subroutine contract/parity behavior respectively (`.claude/hooks/tests/test-handoff-schema-verified-inputs.ts`; `.claude/hooks/tests/test-handoff-resolver.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`).

For the standing audit, enumerate blueprint phases with the existing `parseBlueprintPhases` surface, select phases with at least two subroutines, resolve their attributed manifests, and construct validator-valid handoffs under blueprint state. Materialize only path prerequisites not proven intra-phase; never materialize an intra-phase target such as `findings.json`. Keep the inventory assertion separate from the property assertion, and separately print/assert the list of attempted directory-shaped provenance proofs is empty (`.claude/hooks/infrastructure/phase-actor.ts` — `parseBlueprintPhases`, `ParsedPhase`; `planning/plan.md` — D7).

## 5. Close D8 honestly before synthesis

Create or require a portable follow-up seed with a bounded name such as `output-directory-preexistence`. It should own the distinct contract question: how a future output directory carried as a subroutine input is represented without requiring the directory to pre-exist. Record the dependency in `implementation/plan.md`; do not reclassify `deliverable_dir`, broaden directory provenance, or create the directory in the SEO end-to-end fixture. The current issue can prove its exact-file provenance behavior independently, but its SEO acceptance criterion cannot be reported as passing until that companion contract supplies a legal real-run encoding (`planning/plan.md` — D8 and Acceptance Criterion 1).

# Risks

- **False authority from ordering mistakes.** Deduplicating before attribution, using `<=`, or accepting a same-index/later producer turns a consumer's own declaration into permission. Pin all three negative cases.
- **False authority from directory outputs.** `spider-findings-triage` currently declares `[deliverable_dir]` without a trailing slash, while the registry classifies shape solely from the raw declaration's trailing slash; tests must use an actual slash-terminated fixture to prove directory candidates stay rejected (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `outputs_written`; `.claude/hooks/infrastructure/subroutine-registry.ts` — `declaredOutputShape`).
- **Duplicate diagnostics.** Calling the collector once for parity and again for provenance would duplicate unresolved-placeholder and malformed-frontmatter errors. Collect once and pass the result.
- **Resolver/validator drift.** A resolver-only success still fails at spawn; a validator-only success remains undispatchable under Step 2. Both gates and their docs must land atomically (`.claude/workflow/orchestrator/invoke-contract.md` — Steps 2-3).
- **Layering cost.** `handoff-resolver.ts` importing exported pure helpers from the validator is an infrastructure-to-validation dependency. It is acceptable because D3 fixes that ownership, but the typecheck must confirm no import cycle; do not add a second helper module merely to hide the direction.
- **Catalog-audit brittleness.** A generated valid handoff needs deterministic values for non-path manifest types and active variants. Keep any semantic overrides explicit and phase-named; do not silently skip a phase that is hard to instantiate.
- **Checksum races.** Three issues share hook and blueprint surfaces. Refresh `.claude/hooks/checksums.json` only after the final shared-file content is present (`.claude/hooks/checksums.json`; `issues/open/output-declaration-unrepresentable/planning/plan.md` — D13).

# Simpler Alternative

Keep every new production helper in `validate-handoff-schema.ts`, export only the attributed selection resolver, candidate collector, and pure predicate, and add only one contract union literal for resolver reporting. Do not add a new module, schema field, frontmatter field, override, or path class. This is simpler than moving registry parsing or creating a provenance subsystem, while still satisfying the planning decision that both gates consume one implementation.

The superficially smaller alternative—special-case `findings_path` or allow missing verified paths—must be rejected. It duplicates one wiring instance and weakens the cross-phase guarantee rather than fixing the lost provenance that causes the defect (`.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — `outputs_written`).

# Checklist

- [ ] Resolve D8 negatively in the implementation brief, name the exact analysis directory, and record the follow-up seed/dependency without pre-creating the directory.
- [ ] Add typed attributed manifest selection while leaving `ManifestEntry` and `InputManifest` unchanged.
- [ ] Extract one declared-output candidate collector with producer indices and preserved diagnostics.
- [ ] Add one pure strictly-earlier, exact-normalized, file-shaped provenance predicate.
- [ ] Thread the attributed context through validator path checks after path security and filesystem existence.
- [ ] Preserve `verified_inputs`, existence-error text, blueprint exact-selection checks, and output parity.
- [ ] Replace first-subroutine resolver loading with the shared attributed selection.
- [ ] Preserve attribution through required-entry and overlay-map deduplication.
- [ ] Add provenance-explicit resolver reporting with no fake filesystem verification action.
- [ ] Add resolver and validator positives for the SEO pair with `findings.json` absent.
- [ ] Add negatives for no producer, same/later producer, wrong path, directory producer, unresolved placeholder, traversal, omitted verification key, optional supplied path, and partial selection.
- [ ] Add the separate 13-blueprint/216-phase/39-multi-subroutine inventory expectation and validator-valid property audit.
- [ ] Record non-conflict and landing order for both sibling issues before editing shared surfaces.
- [ ] Update the four contract documents and `.claude/docs/reference-index.md` rows.
- [ ] Refresh hook checksums last.
- [ ] Run `bun run hooks:typecheck`, the three focused test files, `bun run hooks:verify`, and `bun run contracts:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A materially improves the execution plan in five places: it proves the D8 gate negative with the concrete path, catches the resolver's substitution-snapshot dependency, identifies the validator's closed value-dispatch signature, corrects the test command forms, and makes duplicate-key attribution explicit. I adopt those findings. Three proposed consequences do not follow from the evidence and should remain explicit synthesis forks: pre-materializing `deliverable_dir` in the flagship fixture, overriding every injected resolver manifest whenever subroutines are selected, and moving the standing catalog audit out of its D7-owned test surface.

**R1 — D8's negative result is confirmed, but the proposed fixture cure contradicts the approved decision.** The concrete analysis destination is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`; the prior crawl writes `seo/<site-slug>/crawls/<timestamp>/`, and framework bootstrap creates only the workspace `deliverables` root (`.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `seo-spider-crawl`, `seo-analysis`; `.claude/hooks/infrastructure/ensure-spec-exists.ts` — workspace-scoped directory creation). Both analysis subroutines require the concrete destination as an ordinary `type: path`, and no strictly earlier selected subroutine produces it (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — `inputs.required`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `inputs.required`, `outputs_written`). Slot A is therefore right that D8 resolves negatively and that weakening strict ordering would be incorrect.

The follow-on recommendation is not compatible with D8. The approved planning decision says acceptance criterion 1 is evaluated against real prior-phase artifacts rather than a fixture that pre-creates the directory when the directory is absent at dispatch (`planning/plan.md` — D8). Calling the directory a "true external prerequisite" does not make it a prior-phase artifact; the live crawl still does not create it. The implementation brief should record the negative result, require the separate follow-up seed, mark the flagship real-flow criterion blocked by that dependency, and test this issue's exact-file provenance without claiming end-to-end SEO dispatch. It must not pre-create the directory and restate the criterion as passing, because that would hide the second undispatchable input instead of discharging the gate.

**R2 — Adopt the complete substitution snapshot before resolution order can affect provenance.** `validateSubroutineOutputParity` substitutes declared output templates against the complete handoff input map, while the resolver mutates `draftHandoff.inputs` entry by entry (`.claude/hooks/validation/validate-handoff-schema.ts` — `validateSubroutineOutputParity`; `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveRequiredEntries`, `resolveOverlayEntry`). The resolver already constructs a merged draft-plus-overlay input snapshot for active-variant evaluation before the loop (`.claude/hooks/infrastructure/handoff-resolver.ts` — `draft`). The output-candidate collector should consume that same complete snapshot once before required-entry resolution. This removes accidental dependence on manifest order and covers template keys supplied only through the overlay. Unresolved placeholders prove no provenance; only the validator's parity consumer emits the existing blocking diagnostic, so the resolver does not duplicate validator diagnostics.

**R3 — Adopt the narrow validator call-site change and the array negative, with one correction to the rationale.** `MANIFEST_VALUE_VALIDATORS` fixes every value validator to `(value, input)`, and `validateArrayPathItem` recursively calls `validatePathInput` (`.claude/hooks/validation/validate-handoff-schema.ts` — `ManifestValueValidator`, `MANIFEST_VALUE_VALIDATORS`, `validateArrayPathItem`, `validateManifestInput`). Giving `path` an explicit `validateManifestInput` branch is smaller than changing all eight signatures and leaves the shared contract types untouched. Array path items should retain unconditional existence behavior because no active decision authorizes provenance for `items_type: path`; add the negative case.

Slot A's statement that an array element is not associated with an attributed manifest entry is imprecise: the containing array entry still has a declaring subroutine index. The reason for refusing the exemption is approved scope, not an inability to attribute the entry. If array-item provenance is ever wanted, it requires a planning decision that defines verification and per-item reporting; it should not arrive accidentally through `validatePathInput` recursion.

**R4 — Concede the placement amendment, but preserve the validator's compatibility surface.** The live resolver imports only infrastructure and contract modules, while the registry already owns input-manifest loading, declared-output loading, placeholder substitution, shape classification, and path normalization (`.claude/hooks/infrastructure/handoff-resolver.ts` — import block; `.claude/hooks/infrastructure/subroutine-registry.ts` — exported loaders and declared-output helpers). That evidence outweighs my initial willingness to accept an `infrastructure -> validation` dependency. Put the attributed-selection builder, declared-output candidate collector, and pure provenance predicate in `subroutine-registry.ts`; keep `resolveEffectiveInputManifest` exported from `validate-handoff-schema.ts` as a compatibility wrapper over the attributed builder because another live caller already imports it (`.claude/hooks/pretool/declared-output-window.ts` — import block, `buildDeclaredOutputAuthority`). No new module and no `contracts.ts` change are needed.

This is a literal amendment to D3's placement sentence, not a silent implementation interpretation. The implementation synthesis must record it as such while preserving D1, D2, D4, and D5 unchanged.

**R5 — Reject unconditional derivation inside `draft`; preserve the explicit injected-manifest seam.** `ResolverInput.manifest` is an existing caller-supplied seam, and current resolver tests deliberately combine selected subroutines with injected manifests, including empty manifests for phase-identity cases (`.claude/hooks/infrastructure/handoff-resolver.ts` — `ResolverInput`; `.claude/hooks/tests/test-handoff-resolver.ts` — `subroutine manifest reports missing subroutine-declared inputs`, `explicit earlier Lens phase is valid while mockups refine is active`, `site review checkpoint permits the explicit earlier Astro annotation producer`). Always replacing that manifest when `subroutines` is non-empty silently changes the exported API and breaks those fixtures.

The smaller rule is deterministic: when `input.manifest` is supplied, treat it as the explicit injection; otherwise, if subroutines are selected, derive the attributed merged selection inside `draft`; otherwise load/use the skill manifest. Change `parseCliArgs` so it no longer injects `selectedSubroutines[0]` as though it were a complete selection (`.claude/hooks/infrastructure/handoff-resolver.ts` — `parseCliArgs`, `draft`). Production CLI drafting then cannot under-block later-subroutine inputs, while synthetic callers retain their existing seam. Slot A's named `test-fixture-consumer-state-isolation.ts` check is unrelated: that file tests `createHandoffValidationContext` and never calls the resolver or supplies `ResolverInput.manifest` (`.claude/hooks/tests/test-fixture-consumer-state-isolation.ts` — `injected fixture resolution is independent of a differing consumer blueprint`).

**R6 — Adopt the verification-command and checksum corrections, conditionally reject a package edit.** These suites use the repository test harness and are registered under `hooks:selftest` with the spec-sandbox preload; `bun test <file>` is not the repository's execution path (`package.json` — `hooks:selftest`, `hooks:verify:core`; `.claude/docs/framework-overview.md` — hook-test sandbox contract). Every focused command must use `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts <test-file>`. The checksum registry includes production and test TypeScript files, and its generator recursively hashes `.ts` below the hooks root (`.claude/hooks/checksums.json` — resolver, registry, validator, and focused-test rows; `.claude/hooks/scripts/generate-checksums.ts` — `getTsFiles`). Name `bun .claude/hooks/scripts/generate-checksums.ts`, refresh last, and include edited test files.

No `package.json` registration change is needed when the implementation extends the three existing registered suites, which both positions recommend (`package.json` — `hooks:selftest`). Add a selftest entry only if synthesis authorizes a genuinely new test file. Creating a file merely to justify registration would violate the plan's reuse constraint.

**R7 — Keep D7's standing audit home separate from the flagship end-to-end case.** Slot A conflates two tests. Acceptance criterion 1 requires a resolver-then-validator SEO example, and `test-handoff-resolver.ts` already owns both entry points and a copied temp project root (`.claude/hooks/tests/test-handoff-resolver.ts` — imports and temp-root setup). Put that focused end-to-end case there. D7 separately assigns the shipped-blueprint inventory and validator-valid property audit to the handoff-schema subroutine-contract suite, whose existing temp root already copies skills, schemas, workflow, workspaces, and extensions (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — temp-root setup). Keep that audit there.

This split satisfies both contracts without extracting a new shared harness and without duplicating setup. The catalog audit should report the D8-blocked `seo-analysis` case honestly rather than materialize its missing output directory; synthesis must decide whether the property assertion is blocked pending the follow-up or whether its property is narrowed to this issue's exact-file provenance. It must not quietly change the fixture boundary to force the approved all-phase assertion green.

**R8 — Adopt per-entry attribution, earliest-index resolver deduplication, and the shared-surface order.** The validator currently preserves duplicate manifest entries, while the resolver performs first-occurrence key deduplication (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`, `manifestInputsToValidate`; `.claude/hooks/infrastructure/handoff-resolver.ts` — `activeRequiredEntries`, `allManifestEntries`). Provenance must therefore be judged against each validator entry's declaring index, and resolver deduplication must preserve the earliest index before discarding duplicates. `deliverable_dir` is the live negative: an index-1 declaration cannot excuse the same key consumed at index 0.

The sibling overlap analysis is also adopted. Land the shared hook changes in an explicit order, regenerate checksums only after the final combined content, and rerun the focused suites plus full verification. Same-file adjacency is not semantic conflict, but it is enough to forbid parallel blind edits (`.claude/hooks/validation/validate-handoff-schema.ts` — `validateWorkspaceArtifactRoot`, `validatePathInput`; `.claude/hooks/checksums.json`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/skill-shape-contract.md`).

**Round-1 disposition.** Adopt F2, the narrow portion of F3, F4's placement amendment, F6, the checksum portion of F7, F9, and F10. Confirm F1's negative evidence but reject pre-materializing the missing directory. Reject F5's unconditional override in favor of an explicit injection/default-derivation rule. Split F8 so the SEO end-to-end case lives in the resolver suite while D7's catalog audit remains in the subroutine-contract suite. Those three remaining choices affect observable acceptance policy, the resolver's exported-call semantics, and test ownership, so they should be preserved for the configured `auto` round-2 classification after slot A's response.

### Rebuttal Round 2

This response is limited to the two choices frozen in `implementation-round2-01`.

**Fork I1 — Do not materialize the missing SEO analysis directory.** Planning D8 controls this choice directly: after a negative at-dispatch existence result, the directory is a separate defect and acceptance criterion 1 is evaluated against real prior-phase artifacts rather than a fixture that creates the missing directory (`planning/plan.md` — D8). The live crawl phase writes `seo/<site-slug>/crawls/<timestamp>/`, while `seo-analysis` targets `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`; workspace bootstrap creates only the parent `deliverables` root (`.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `seo-spider-crawl`, `seo-analysis`; `.claude/hooks/infrastructure/ensure-spec-exists.ts` — workspace-scoped directory creation). Materializing the analysis directory would therefore test a filesystem state the legal preceding flow does not produce.

The correct consequence is explicit blocking, not a green substitute. Implementation synthesis should record:

- `Status: Blocked`
- `Blocked by: output-directory-preexistence must establish a legal pre-dispatch contract for seo-analysis deliverable_dir.`
- `Unblocks when: the companion issue makes the analysis directory available through a real framework-owned or prior-phase path without weakening ordinary path verification.`

This issue can still specify and locally verify the shared exact-file provenance primitive with a minimal synthetic producer/consumer selection whose external prerequisites genuinely exist. It may also assert the negative real SEO case: `deliverable_dir` keeps the unchanged non-existent-path error even though `findings_path` has a strictly earlier producer. It must not report `seo-analysis` as resolver-then-validator positive, and the standing all-shipped-phase property cannot be claimed passing until the companion contract removes the real blocker. That preserves D2's strict ordering, D5's unchanged existence guarantee, D7's honest audit, and D8's real-artifact gate without fabricating either a file or a directory.

**Fork I2 — Reject a non-null injected manifest combined with selected subroutines.** The two fields are competing authorities. `ResolverInput` currently exposes `subroutines` and `manifest` independently, while `draft()` consumes only the supplied manifest and the CLI currently converts the first selected subroutine into that single manifest (`.claude/hooks/infrastructure/handoff-resolver.ts` — `ResolverInput`, `draft`, `parseCliArgs`). Allowing an injected manifest to override a non-empty selection preserves the exact bypass D4 is meant to remove: a caller can carry multiple selected subroutines while resolving inputs against a different or incomplete manifest.

The implementation should make the legal shapes explicit: selected subroutines derive their attributed manifests; manifest injection is available only when no subroutine selection is present. Represent that as a discriminated `ResolverInput` union where the selected-subroutine member has `manifest?: never`, retain `manifest?: InputManifest | null` only on the no-selection member, and add a specific runtime error for untyped callers that provide both a non-empty selection and a non-null manifest. An explicit `manifest: null` is not an injected manifest and may normalize to the normal derivation path.

The four current resolver tests that combine a selection with a manifest are migration evidence, not a reason to preserve the illegal state (`.claude/hooks/tests/test-handoff-resolver.ts` — `subroutine manifest reports missing subroutine-declared inputs`, `explicit earlier Lens phase is valid while mockups refine is active`, `site review checkpoint permits the explicit earlier Astro annotation producer`, `site review checkpoint permits the explicit earlier review deploy action`). Update the first to omit `manifest` and prove real selected-subroutine derivation. Update the three phase-identity cases to provide their legal manifest inputs or separate identity assertions from manifest injection; do not add a flag that re-authorizes the conflict. The flagship resolver test must pass both SEO subroutines and no injected manifest, then assert that later-subroutine inputs were derived. This makes a false-positive acceptance test structurally difficult and preserves the synthetic manifest seam for no-selection tests.

**Round-2 disposition.** Choose the no-materialization branch for I1 and the hard-error branch for I2. Both choices remove success-shaped fixtures: one refuses to manufacture the missing filesystem prerequisite, and the other refuses to manufacture a partial manifest authority. The resulting implementation plan is honest but blocked on the D8 companion issue before it can claim its real SEO and shipped-catalog acceptance gates.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Placeholder file created during portable seed import.
- 2026-08-07 — Slot B wrote the independent implementation position. D8 was discharged negatively: the crawl phase does not create the analysis `deliverable_dir`, so a separate follow-up contract is required and the SEO end-to-end criterion must not be passed with a pre-created fixture directory.
