# Planning Brief — Image Provenance Gate

Seed source: `issues/open/image-provenance-gate.md` (portable seeded framework issue report; imported, left untouched).

## User Intent Snapshot

**Requested change**
Close a framework verification blind spot: the image pipeline and its rendered image-slot verifier confirm that a wired image *exists and is safe*, but never that it is the *approved/correct* image. Teach the gate provenance so a production build that still ships `placeholder.svg` — or assets that do not trace to the approved design — fails or warns instead of passing green.

**Outcome sought**
A homepage (or any page) that renders placeholders, unfilled slots, or non-approved photos is caught at verification time, not by a human noticing after ship. "Approved design → assets" becomes an enforced link rather than a coincidence of whatever sits in a photos folder.

**Why this matters now**
A real production build shipped `placeholder.svg` in every homepage slot and passed the rendered image-slot coverage gate green. A later out-of-pipeline fill then sourced section images and logo from a stale, superseded export and self-verified against that wrong source. Both failures cleared every existing image gate, because a present file — placeholder or wrong-but-present — satisfies the same checks a correct asset does. The QA signal silently stopped meaning "correct."

**Constraints and exclusions**
Keep the change to *verification provenance* and *selection binding*. Do not expand into image optimization, formats, sizing, or a redesign of the asset pipeline, which already works for existence/safety. No consumer-app remediation (asset re-pointing, folder cleanup) is part of this issue. Preserve the existing narrow meaning of "canonical data source" (nav inventories); any design-asset provenance concept must be additive.

**Decision trigger**
The planning phase is decided when both consultants agree on (a) where the provenance assertion lands, (b) what authority it compares an image against, and (c) whether the "bind assets to the approved design" workstream ships now, ships as a scoped follow-on, or is deferred — given that the framework has no `client_selected` manifest field today.

## Scope

In scope (framework-owned surfaces only):

- **Primary — provenance/stand-in assertion.** Extend the rendered image-slot verifier (`image-slot-coverage`) and/or `dev-build-astro` `media-asset-integration` Step 6 so a production build that wires `placeholder.svg`, a known stand-in, or an asset that cannot be shown to trace to the approved design **fails or warns loudly** instead of classifying `RESOLVED` → PASS.
- **Secondary — approved-design → asset binding.** Make the asset set the build wires derive from, or be checkable against, the approved design rather than coincidentally matching a photos folder. The framework's real "approved design" surface is the **chosen variant HTML path** (see Doc/Code Tensions), not a `client_selected` manifest field.
- **Tertiary / optional — scratch-surface hygiene.** Give the zone model a way to mark `.exports/`/`.temp/` non-authoritative so a superseded export cannot shadow the canonical deliverable for out-of-pipeline work.

## Non-Goals

- Image optimization, formats, sizing, `<picture>`/`<source>`/`background-image`/`<svg><image>` parsing (the verifier's documented V1 limits stay V1 limits).
- Redesigning the media-manifest or the asset pipeline; it correctly handles existence/safety.
- Any consumer-app file edits, asset re-pointing, or per-project folder cleanup.
- Redefining "canonical data source"; a design-binary-asset provenance concept must be additive, not a redefinition.
- Satellite-network image auditing — that lane is owned separately by `test-audit-pbn-network/.../check-image-slots-and-exif.md` and is explicitly excluded from `image-slot-coverage`.

## Deliverables

- A provenance-aware classification/assertion in `image-slot-coverage` (and/or `media-asset-integration` Step 6) with documented PASS/FAIL/WARN semantics.
- Updated contracts: `image-slot-coverage/INDEX.md`, `resolve-src.md`/`src-resolution.ts`, `severity-rules.md`, `test-verify/subroutines/verify/image-coverage.md`.
- Fixture coverage under `image-slot-coverage/kit/fixtures/` proving placeholder/stand-in and (if in scope) untraceable-asset cases FAIL, and legitimate assets PASS.
- A decision on the "approved design → assets" authority and, if in scope, the handoff/threading change that carries the chosen-variant reference to the dev/verify surfaces.
- Documentation: the additive provenance/canonical-design-asset vocabulary, wherever it lands.

## Inputs Reviewed

- Seed report `issues/open/image-provenance-gate.md` (imported source material).
- Live verifier surfaces: `image-slot-coverage/INDEX.md`, `resolve-src.md`.
- Live pipeline: `dev-build-astro/subroutines/phases/media-asset-integration.md` (Step 6 blocking existence check), `image-prop-wiring.md` (HALT-on-missing only).
- Selection surface reality: `design-create-mockup/subroutines/finalize/variant-assembler.md`, website blueprints' "Chosen variant HTML path (client-selected from variant set)" handoff context.
- Schema: `_shared/schemas/media-manifest.md` (`media-manifest-v1`).
- Vocabulary surfaces: `canonical-data-sources.md`, `validation.md` (existing placeholder-detection layer), `framework-overview.md` (verification promise, zone model).

## Findings

1. **Existence ≠ provenance is real and lives in framework code.** `image-slot-coverage` classifies any local `src` that resolves to a present file under the built output as `RESOLVED` → PASS (`INDEX.md` Classification table; `resolve-src.md` does allowlist → unsafe-rejection → file-exists only). A wired `placeholder.svg` is a present, safe file → `RESOLVED` → PASS. `EMPTY` fires only when there is *no* `<img>` or an empty `src`. `media-asset-integration` Step 6 HALTs only on **missing** `public/` files. So placeholder and wrong-but-present assets clear every image gate.
2. **The framework does not itself ship `placeholder.svg` into website builds.** `image-prop-wiring` HALTs on missing required-slot sources (`IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_ASSET_MISSING`); Step 6 HALTs on `MISSING_ASSET`. The observed placeholder build therefore came from out-of-pipeline wiring or non-`requiresImage` slots. The framework-owned defect is precise: **the gate cannot distinguish an approved asset from a present stand-in.** It is not "the framework emits placeholders."
3. **The framework already has a placeholder instinct to extend.** `validation.md` lists "Placeholder detection" as a validation layer and asserts "placeholder text is not present in canonical deliverables"; `media-asset-integration` flags `generic`/`stock`/`placeholder` filename tokens with a WARN. A *rendered-image* stand-in assertion extends an existing framework instinct rather than inventing a foreign one.
4. **`client_selected` is not a framework contract.** It appears in no schema and in no mockup manifest; it surfaces only as the informal blueprint phrase "Chosen variant HTML path (client-selected from variant set)," passed as context to `design-create-components` — not to dev or verify. The `media-manifest-v1` asset set is generated from the **photos folder** (`/.spec/shared/business/media/photos/`) via `media/resolve-assets`, independent of which variant was chosen. So "bind assets to `client_selected`" cannot be implemented as written; the implementable equivalent is "trace wired/rendered images to the **chosen variant HTML's** referenced `<img src>` set," which the mockup pipeline already constrains to local `media_path` photos.
5. **A real authority for tracing already exists but is not threaded to the gate.** The chosen variant HTML enumerates exactly which images the approved design uses, and `variant-assembler` Step 6 already bans external/stock/placeholder URLs in mockups. The gap is that no handoff carries the chosen-variant reference into `media-asset-integration` / `image-prop-wiring` / `test-verify`, so the gate has nothing approved to compare against.
6. **Vocabulary gap confirmed.** `canonical-data-sources.md` defines "canonical" strictly for navigation-resident structured inventories rendered via composition `dataSource`. There is no canonical-source concept for approved design *binary* assets (images, logo).
7. **Adjacent silent-PASS hole.** `image-slot-coverage` documents that when no upstream source and no `data-slot="image"` markup declare a slot, it passes with zero slots (V1 Limits). Provenance work should not silently rely on that surface; it is a related but distinct weakness.

## Decision Framing (open forks for the consult round)

- **Fork A — where the assertion lands:** the shared `image-slot-coverage` verifier (render-time, post-build truth) vs `media-asset-integration` Step 6 (build-time, manifest-time) vs both.
- **Fork B — what "approved" is compared against:** a known stand-in / sentinel pattern set (cheap, catches the exact placeholder symptom, near-zero blast radius) vs the chosen-variant `<img src>` trace (catches wrong-but-present, but requires a handoff-schema change to thread the chosen-variant reference).
- **Fork C — FAIL vs WARN posture:** hard-FAIL placeholders/stand-ins vs WARN-loud, given false-positive risk on legitimate SVG/illustrative assets.
- **Fork D — scope of this issue:** ship primary now and split secondary binding into a follow-on issue, vs carry both here. Tertiary scratch governance is optional and likely a separate hygiene issue.

These forks are resolved by the two independent consultant positions plus one rebuttal round, then synthesis.

## Detailed Checklist

### Workstream 1 — Provenance assertion (primary)
- [ ] Decide assertion home(s): `image-slot-coverage/scripts/lib/classifier.ts` + `INDEX.md` classification table, and/or `media-asset-integration.md` Step 6.
- [ ] Define the new failing/ warning state (e.g., `STAND_IN` / `UNVERIFIED_PROVENANCE`) and its verdict in `severity-rules.md` and `INDEX.md`.
- [ ] Define the stand-in signal: known-placeholder filename/sentinel set (at minimum `placeholder.svg`; reuse the `generic`/`stock`/`placeholder` token instinct from Step 6).
- [ ] Wire the new verdict into the `test-verify` PASS threshold in `verify/image-coverage.md`.
- [ ] Confirm satellite-network exclusion still holds (no regression to `check-image-slots-and-exif`).
- [ ] Add fixtures under `kit/fixtures/`: `placeholder-stand-in-fail`, `legitimate-asset-pass`, plus any sentinel-config case; wire into `verify-fixtures.ts`.

### Workstream 2 — Approved-design → asset binding (secondary; pending Fork B/D)
- [ ] Decide the authority: chosen variant HTML `<img src>` set (the real framework selection surface) vs deferral.
- [ ] If in scope: define how the chosen-variant reference is threaded via handoff (blueprint "Context to pass" → `dev-build-astro` → `media-asset-integration`/`image-prop-wiring`/`test-verify`); name the handoff fields and the validating hook.
- [ ] Define the trace assertion: every wired/rendered image `src` traces to the chosen variant's referenced asset set (or is an allowlisted exception).
- [ ] Fixtures for traceable-pass and untraceable-wrong-asset-fail.

### Workstream 3 — Scratch-surface hygiene (tertiary; optional)
- [ ] Decide sentinel vs convention for marking `.exports/`/`.temp/` non-authoritative; or a verifier flag when an asset source sits outside the canonical deliverable path while a selection record exists.
- [ ] Likely split to a separate hygiene issue; record the decision either way.

### Workstream 4 — Vocabulary (additive)
- [ ] Add an additive "canonical design asset / approved-asset provenance" concept without redefining `canonical-data-sources.md`; decide its home doc.

### Verification & regression
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean.
- [ ] `image-slot-coverage` fixture harness green, including new provenance fixtures.
- [ ] No regression to existing `RESOLVED`/`KNOWN_EXTERNAL`/`EMPTY`/`BROKEN_SRC` classifications.
- [ ] Satellite-network blueprint path unaffected.

### Preservation constraints
- [ ] Existing existence/safety behavior unchanged for legitimate assets.
- [ ] `canonical-data-sources.md` narrow meaning preserved.
- [ ] No new shared public-copy primitive; no widening of `prep/media-asset-preparation`.

## Acceptance Criteria

- A production build that ships `placeholder.svg` (or unfilled slots) in any rendered image slot **fails or warns** at verification rather than passing green.
- A wired image that does not trace to the approved design's asset set is **surfaced**, not silently accepted (when the binding workstream is in scope).
- The asset authority is the framework's real selection surface (chosen variant HTML), not a non-existent `client_selected` manifest field.
- *(Optional)* A stale/superseded export cannot be mistaken for the canonical source — non-authoritative by convention or flagged by a check.

## Done Means

The image verification gate can tell "present" from "correct" for the placeholder case at minimum; the approved-design binding is either implemented against the chosen-variant authority or explicitly split into a scoped follow-on; the change stays within verification provenance and selection binding; and all hook/typecheck/fixture verification is green with no regression to existing image classifications or the satellite lane.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` — classification table; confirms `RESOLVED` PASS on any present file, so placeholders pass.
- `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — allowlist → unsafe-rejection → file-exists resolution; confirms no provenance check.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — Step 6 blocking existence check HALTs on missing only; `generic`/`stock`/`placeholder` filename-token WARN precedent.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` — HALT-on-missing-source/asset only; confirms the framework does not emit placeholders.
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md` — PASS only when slots resolve to `RESOLVED`/`KNOWN_EXTERNAL`.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` — selection is a client handoff; mockup `<img src>` must be local `media_path` paths, stock/placeholder URLs banned.

### Documentation

- `.claude/docs/reference-index.md` — lookup map for the image pipeline and verifier surfaces.
- `.claude/docs/llm-context.md` — zone model, deliverable model, issue-lifecycle vocabulary.
- `.claude/docs/framework-overview.md` — verification promise, three-zone model, deliverable model.
- `.claude/docs/validation.md` — existing "Placeholder detection" validation layer and canonical-deliverable placeholder-text check (the instinct an image assertion extends).
- `.claude/docs/canonical-data-sources.md` — narrow nav-inventory "canonical" definition; basis for the additive-vocabulary need.
- `.claude/skills/_shared/schemas/media-manifest.md` — `media-manifest-v1`; the asset authority derives from the photos folder, not the chosen variant.

### Workflow

- None read in full this turn. (`.claude/workflow/orchestrator.md` confirmed present for activation only.)

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — grounding configuration and `issues/` placement convention.
- `issues/.scripts/lifecycle.ts` — issue lifecycle law; used to write `state.yaml` via `createIssueState`.

## Doc/Code Tensions

- **Verification promise vs. resolver behavior (primary).** `framework-overview.md` and `validation.md` promise each phase's output is verified before the next relies on it, and the rendered image-slot gate sits in a verification phase. But `image-slot-coverage/INDEX.md` and `resolve-src.md` only verify existence + safety, and `media-asset-integration` Step 6 HALTs only on missing files. The gate's name and placement imply "the *right* image"; the resolver delivers "a *present* image." A placeholder or wrong asset passes green.
- **Seed `client_selected` vs. framework reality.** The seed treats `client_selected` (e.g., `variant-18`) as a framework-defined mockup-`manifest.yaml` contract bound to verification. The live framework has no such field anywhere; the selection surface is the informal blueprint phrase "Chosen variant HTML path (client-selected from variant set)," passed only to `design-create-components`, and `media-manifest-v1` derives its asset set from the photos folder independent of the chosen variant. **Resolved vocabulary:** the framework's authoritative "approved design" surface for asset provenance is the **chosen variant HTML path**; any binding must target that surface (and the photos it references), not a `client_selected` manifest field. The seed's `client_selected`/`.exports/` artifacts are consumer-app reality, not framework contracts.
- **"Canonical" vocabulary scope.** `canonical-data-sources.md` defines "canonical source" exclusively for navigation-resident structured inventories via composition `dataSource`. There is no canonical-source concept for approved design *binary* assets, so the framework has no term for "the authoritative source of the selected design's images/logo." Any new term must be additive.
- **Zone model vs. live scratch surfaces (secondary).** `framework-overview.md`/`architecture.md` assert a three-zone model where root holds real artifacts only, but live projects carry undeclared `.exports/`/`.temp/` design-asset surfaces the model neither names nor governs. This bites only out-of-pipeline work.

## Addendum Log

- Imported from seed `issues/open/image-provenance-gate.md`; canonical brief seeded with live-grounding findings. Surfaced the `client_selected` divergence: it is not a framework contract; the real selection surface is the chosen variant HTML path. Issue created at `P-draft`. Single-issue import (no series breakdown; recommendations are sequential and acceptance-coupled, and the operator requested a single issue).
