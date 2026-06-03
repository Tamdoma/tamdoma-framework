# Position

The seed is right about the defect and right about the three fixes. My independent contribution is to ground the *mechanism* in a primitive the gate already has, instead of introducing the "new handoff input or manifest contract" the seed leaves open.

The content-quality gate already optionally consumes a per-unit index. `runContentQuality` reads `unit_specs_path`, builds a `Map<output_relpath, UnitSpec>` via `buildSpecIndex`, and passes it into `validateContentDepth` (`.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`). That index is keyed by the same `relative(contentRoot, filePath)` path the proper-noun validator already computes (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`). So the framework already has a first-class, per-unit, writer-produced data surface threaded through `Step 0: Load Handoff` (`.claude/docs/framework-overview.md`) — the unit spec. Authoring provenance belongs there, not in a brand-new parallel input.

This reframes the three forks:

1. **Provenance.** Add one field to the `UnitSpec` contract — `authored: boolean` (or `provenance: 'authored' | 'preserved'`) — emitted upstream by `write-content`'s `prep/extract-unit-specs`, and have `proper-noun-source` scope honor the spec index the gate already builds. Demote `INSCOPE_PATH_PARTS` / `isInScope` (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) to the fallback used only when no spec index is supplied.
2. **Person-vs-brand.** Require a stronger person signal than `honorific + single capitalized token`, *and* allow brand exclusion sourced from the same evidence channel — but lead with the pattern tightening because it needs no new data.
3. **Conditional evidence.** Relax the `resolveProperNounEvidencePath` HALT (`.claude/skills/test-content-quality/scripts/content-quality-core.ts`) to fire only when an authored person/credential/affiliation *candidate is actually detected*, not merely when in-scope markdown exists.

# Recommended Direction

**Reuse the unit-spec index as the authoring-provenance carrier.** Concretely:

- Extend `UnitSpec` (`.claude/skills/test-content-quality/scripts/content-depth-core.ts`) with an explicit authored/preserved field, validated in `readUnitSpec` like the other required fields. Make `write-content`'s `prep/extract-unit-specs` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`) emit it — the gate consuming a field the writer never populates would leave scope on its directory fallback with no behavior change, so the producer must be wired in the same issue.
- In `proper-noun-core.ts`, scope `validateProperNounSources` and `hasInScopeMarkdown` to units the spec index marks authored. When no spec index is supplied, fall back to the current directory heuristic so legacy callers are unchanged. The framework gains an authored-vs-preserved contract through an existing primitive rather than a new one — the absence-of-primitive test the host-codebase rule demands is *not* met here, so no new handoff field is justified.
- For person-vs-brand: tighten `TITLE_PATTERN` / `extractCandidatesFromMarkdown` (`.claude/skills/test-content-quality/scripts/proper-noun-core.ts`) so `Dr. <single-capitalized-token>` is not auto-emitted as `person`, and let a brand surface set (derived from the same business/brand identity the evidence loader already reads via `inputs.business.name` / `inputs.brand.name`) exclude known product/brand forms. Keep brand surfaces distinct from person evidence records so a brand can never satisfy a person claim.
- For conditional evidence: measure "are there authored person candidates?" *after* authoring-scope filtering, then require evidence only if at least one survives. No authored claim → pass with no evidence surface; authored claim present but un-sourced → still FAIL, preserving `principles-write.md`'s "never invent a proper noun" (`.claude/skills/_principles/principles-write.md`).

This satisfies all five acceptance criteria with the lowest net new surface: one new spec field, one producer wire-up, scope honoring an index that is already built, a tightened pattern, and a gated HALT.

# Risks

- **Producer/consumer split (highest).** If the `UnitSpec` field is added but `extract-unit-specs` does not emit it, scope silently stays on the directory fallback and nothing changes for the reporting project. The fix must land producer + consumer together; a fixture must prove the authored flag actually narrows scope.
- **Overloading "missing spec."** Presence-in-index is *not* a clean authored signal: `content-depth-core.ts` already treats a missing spec as `no_spec_match` (fallback to directory inference), not as "not authored." That is why I recommend an explicit field rather than "authored iff a spec exists" — conflating the two would couple proper-noun scope to content-depth's fallback semantics.
- **Brand exclusion too broad.** A brand set that matches a real `Dr. <Person>` surname would suppress a claim the principle requires to fail. Brand exclusion must be exact-surface, evidence-distinct, and never widen to bare surnames.
- **Relaxation masking un-sourced claims.** If "no candidates" is measured before scope filtering or before brand exclusion, a genuine authored person-claim could be dropped. The gate must detect candidates within authored scope *after* brand exclusion and still require evidence for survivors.
- **Doc drift.** The proper-noun contract is undocumented at its linked surface (`.claude/docs/validation.md`); changing HALT/scope semantics without updating `proper-noun-source.md` and `run-content-quality.md` would deepen the existing Doc/Code tension.

# Simpler Alternative

If wiring `write-content` provenance is judged too large for one issue, the minimal viable subset that still unblocks the operator is **Workstream A + C only**: tighten person-vs-brand classification and gate the missing-evidence HALT on detected candidates. That alone stops the `Dr. <Brand>` false positive and the unsatisfiable-HALT, and lets authored copy with no person-claim pass. It does *not* satisfy "no violations for preserved units" when preserved copy cites real third-party people — that criterion strictly requires the provenance signal. So A+C is a partial unblock, not a complete fix; I record it as the fallback, not the recommendation, because the seed's acceptance criteria explicitly include the preserved-unit case.

# Checklist

- [ ] Confirm `extract-unit-specs` is the right producer and that it already emits one spec per authored unit (read the subroutine + a sample unit spec before committing to the index-reuse design).
- [ ] Add an explicit authored/preserved field to `UnitSpec` and validate it in `readUnitSpec` (`content-depth-core.ts`).
- [ ] Wire `write-content/prep/extract-unit-specs` to emit the field.
- [ ] Scope `validateProperNounSources` + `hasInScopeMarkdown` to authored units; keep `INSCOPE_PATH_PARTS` as the no-index fallback (`proper-noun-core.ts`).
- [ ] Tighten `TITLE_PATTERN` / candidate classification so `Dr. <single token>` is not auto-`person`; add evidence-distinct brand exclusion.
- [ ] Gate `resolveProperNounEvidencePath` HALT on a detected authored candidate (`content-quality-core.ts`).
- [ ] Update `proper-noun-source.md` + `run-content-quality.md` contracts and resolve the `validation.md` doc tension.
- [ ] Fixtures: preserved unit silent; brand `Dr. <Word>` silent; authored un-sourced person still FAILs; authored no-claim passes with no evidence path; all existing `proper-noun-*` fixtures green.
- [ ] `bun run hooks:typecheck` + `test/run-fixtures.ts` pass.

## Rebuttal Addendum

Pending rebuttal against Codex's independent position.

## Addendum Log

- First independent planning position written from `planning/plan.md` and live repo grounding (`proper-noun-core.ts`, `content-quality-core.ts`, `content-depth-core.ts`, `principles-write.md`, `reference-index.md`, `framework-overview.md`). Codex position pending; no rebuttal round yet.
