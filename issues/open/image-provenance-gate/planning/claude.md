# Position

The defect is real and it lives exactly where the seed says, but the fix has to be aimed more precisely than the seed frames it. The framework's rendered image-slot verifier classifies any local `src` that resolves to a present file under the built output as `RESOLVED` → PASS (`.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`), and its resolver does allowlist match → unsafe-form rejection → file-exists only, with no notion of "correct" (`.claude/skills/_shared/libraries/image-slot-coverage/resolve-src.md`). So a wired `placeholder.svg` — a present, safe file — passes, and `media-asset-integration` Step 6 only HALTs on *missing* `public/` files (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`). "Present" and "correct" have been allowed to mean the same thing, and that is the bug.

Two framings in the seed need correcting against the live code, and they change the plan:

1. **The framework does not emit `placeholder.svg`.** `image-prop-wiring` HALTs on missing required-slot sources and missing staged assets (`.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`), and Step 6 HALTs on `MISSING_ASSET`. The placeholder build the seed saw came from out-of-pipeline wiring or non-`requiresImage` slots. The framework-owned defect is narrower and sharper than "the build ships placeholders": **the gate cannot tell an approved asset from a present stand-in.** That is what we fix.

2. **`client_selected` is not a framework contract.** It exists in no schema and no mockup manifest; the only selection surface is the informal blueprint phrase "Chosen variant HTML path (client-selected from variant set)," passed as context to `design-create-components` and nowhere else (`.claude/workspaces/website/blueprints/national-brand-website.md`). The `media-manifest-v1` asset set is generated from the photos folder, independent of the chosen variant (`.claude/skills/_shared/schemas/media-manifest.md`). So "bind assets to `client_selected`" is unbuildable as written. The implementable equivalent is "trace rendered images to the **chosen variant HTML's** referenced `<img src>` set" — and the mockup pipeline already constrains those to local `media_path` photos and bans stock/placeholder URLs (`.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`), so the approved set is well-defined and clean.

The encouraging part: a rendered-image stand-in assertion is not a foreign concept. The framework already lists "Placeholder detection" as a validation layer and checks that "placeholder text is not present in canonical deliverables" (`.claude/docs/validation.md`), and Step 6 already flags `generic`/`stock`/`placeholder` filename tokens with a WARN (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`). We are extending an existing instinct from text-and-manifest into rendered images, not inventing one.

# Recommended Direction

Land the assertion in the shared **`image-slot-coverage`** verifier, as a new classification, and make provenance a two-tier check that degrades gracefully.

1. **Put it in the verifier, not primarily in Step 6.** The original placeholder build passed *the verifier* green; the verifier is where the signal was lost and where it must be restored. The verifier is the render-time source of truth — it already enumerates every rendered `<img src>` and owns the PASS/FAIL contract (`.claude/skills/test-verify/subroutines/verify/image-coverage.md`). Step 6 is manifest-time and structurally cannot see an out-of-pipeline fill, which was the second half of the seed's failure. A WARN in Step 6 is fine as a cheap early signal, but the authoritative gate belongs in the verifier.

2. **Add one new failing classification — call it `STAND_IN`** — alongside the existing `RESOLVED`/`KNOWN_EXTERNAL`/`EMPTY`/`BROKEN_SRC` set in `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/classifier.ts` and the `INDEX.md` table, with its verdict recorded in `severity-rules.md`. A `src` that resolves to a present file but matches a known stand-in signal classifies `STAND_IN` → FAIL instead of `RESOLVED` → PASS.

3. **Tier 1 (ship now): sentinel signal.** Default stand-in set includes `placeholder.svg` and the `generic`/`stock`/`placeholder` filename-token instinct already trusted in Step 6. This catches the exact original symptom with near-zero blast radius and no new inputs required.

4. **Tier 2 (scoped follow-on): approved-asset trace.** When an optional approved-asset set is supplied — the chosen variant HTML's referenced image `src` set, threaded via handoff — the verifier *additionally* classifies any rendered image that does not trace to that set as `STAND_IN`/`UNVERIFIED_PROVENANCE` → FAIL. When the approved set is absent, the verifier degrades to sentinel-only, so no legitimate build false-fails. This binds to the framework's real selection surface (chosen variant HTML), not `client_selected`.

5. **Reuse the existing allowlist as the escape hatch.** The verifier already has a typed known-external allowlist for the rare legitimate exception (`.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`); model the stand-in/approved-asset exception on the same mechanism rather than inventing a parallel config.

6. **Scope discipline.** Ship Tier 1 (primary) under this issue. Split Tier 2 (binding) into a scoped follow-on issue, because threading the chosen-variant reference through `dev-build-astro` → `media-asset-integration`/`image-prop-wiring` → `test-verify` plus a validating hook is a handoff-schema change with real blast radius and a different "single reason to change" than the verifier assertion (`.claude/docs/llm-context.md` scope gates). Treat scratch-surface governance (`.exports/`/`.temp/`) as a separate optional hygiene issue; it is consumer-app surface the framework can only flag, not own.

# Risks

- **False positives on legitimate stand-in-named assets.** A real asset legitimately named `…placeholder…` or `generic-…` would false-FAIL. Mitigation: keep the sentinel set tight (default `placeholder.svg` plus exact tokens), and route exceptions through the existing allowlist rather than loosening the matcher.
- **Satellite-network regression.** `image-slot-coverage` excludes the satellite blueprint, which owns its own image/EXIF audit (`.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`). Any change must preserve that exclusion or it double-gates satellite builds.
- **The silent-zero-slots hole stays open.** The verifier passes with zero slots when no upstream source and no `data-slot="image"` markup declare a slot (`INDEX.md` V1 Limits). A build with no declared slots still passes; provenance work must not be advertised as closing that hole. It is a related but distinct weakness, arguably its own issue.
- **Tier 2 blast radius.** Threading the chosen-variant reference touches blueprint "Context to pass," the dev skill handoff, and the handoff validator. If pulled into this issue it risks scope creep and a much larger review surface — the reason to split it.
- **WARN-vs-FAIL drift.** If the posture lands on WARN to be safe, the gate stays green and the original failure reproduces. Placeholders are never legitimate in a production build, so the sentinel tier should hard-FAIL; only Tier 2 trace ambiguity might justify WARN.

# Simpler Alternative

If the consult round wants the minimum that would have caught the original symptom: **sentinel-only FAIL, no new classification.** In `classifier.ts`, before returning `RESOLVED`, fail the resolved `src` when its basename matches the known stand-in set (`placeholder.svg`, `generic`/`stock`/`placeholder` tokens), reusing `BROKEN_SRC` or a single new `STAND_IN` verdict, with the existing allowlist as the escape hatch. No handoff changes, no chosen-variant threading, no Tier 2. This is a few lines plus fixtures and ships the primary acceptance criterion alone. The cost is that it never catches wrong-but-present (correctly-named) assets — but that is the secondary gap, which I am already recommending we split out. The simpler alternative and the recommended direction converge: do Tier 1 now; the only question is whether to land the `STAND_IN` classification cleanly (recommended) or inline the check (cheaper, less legible).

# Checklist

- [ ] Add `STAND_IN` classification to `image-slot-coverage/scripts/lib/classifier.ts`; update `INDEX.md` table and `severity-rules.md` verdict.
- [ ] Define the default stand-in sentinel set (`placeholder.svg` + `generic`/`stock`/`placeholder` tokens); document it in `INDEX.md`.
- [ ] Make `STAND_IN` override `RESOLVED` for matching basenames; reuse the known-external allowlist as the exception path.
- [ ] Wire `STAND_IN` → FAIL into the `test-verify` PASS threshold (`verify/image-coverage.md`).
- [ ] Add a cheap WARN for the sentinel set in `media-asset-integration` Step 6 as an early signal (no behavior change to existing HALTs).
- [ ] Fixtures: `placeholder-stand-in-fail`, `stock-token-fail`, `legitimate-asset-pass`, `allowlisted-standin-pass`; wire into `scripts/verify-fixtures.ts`.
- [ ] Confirm satellite-network exclusion unaffected.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean; full fixture harness green.
- [ ] Open a scoped follow-on issue for Tier 2 (chosen-variant `<img src>` trace + handoff threading + validating hook).
- [ ] Open (or note) a separate optional hygiene issue for `.exports/`/`.temp/` non-authoritative marking.
- [ ] Decide the home for the additive "approved design asset provenance" vocabulary without redefining `canonical-data-sources.md`.

## Rebuttal Addendum

Pending — Codex independent position not yet written.

## Addendum Log

- Independent planning position written from `planning/plan.md` and live host-codebase grounding, without reading `codex.md`. Corrected two seed framings against live code: the framework does not emit placeholders (the gate cannot distinguish stand-ins), and `client_selected` is not a framework contract (the real selection surface is the chosen variant HTML path). Recommends a two-tier `STAND_IN` assertion in `image-slot-coverage`, Tier 1 (sentinel) now, Tier 2 (approved-asset trace) split to a follow-on.
