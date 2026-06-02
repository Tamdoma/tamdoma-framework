# Seeded Framework Issue

## User Intent Snapshot

The operator asked a downstream worker to populate a built site's homepage with "the images we used in the mockup." There was a single approved design variant on record. The operator's expectation was that the worker would source assets from the *approved* mockup — not from whatever image folder happened to be discoverable first.

## Observed Symptom

Two layers of the same failure appeared:

1. **The production build shipped placeholder images and passed verification.** Every homepage image slot rendered `placeholder.svg`, yet the rendered image-slot coverage gate (`test-verify`) reported green. The gate resolves a built `<img src>` by checking that the file *exists and is safe* — a placeholder satisfies both — so it never detects that an approved asset was never wired.

2. **An out-of-pipeline fill then sourced the wrong assets, also undetected.** When the slots were later populated by hand, the worker sourced section images and logo from a **stale, untracked scratch export** of a *superseded* mockup variant rather than the **client-selected** one, and self-verified against that same wrong source. The mockup deliverable's `manifest.yaml` recorded `client_selected: variant-18`; the worker resolved from an `.exports/` folder of an earlier variant. A wrong-but-present image clears the same gates a placeholder does — so the contradiction with the recorded selection produced no signal.

## Expected Behavior

The framework already has an image pipeline (`dev-build-astro` media-asset-integration → image-prop-wiring → page-assembly) and a rendered image-slot verifier. The gap is *what they verify*. Expected:

- Image verification should confirm **provenance and completeness**, not only existence — a production build that still ships `placeholder.svg` (or assets that do not trace to the client-selected design) should fail or warn loudly, not pass green.
- Asset assignment should be **bound to `client_selected`**: the approved variant's referenced images should be the authoritative source set, so "approved design → assets" is an enforced link rather than a coincidence of whatever sits in a photos folder.

## Violated Framework Intent

The framework's core promise is that **each phase's output is verified before the next phase relies on it** (validation.md; the orchestrator's verification phases). For images that promise is only partially kept: the rendered image-slot gate confirms a wired image *exists and is safe* (`image-slot-coverage/resolve-src.md`), and media-asset-integration Step 6 HALTs only on *missing* files — but neither confirms the image is the *approved* one.

A second intent (framework-overview.md, architecture.md) is that **workspace deliverables are canonical project truth** and the mockup deliverable records the approved variant via `client_selected`. Nothing binds that record to asset assignment or to verification. So a build can satisfy every gate while showing placeholders or the wrong photos.

## Why This Is Framework-Owned

The framework can close this defect without consumer-app internals:

- The image pipeline and the rendered image-slot verifier are **framework-owned surfaces** (`dev-build-astro` subroutines; the shared `image-slot-coverage` library). Adding a provenance/placeholder assertion is a change to framework code, not app code.
- The canonical selection record (`client_selected` in the mockup manifest) is a **framework-defined deliverable contract**. Whether asset assignment derives from it is a framework decision.
- The framework's zone model (`.claude` / `.spec` / root output) is **silent on undeclared scratch surfaces** (`.exports/`, `.temp/`) that persist superseded variant exports under authoritative-sounding names. (Secondary; see below.)

This is **mixed ownership**: the framework has the real defects (below), and the consumer app also needed local cleanup (re-point assets to the selected variant) — but per this skill's rules, only the framework-owned systemic issue is captured here, and app-local remediation is explicitly out of scope.

## Broken Systemic Contract

**The image pipeline and its verifier validate existence and safety, not provenance — so placeholder or wrong-but-present assets pass verification green. The recorded design selection (`client_selected`) is never bound to asset assignment or to that verification.**

**Primary gap — existence ≠ provenance (confirmed in code):**

- `image-slot-coverage/resolve-src.md` resolves a built `<img src>` by allowlist match → unsafe-form rejection → file-exists-under-`dist` → else `BROKEN_SRC`. It asks "does this resolve to a safe, present file?" — never "is this the approved asset?"
- `dev-build-astro` media-asset-integration Step 6 is a *blocking* check, but it only HALTs on **missing** manifest assets; a placeholder or wrong image that exists passes.
- Net: a production build can ship `placeholder.svg` in every slot, or the wrong photos, and clear every image gate. The QA signal silently stops meaning "correct."

**Secondary gap — selection recorded but not bound:**

- `client_selected` in the mockup manifest is authoritative, but nothing derives the media-manifest's asset set from the selected variant's referenced images, and no rule routes an asset consumer through it. The "approved design → assets" link is absent at the point assets enter the pipeline.

**Tertiary gap — undeclared scratch zones (lower priority):**

- The zone model never names or quarantines `.exports/` and `.temp/`, so a superseded export can shadow the canonical deliverable for any *out-of-pipeline* worker. This only bites work that happens outside the verified pipeline.

Note also a vocabulary gap: `canonical-data-sources.md` defines "canonical" narrowly — for navigation-resident structured inventories rendered via composition `dataSource`. There is **no analogous canonical-source concept for design binary assets** (images, logos).

## Scope Of The Framework Problem

In scope (framework):

- A **provenance/placeholder assertion** added to the rendered image-slot verifier (and/or media-asset-integration), so production builds shipping placeholders or non-approved assets fail or warn rather than pass green. *(Primary.)*
- **Binding asset assignment to `client_selected`**: derive the authoritative asset set from the selected variant's referenced images. *(Secondary.)*
- Lightweight **governance of scratch surfaces** (`.exports/`, `.temp/`) so superseded exports cannot shadow the canonical deliverable. *(Tertiary / optional hygiene.)*

Out of scope:

- Any consumer-app file edits, asset re-pointing, or per-project folder cleanup.
- Image optimization, formats, sizing, or styling.
- The visual/design correctness of any specific variant.

## Recommended Direction

1. **Teach the image gate provenance, not just existence (primary, cheap).** Extend the rendered image-slot verifier (`image-slot-coverage`) and/or media-asset-integration Step 6 so a production build that still wires `placeholder.svg` — or wires assets that do not trace to the client-selected design's asset inventory — fails or warns loudly. This single change would have caught the original symptom at QA time.

2. **Bind asset assignment to `client_selected` (secondary).** Derive the media-manifest's authoritative asset set from the images the selected mockup variant references, so "approved design → assets" is an enforced link rather than coincidence of a photos folder.

3. **Govern scratch surfaces (tertiary / optional).** Mark `.exports/` and `.temp/` non-canonical (sentinel or convention), or have a verifier flag asset sources outside the canonical deliverable path when a `client_selected` record exists.

## Acceptance Criteria

- A production build that still ships `placeholder.svg` (or unfilled slots) in any rendered image slot **fails or warns** at verification rather than passing green.
- A wired image that does not trace to the client-selected design's asset set is **surfaced**, not silently accepted.
- Asset assignment derives its authoritative source set from the `client_selected` variant.
- *(Optional)* A stale/superseded export cannot be mistaken for the canonical source — it is non-authoritative by convention or flagged by a check.

## Constraints And Exclusions

- No consumer-app remediation is part of this issue; the app-local re-pointing was handled separately and is excluded.
- Keep the change to *verification provenance* and *selection binding* — do not expand into image optimization, formats, sizing, or a redesign of the asset pipeline, which already works for existence/safety.
- Preserve the existing narrow meaning of "canonical data source" (nav inventories); any design-asset provenance concept must be additive, not a redefinition.

## Sanitized Evidence Summary

- A production build shipped placeholder images in every homepage slot and passed the rendered image-slot coverage gate green; the resolver (`image-slot-coverage/resolve-src.md`) checks existence and safety only, and media-asset-integration Step 6 HALTs only on *missing* assets.
- A later out-of-pipeline fill sourced images and logo from a stale, untracked export of a superseded variant — disagreeing with the deliverable manifest's `client_selected` — and self-verified against that wrong source; a wrong-but-present image clears the same gates a placeholder does.
- The workflow pattern that revealed the bug: "consume the approved design's assets," with the selection recorded by `client_selected`, but neither asset assignment nor image verification bound to that record.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — media-manifest consumption and the Step 6 *blocking existence* check; confirms the gate halts on missing assets only, not wrong/placeholder ones.
- `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — rendered image-slot src resolution (allowlist / safety / file-existence); confirms there is no provenance check.
- (`design-create-mockup` is named only as the producing skill of the manifest; its SKILL.md was not read.)

### Documentation

- `.claude/docs/framework-overview.md` — deliverable model, phase/handoff/skill execution hierarchy, canonical project-truth zone, verification promise.
- `.claude/docs/architecture.md` — zone ownership model, deliverable placement, handoff placement, "root holds real artifacts only."
- `.claude/docs/canonical-data-sources.md` — existing (narrow) canonical-source contract for nav inventories; basis for the vocabulary gap noted.
- `.claude/docs/input-manifests.md` — declared handoff input contracts and hook enforcement of required inputs.
- `.claude/docs/reference-index.md` — used to locate the image pipeline, the image-slot verifier, and the asset-flow surfaces.

### Workflow

- None read in full this turn. (`.claude/workflow/orchestrator.md` confirmed present for activation only.)

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — observed for `issues/` placement convention only; not read as contract.

## Doc/Code Tensions

- **Verification promise vs. resolver behavior (primary).** The rendered image-slot coverage gate sits in the verification phase as if it verifies images, but `image-slot-coverage/resolve-src.md` only checks existence and safety, and media-asset-integration Step 6 only HALTs on *missing* assets. The gate's name and placement imply more correctness (the *right* image) than the resolver delivers (a *present* image) — so a placeholder or wrong asset passes green.
- **"Canonical" vocabulary scope.** `canonical-data-sources.md` defines "canonical source" exclusively for navigation-resident structured inventories rendered via composition `dataSource`. There is no canonical-source concept for approved design *binary* assets, so the framework vocabulary has no term for "the authoritative source of the selected mockup's images/logo."
- **Zone model vs. live scratch surfaces (secondary).** `architecture.md` asserts a three-zone model (`.claude` / `.spec` / root output) and that the root holds "real artifact files only," but live projects carry undeclared `.exports/` and `.temp/` design-asset surfaces the model neither names nor governs.
