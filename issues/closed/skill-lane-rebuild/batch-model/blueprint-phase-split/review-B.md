---
issue: blueprint-phase-split
slot: B
phase: check.review
verdict: fix
---

# Review B — blueprint-phase-split

Diff reviewed: `8e08c59d1..f1de65ab` (41 files, +1059/−714).

Verified clean: `repairs_with` parsing in `phase-actor.ts`, `resolveBlueprintPhase` widening in `validate-handoff-schema.ts`, schema doc, `validate-producer-consumer-bindings` batch-parent input resolution, all four prep/exec/finalize triples per website blueprint, `route:` conversion, mandate-test updates, `parallel-with-phase-flow` index updates, new `blueprint-phase-split.test.ts`, `sync-manifest.md` finalize subroutine. Repair handoffs cannot wrongly advance gates (`getMatchedPhaseIndex` requires `phase.skill === skillName`). Satellite test passes because `normalizePhase` drops `route` before comparison.

## Fix findings

### F1 — `meta-create-blueprint` self-contradicts on `subroutines`

`.claude/skills/meta-create-blueprint/SKILL.md`. The leaf added "Never emit a `subroutines:` key on a phase" but left the old contract intact: the Dispatch section still states non-empty `handoff.subroutines` arrays execute exact targets, and the Validation Checklist still requires hard-pinned phases to include a non-empty ordered `subroutines` array and delegated phases to omit `subroutines`. The skill now simultaneously forbids and requires the same key. Any blueprint authored per the checklist fails the new rule; authored per the new rule fails the checklist.

Repair: rewrite the Dispatch bullet and the two checklist rows to the `route:` model (hard-pinned phases carry `route`, delegated phases omit it).

### F2 — Blueprint prose still dispatches with `subroutines:` handoff keys

The handoff schema no longer accepts `subroutines`; `route` is the only dispatch field. The leaf rewrote these files but left invalid documented dispatches:

- `local-business-website.md:807` — accepted handoff JSON example carries `"subroutines": ["phases/whole-skill-mockup-refine"]`.
- `local-business-website.md:782,829` — checkpoint contracts dispatch `dev-lens-connector` with `subroutines: [connectors/pull]` / `[connectors/resolve]`.
- `national-brand-website.md:801,826,848` — same three patterns.
- `docs/reference-index.md` / `extension-composition.md` — handoff JSON example still contains `"subroutines": [...]`.

Repair: replace `subroutines:` with `route:` in the examples and prose, matching the converted frontmatter.

### F3 — Site-annotations fix loop dispatches into a batch phase

`local-business-website.md:1041`. The documented fix loop dispatches explicit-earlier `development-page-assembly` with `targeted/apply-site-annotations`. Post-split that phase's skill is `dev-assemble-batch`, so a `dev-build-astro`/`targeted/apply-site-annotations` dispatch cannot resolve to it — the loop as written is unrunnable. This flow was valid before the split; the leaf broke it without providing a replacement path.

Repair (minimal): add a `site-annotations` repair kind to `dev-assemble-batch` covering `targeted/apply-site-annotations`, set `repairs_with: dev-assemble-batch` on the gate phase, and repoint the loop prose at the repair dispatch. Alternative: rewrite the loop to dispatch the batch phase directly with the annotation inputs.

## Nit findings

- N1 — `blueprint.schema.yaml` `parallelizable` description still says it requires `unit_execution`/`parallel_mode`; batch skills satisfy it via `batch:`.
- N2 — `_template.md` `development-page-assembly` example still uses `dev-build-astro` unsplit, inconsistent with the triple model the template now teaches.
- N3 — `phase-decomposition-rules.md` SPLIT-01 unchanged though plan step 25 named the prep/exec/finalize triple; existing wording is generic enough to pass.
- N4 — `verification-gates.json` `phases: ["development"]` is a dead reference (pre-existing).
- N5 — `input-resolution.md` documents the removed `--subroutines` flag (pre-existing, out of scope).
- N6 — Worker 4 reported editing `test-satellite-network-blueprint.ts`; no edit was needed since `normalizePhase` whitelists fields. Harmless.

## Verdict

**Fix.** F1–F3 are concrete defects: a self-contradictory authoring contract, documented dispatches the validator rejects, and a fix loop the split made unrunnable.
