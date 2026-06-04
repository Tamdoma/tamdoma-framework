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
The planning phase is decided when both consultants agree on (a) where the provenance assertion lands, (b) what authority it compares an image against, and (c) whether the "bind assets to the approved design" workstream ships now, ships as a scoped follow-on, or is deferred. **Resolved at synthesis** (see `## Decision`): both tiers ship in this issue, sequenced Tier 1 → Tier 2, enforced in `image-slot-coverage`, with the approved-design authority carried by the existing `fidelity_sources` handoff.

## Scope

In scope (framework-owned surfaces only):

- **Primary — provenance/stand-in assertion.** Extend the rendered image-slot verifier (`image-slot-coverage`) so a production build that wires `placeholder.svg`, a known stand-in, or an asset that cannot be shown to trace to the approved design **fails** instead of classifying `RESOLVED` → PASS. `dev-build-astro` `media-asset-integration` Step 6 keeps only a cheap early WARN on its owned manifest paths; it is not the authoritative gate (it cannot see out-of-pipeline fills or final rendered HTML).
- **Secondary — approved-design → asset binding.** Make the asset set the build wires checkable against the approved design rather than coincidentally matching a photos folder. The framework's real "approved design" surface is the **chosen variant HTML**, carried by the existing `fidelity_sources` handoff convention, not a `client_selected` manifest field (see Doc/Code Tensions).
- **Tertiary / out of scope here — scratch-surface hygiene.** Marking `.exports/`/`.temp/` non-authoritative is deferred to a separate optional hygiene issue; chosen-variant authority is the framework-owned fix for stale-export drift, so scratch policing is not needed inside this gate.

## Non-Goals

- Image optimization, formats, sizing, `<picture>`/`<source>`/`background-image`/`<svg><image>` parsing (the verifier's documented V1 limits stay V1 limits).
- Redesigning the media-manifest or the asset pipeline; it correctly handles existence/safety.
- Any consumer-app file edits, asset re-pointing, or per-project folder cleanup.
- Redefining "canonical data source"; a design-binary-asset provenance concept must be additive, not a redefinition.
- Satellite-network image auditing — that lane is owned separately by `test-audit-pbn-network/.../check-image-slots-and-exif.md` and is explicitly excluded from `image-slot-coverage`.
- Perceptual/EXIF/dimension matching for the approved-source trace; trace is normalized-`src`-set membership only.
- Closing the silent-zero-slots hole (Finding 7); it is a related but distinct weakness, not part of this issue.

## Deliverables

- A provenance-aware classification in `image-slot-coverage` with documented PASS/FAIL semantics: two failing classifications `STAND_IN_SRC` (Tier 1) and `UNAPPROVED_SRC` (Tier 2).
- An optional approved-source input on `CoverageContext` / `readCoverageContext`, derived from `fidelity_sources`, plus a separately-named local-provenance exception input modeled on the allowlist pattern, plus an authority-absent report field.
- Updated contracts: `image-slot-coverage/INDEX.md`, `resolve-src.md`, `severity-rules.md`, `test-verify/subroutines/verify/image-coverage.md` and `test-verify/SKILL.md` (advertised contract says provenance, not only resolution).
- Fixture coverage under `image-slot-coverage/kit/fixtures/` proving placeholder/stand-in FAIL, untraceable-asset FAIL, legitimate-asset PASS, traceable-asset PASS, and allowlisted-exception PASS.
- The handoff-schema/blueprint text update that names `fidelity_sources` as the derivation source for approved image sources at render verification.
- Documentation: the additive approved-design-asset provenance vocabulary, wherever it lands.

## Inputs Reviewed

- Seed report `issues/open/image-provenance-gate.md` (imported source material).
- Live verifier surfaces: `image-slot-coverage/INDEX.md`, `resolve-src.md`, and `scripts/lib/` — `types.ts`, `classifier.ts`, `src-resolution.ts`, `report-emitter.ts`, `handoff.ts`, `severity-rules.md`.
- Live pipeline: `dev-build-astro/subroutines/phases/media-asset-integration.md` (Step 6 blocking existence check), `image-prop-wiring.md` (HALT-on-missing only), `page-assembly.md` (Page-Assembly Authority Convention).
- Selection surface reality: `design-create-mockup/subroutines/finalize/variant-assembler.md`; the `fidelity_sources` convention in `.claude/workflow/orchestrator/handoff-schema.md`.
- Schema: `_shared/schemas/media-manifest.md` (`media-manifest-v1`).
- Vocabulary surfaces: `canonical-data-sources.md`, `validation.md` (existing placeholder-detection layer), `framework-overview.md` (verification promise, zone model).

## Findings

1. **Existence ≠ provenance is real and lives in framework code.** `image-slot-coverage` classifies any local `src` that resolves to a present file under the built output as `RESOLVED` → PASS (`INDEX.md` Classification table; `resolve-src.md`/`src-resolution.ts` do allowlist → unsafe-rejection → file-exists only). A wired `placeholder.svg` is a present, safe file → `RESOLVED` → PASS. `EMPTY` fires only when there is *no* `<img>` or an empty `src`. `media-asset-integration` Step 6 HALTs only on **missing** `public/` files. So placeholder and wrong-but-present assets clear every image gate.
2. **The framework does not itself ship `placeholder.svg` into website builds.** `image-prop-wiring` HALTs on missing required-slot sources (`IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_ASSET_MISSING`); Step 6 HALTs on `MISSING_ASSET`. The observed placeholder build therefore came from out-of-pipeline wiring or non-`requiresImage` slots. The framework-owned defect is precise: **the gate cannot distinguish an approved asset from a present stand-in.** It is not "the framework emits placeholders."
3. **The framework already has a placeholder instinct to extend.** `validation.md` lists "Placeholder detection" as a validation layer and asserts "placeholder text is not present in canonical deliverables"; `media-asset-integration` flags `generic`/`stock`/`placeholder` filename tokens with a WARN. A *rendered-image* stand-in assertion extends an existing framework instinct rather than inventing a foreign one.
4. **`client_selected` is not a framework contract.** It appears in no schema and in no mockup manifest; it surfaces only as the informal blueprint phrase "Chosen variant HTML path (client-selected from variant set)." The `media-manifest-v1` asset set is generated from the **photos folder** via `media/resolve-assets`, independent of which variant was chosen. So "bind assets to `client_selected`" cannot be implemented as written; the implementable equivalent is "trace wired/rendered images to the **chosen variant HTML's** referenced `<img src>` set."
5. **A real authority for tracing already exists and is threaded further than first credited.** The chosen variant HTML enumerates exactly which images the approved design uses, and `variant-assembler` Step 6 already bans external/stock/placeholder URLs in mockups. The `fidelity_sources` handoff field carries "the authoritative HTML artifact path(s) the receiving skill must preserve verbatim," populated `design-create-mockup → design-create-components` with the chosen mockup/variant HTML and carried into page-assembly under the Page-Assembly Authority Convention (`.claude/workflow/orchestrator/handoff-schema.md`). The remaining gap is the last hop: the verifier does not see `fidelity_sources` — `readCoverageContext` builds `CoverageContext` from the test-verify and producer handoffs, and neither `TestVerifyInputs` nor `CoverageContext` carries an approved-src set (`handoff.ts`; `types.ts`).
6. **Vocabulary gap confirmed.** `canonical-data-sources.md` defines "canonical" strictly for navigation-resident structured inventories rendered via composition `dataSource`. There is no canonical-source concept for approved design *binary* assets (images, logo).
7. **Adjacent silent-PASS hole.** `image-slot-coverage` documents that when no upstream source and no `data-slot="image"` markup declare a slot, it passes with zero slots (V1 Limits). Provenance work should not silently rely on that surface; it is a related but distinct weakness, out of scope here.
8. **The verdict pipeline is classification-driven and binary.** `classifyCoverage` builds `findings` by filtering classifications to `EMPTY || BROKEN_SRC` (`classifier.ts:18`); `finding()` derives the `FAIL:`/`PASS:` citation prefix from that same pair (`classifier.ts:86`); `buildReport` returns `verdict: citations.length === 0 ? 'PASS' : 'FAIL'` (`report-emitter.ts:8`). So (a) making a new classification fail requires editing **both** the `findings` filter and the citation branch, and (b) the verdict is binary on citation count — a second failing enum state carries no verdict-precedence cost. `severity-rules.md` already documents three same-verdict FAIL states (`EMPTY`, `BROKEN_SRC`, `IMAGE_COVERAGE_NO_DIST`), so two provenance FAIL states follow an established pattern.

## Judge Synthesis

Two consultants ran independent positions, one rebuttal round, and — on operator request — a second rebuttal round. By the end the positions converged; what follows resolves each fork on evidence, not authorship.

### Fork A — where the assertion lands (RESOLVED: `image-slot-coverage` verifier)

Both consultants agree the authoritative gate is the render-time verifier, with `media-asset-integration` Step 6 retained only as a cheap early WARN on its owned manifest paths. The original placeholder build passed *the verifier* green, and Step 6 is manifest-time — it structurally cannot see an out-of-pipeline fill or the final rendered HTML, which was the second half of the seed's failure. Synthesis adopts this; no Step-6-only fix.

### Fork B — what "approved" is compared against (RESOLVED: two tiers, both in-issue)

Claude's independent position split the approved-design trace into a follow-on issue on blast-radius grounds; Codex held it in-issue from the start. Claude's first rebuttal withdrew the multi-hop framing after confirming `fidelity_sources` already reaches dev page-assembly, then accepted carrying Tier 2 in this issue conditioned on Tier 1 shipping first. Both tiers ship here:

- **Tier 1 — sentinel (`STAND_IN_SRC`).** A rendered local `src` that resolves to a present file but matches the sentinel set classifies `STAND_IN_SRC` → FAIL instead of `RESOLVED` → PASS. Sentinel set: `placeholder.svg` always; `placeholder`/`stock`/`generic` filename tokens scoped to local image slots (path-aware, not arbitrary text) to avoid a naming-style gate. No new inputs; near-zero blast radius; closes the exact production symptom.
- **Tier 2 — approved-source trace (`UNAPPROVED_SRC`).** When the optional approved-source input is present, a rendered local image whose normalized `src` does not trace to the approved set (and is not an allowlisted design-exception) classifies `UNAPPROVED_SRC` → FAIL. When the input is absent, Tier 2 degrades to sentinel-only so legitimate builds never false-fail. Authority is the chosen variant HTML via `fidelity_sources`; the verifier gains one explicit optional input on `CoverageContext`/`readCoverageContext`, following the same extension point `known_external_allowlist` already uses.

### Fork C — FAIL vs WARN posture (RESOLVED: hard FAIL at render-verify)

Both consultants agree: hard FAIL for `STAND_IN_SRC` and for `UNAPPROVED_SRC` (when authority is present). Render verification is too late for a quiet warning — once `development-render-verify` passes, the operator believes the page is shippable. The only WARN stays in Step 6 for manifest-level token confidence. Placeholders are never legitimate in a production build.

### Fork D — scope of this issue (RESOLVED: both tiers here; scratch + vocabulary handled)

Both tiers ship in this issue, Tier 1 first as the independently-acceptance-tested spine, Tier 2 staged immediately behind it. Scratch-surface hygiene (`.exports/`/`.temp/`) is a separate optional issue. Vocabulary stays additive; `canonical-data-sources.md` is preserved.

### Residual fork resolved this round — enum cardinality (RESOLVED: two tier-aligned states)

Claude's first rebuttal held a single `STAND_IN` classification with two remediation citations, fearing severity-table drift from a second enum state. Grounding that worry against the emitter dissolves it: the verdict is `citations.length === 0 ? PASS : FAIL` (`report-emitter.ts:8`), so a sentinel stand-in and an unapproved-but-real photo produce the identical FAIL verdict regardless of how many classifications exist — there is no verdict precedence to drift. Meanwhile `classification` is a structured field consumers and fixtures key on (`types.ts`; `classifier.ts`), and the two failures carry operationally different operator actions (*remove the placeholder* vs *re-point to the approved asset*). Claude yielded to Codex's two-state outcome. Decision: **two classifications**, named `STAND_IN_SRC` and `UNAPPROVED_SRC` for consistency with the existing `BROKEN_SRC` `_SRC` convention, **tier-aligned** — `STAND_IN_SRC` lands with Tier 1; `UNAPPROVED_SRC` is wired live only when Tier 2's input exists, not introduced as a dead enum value ahead of its trigger. To keep verdict handling DRY, centralize the fail-classification set rather than collapsing the report vocabulary.

### Exception path (RESOLVED: separately-named, allowlist *pattern* only)

Both consultants agree: reuse the allowlist *pattern* (a typed entry list with a dedicated parser like `allowlistField`), but **not** `known_external_allowlist` itself. Its matcher is external-URL-scoped — a `prefix` entry is a raw `startsWith`, a `host` entry requires `^https?://` + URL parse (`src-resolution.ts:54-61`) — so a legitimately off-design *local* asset (icon, decorative SVG) cannot be expressed without distorting the allowlist's meaning. The local-provenance exception is a separately-named input so "external source allowed" (`KNOWN_EXTERNAL` PASS) and "local asset intentionally outside the chosen design set" stay distinct states in the report.

### Authority-absent visibility (RESOLVED: explicit report field)

Both consultants flag the same risk: if the approved-source input is missing, the verifier silently drops back to existence-only and the QA signal quietly weakens again. The report is a structured object the emitter serializes verbatim (`report-emitter.ts`), so an explicit authority-absent field (e.g., `approved_authority: present | absent`) costs one report key and makes "provenance not checked this run" legible at `development-render-verify` instead of indistinguishable from "provenance passed."

## Decision

Ship a provenance-aware `image-slot-coverage` verifier with two tier-aligned failing classifications, both in this issue, sequenced Tier 1 → Tier 2.

1. **Enforcement home:** `image-slot-coverage` verifier (render-time, post-build). Step 6 keeps a cheap early WARN only; no behavior change to its existing HALTs.
2. **`STAND_IN_SRC` (Tier 1):** sentinel match over the resolved local `src` → FAIL. Sentinel set `placeholder.svg` (always) plus `placeholder`/`stock`/`generic` tokens scoped to local image slots. No new inputs.
3. **`UNAPPROVED_SRC` (Tier 2):** when the approved-source input is present, a local rendered `src` not tracing to the approved set (and not an allowlisted design-exception) → FAIL. Absent input → sentinel-only, no false-fail. Added in this issue, wired live with the Tier 2 input.
4. **Approved-source authority:** chosen variant HTML via the existing `fidelity_sources` convention; one explicit optional input on `CoverageContext`/`readCoverageContext` (derived approved-`src` set), not a new `client_selected` field and not rediscovery from `.exports/`/`.temp/`.
5. **Exception path:** a separately-named local-provenance exception input, modeled on the allowlist pattern's typed-list + parser shape; do not overload `known_external_allowlist`.
6. **Authority-absent visibility:** explicit report field so a missing approved-source input is visible at render-verify.
7. **Posture:** hard FAIL for both classes; the only WARN stays in Step 6. Centralize the fail-classification set to keep the verdict DRY (must update both `classifier.ts:18` and `classifier.ts:86`).
8. **Out of scope:** scratch-surface hygiene (separate optional issue); the silent-zero-slots hole; vocabulary stays additive.

No operator decision fork remains. The phase awaits approval to begin implementation planning.

## Detailed Checklist

### Workstream 1 — Tier 1 sentinel provenance (`STAND_IN_SRC`)
- [ ] Add `STAND_IN_SRC` to `SlotClassification` in `image-slot-coverage/scripts/lib/types.ts`.
- [ ] Detect the sentinel match in `src-resolution.ts`/`classifier.ts`: a resolved local `src` whose basename is `placeholder.svg` or whose normalized local path matches the `placeholder`/`stock`/`generic` token set classifies `STAND_IN_SRC` instead of `RESOLVED`.
- [ ] Add `STAND_IN_SRC` to the fail set in `classifier.ts:18` (`findings` filter) **and** the FAIL-citation branch in `classifier.ts:86`; centralize the fail-classification set so the two stay in sync.
- [ ] Update `severity-rules.md` and `INDEX.md` classification tables with `STAND_IN_SRC` → FAIL and document the sentinel set.
- [ ] Add a cheap WARN for the sentinel set in `media-asset-integration` Step 6 as an early signal (no change to existing HALTs).
- [ ] Confirm `STAND_IN_SRC` → FAIL flows through the `test-verify` PASS threshold (`verify/image-coverage.md`).
- [ ] Fixtures: `placeholder-stand-in-fail`, `stock-token-fail`, `legitimate-asset-pass`; wire into `scripts/verify-fixtures.ts`.

### Workstream 2 — Tier 2 approved-source trace (`UNAPPROVED_SRC`)
- [ ] Add `UNAPPROVED_SRC` to `SlotClassification`; wire into the centralized fail set and FAIL-citation branch.
- [ ] Add one optional approved-source input to `TestVerifyInputs` → `CoverageContext` via `readCoverageContext` (`handoff.ts`), derived from `fidelity_sources`; follow the `known_external_allowlist`/`allowlistField` extension pattern.
- [ ] Add a separately-named local-provenance exception input (typed list + dedicated parser); do not reuse `known_external_allowlist`.
- [ ] Add an explicit authority-absent report field (e.g., `approved_authority: present | absent`) in `report-emitter.ts`/`types.ts`; when absent, degrade Tier 2 to sentinel-only.
- [ ] Trace assertion: every local rendered `src` in an expected slot must match the normalized approved set or an allowlisted design-exception, else `UNAPPROVED_SRC` → FAIL.
- [ ] Update the handoff-schema text so canonical page-assembly `fidelity_sources` are named as the derivation source for approved image sources at render verification; name the provenance assertion in the website/landing-page blueprint phase-contract rows (enforcement stays in `test-verify/verify/image-coverage`).
- [ ] Update `test-verify/SKILL.md` and `verify/image-coverage.md` so the advertised contract says image coverage checks provenance, not only resolution.
- [ ] Fixtures: `approved-source-trace-pass`, `wrong-but-present-local-fail`, `provenance-exception-pass`, `authority-absent-degrades-to-sentinel`; wire into `verify-fixtures.ts`.

### Workstream 3 — Vocabulary (additive)
- [ ] Add an additive "approved design asset / approved-asset provenance" concept without redefining `canonical-data-sources.md`; decide its home doc.

### Verification & regression
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean.
- [ ] `image-slot-coverage` fixture harness green, including new provenance fixtures.
- [ ] No regression to existing `RESOLVED`/`KNOWN_EXTERNAL`/`EMPTY`/`BROKEN_SRC` classifications for legitimate assets.
- [ ] Satellite-network blueprint path unaffected (exclusion preserved).

### Preservation constraints
- [ ] Existing existence/safety behavior unchanged for legitimate assets.
- [ ] `canonical-data-sources.md` narrow meaning preserved.
- [ ] No new shared public-copy primitive; no widening of `prep/media-asset-preparation`.
- [ ] `UNAPPROVED_SRC` not exercised until the Tier 2 input exists (no dead enum value).

## Acceptance Criteria

- A production build that ships `placeholder.svg` (or unfilled slots) in any rendered image slot **fails** at verification rather than passing green.
- A wired local image that does not trace to the approved design's asset set is **surfaced as `UNAPPROVED_SRC` FAIL** when the approved-source authority is present.
- The asset authority is the framework's real selection surface (chosen variant HTML via `fidelity_sources`), not a non-existent `client_selected` manifest field.
- When no approved-source authority is supplied, the verifier degrades to sentinel-only and the report makes that authority-absent state explicit — no silent regression to existence-only.
- Stand-in and unapproved-source failures are distinct, machine-readable classifications (`STAND_IN_SRC`, `UNAPPROVED_SRC`) with the same hard-FAIL verdict.

## Done Means

The image verification gate can tell "present" from "correct": placeholders and known stand-ins hard-FAIL (Tier 1), and wrong-but-present local assets hard-FAIL against the chosen-variant authority when that authority is present (Tier 2), with authority-absence made explicit rather than silent. The change stays within verification provenance and selection binding, preserves the satellite lane and the narrow "canonical data source" definition, and lands with full hook/typecheck/fixture verification green and no regression to existing image classifications.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` — classification table; confirms `RESOLVED` PASS on any present file, so placeholders pass.
- `.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md` — allowlist → unsafe-rejection → file-exists resolution; confirms no provenance check.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts` — `SlotClassification` enum (no provenance state today); `CoverageContext`/`ImageCoverageReport` shapes; `classification` is a structured finding field.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts` — `findings` filter and FAIL-citation branch both hardcoded to `EMPTY`/`BROKEN_SRC` (the two edit points for a new failing state).
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts` — `resolveSrc` order; `matchesAllowlist` is external-URL-scoped (host needs `^https?://`, prefix is raw `startsWith`).
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/report-emitter.ts` — `verdict: citations.length === 0 ? 'PASS' : 'FAIL'` (binary, classification-count-independent).
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — `readCoverageContext` centralizes optional inputs; `known_external_allowlist` threaded via `allowlistField` parser; no approved-src field on `TestVerifyInputs`/`CoverageContext`.
- `.claude/skills/_shared/libraries/image-slot-coverage/severity-rules.md` — three same-verdict FAIL states already exist (`EMPTY`, `BROKEN_SRC`, `IMAGE_COVERAGE_NO_DIST`).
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

- `.claude/workflow/orchestrator/handoff-schema.md` — `fidelity_sources` convention; the approved-design authority already reaches dev page-assembly, and is the derivation source for the Tier 2 approved-source input.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — grounding configuration and `issues/` placement convention.
- `issues/.scripts/lifecycle.ts` — issue lifecycle law; `transition` performs the guarded write + scoped checkpoint commit.

## Doc/Code Tensions

- **Verification promise vs. resolver behavior (primary).** `framework-overview.md` and `validation.md` promise each phase's output is verified before the next relies on it, and the rendered image-slot gate sits in a verification phase. But `image-slot-coverage/INDEX.md`, `resolve-src.md`/`src-resolution.ts` only verify existence + safety, and `media-asset-integration` Step 6 HALTs only on missing files. The gate's name and placement imply "the *right* image"; the resolver delivers "a *present* image." A placeholder or wrong asset passes green. **This issue closes that gap in the verifier.**
- **Verdict is binary and classification-driven (confirmed this turn).** `report-emitter.ts:8` computes `verdict` purely from citation count, and `classifier.ts:18`/`:86` gate both the `findings` set and the FAIL-citation prefix on `EMPTY`/`BROKEN_SRC`. Confirmed: a second failing classification costs no verdict precedence, and a new failing state must be added in both classifier edit points. This resolves the enum-cardinality fork in favor of two distinct classifications.
- **Allowlist matcher is external-URL-scoped (confirmed this turn).** `src-resolution.ts:54-61` (`matchesAllowlist`): `prefix` is a raw `startsWith`; `host` requires `^https?://` + URL parse. Confirmed: `known_external_allowlist` cannot express a local off-design exception, so the local-provenance exception must be a separately-named input that reuses the allowlist *pattern* only.
- **Verifier context carries no approved-src field (confirmed this turn).** `handoff.ts` `readCoverageContext` and `types.ts` `CoverageContext`/`TestVerifyInputs` carry optional inputs (`known_external_allowlist`, `dist_path`, etc.) but no `fidelity_sources`/approved-src set. Confirmed: Tier 2 needs one new optional input at the existing extension point — low-novelty plumbing, one hop (test-verify handoff → `CoverageContext`).
- **Seed `client_selected` vs. framework reality.** The seed treats `client_selected` as a framework-defined mockup-`manifest.yaml` contract. The live framework has no such field; the selection surface is the chosen variant HTML, carried by `fidelity_sources`, and `media-manifest-v1` derives its asset set from the photos folder independent of the chosen variant. **Resolved vocabulary:** the authoritative "approved design" surface for asset provenance is the chosen variant HTML path via `fidelity_sources`; binding targets that surface, not a `client_selected` manifest field.
- **"Canonical" vocabulary scope.** `canonical-data-sources.md` defines "canonical source" exclusively for navigation-resident structured inventories via composition `dataSource`. There is no canonical-source concept for approved design *binary* assets; any new term must be additive.
- **Zone model vs. live scratch surfaces (secondary).** `framework-overview.md`/`architecture.md` assert a three-zone model where root holds real artifacts only, but live projects carry undeclared `.exports/`/`.temp/` design-asset surfaces the model neither names nor governs. This bites only out-of-pipeline work and is deferred to a separate hygiene issue.

## Addendum Log

- Imported from seed `issues/open/image-provenance-gate.md`; canonical brief seeded with live-grounding findings. Surfaced the `client_selected` divergence: it is not a framework contract; the real selection surface is the chosen variant HTML path. Issue created at `P-draft`. Single-issue import (no series breakdown).
- Both consultants wrote independent planning positions, then one rebuttal round, then — on operator request (`rebuttal of rebuttal`) — a second rebuttal round. Convergence was reached: enforcement home `image-slot-coverage`; both tiers in-issue, Tier 1 first; two tier-aligned failing classifications (`STAND_IN_SRC`, `UNAPPROVED_SRC`); approved-source authority via `fidelity_sources`; separately-named local-provenance exception modeled on the allowlist pattern; explicit authority-absent report field; scratch hygiene split out.
- Synthesis pass (this turn): merged both positions and both rebuttal rounds into this brief. Re-confirmed the load-bearing contracts against live surfaces — `report-emitter.ts` (binary verdict), `classifier.ts` (two fail edit points), `severity-rules.md` (multiple same-verdict FAIL states), `types.ts`, `src-resolution.ts` (external-URL-scoped allowlist), `handoff.ts` (centralized optional inputs, no approved-src field). All four planning forks (A–D) plus the enum-cardinality, exception-path, and authority-visibility residuals resolved on evidence; no operator fork remains. Phase awaits approval to begin implementation planning. State remains `P-synth`.
