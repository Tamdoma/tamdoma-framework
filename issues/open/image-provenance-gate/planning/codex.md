# Position

The planning brief identifies the right defect boundary: the framework already checks image presence and path safety, but it does not check rendered image provenance. The fix should make the shared rendered image verifier provenance-aware, then thread the approved design authority into that verifier so "wrong but present" no longer has the same PASS shape as "approved and present." `image-slot-coverage` is already the render-layer gate for website and landing-page image slots, and its contract currently says `RESOLVED` means any local `src` resolves to a file under the built output. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md`

The first implementation surface should be `image-slot-coverage`, not a replacement inside `media-asset-integration`. The verifier owns post-build truth: it sees the final HTML, the final `dist_path`, rendered unmatched images, expected slots, and the same PASS/FAIL verdict consumed by `test-verify`. That is exactly where a shipped `placeholder.svg` must fail. `media-asset-integration` should stay a manifest and provisioning gate, with its existing filename-token warning strengthened only for manifest paths it actually owns. `.claude/skills/test-verify/subroutines/verify/image-coverage.md`; `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`

The issue should carry both layers now: a low-blast-radius stand-in classifier and a narrow approved-design trace input. A placeholder-only fix would catch the reported homepage symptom but would still let the stale-export failure pass if the stale files are local and safe. The brief's user intent explicitly asks the gate to distinguish approved/correct images from coincidental files, so deferring all selected-design binding would leave the core QA signal half-repaired. `issues/open/image-provenance-gate/planning/plan.md`; `.claude/workflow/orchestrator/handoff-schema.md`

The authority should be the chosen variant HTML, expressed through the existing `fidelity_sources` convention rather than a new `client_selected` manifest field. The live workflow already treats authoritative HTML handoffs as `fidelity_sources`, including chosen mockup or variant HTML from `design-create-mockup` to `design-create-components` and canonical mockup HTML for page assembly. The verifier should read a small, explicit `approved_image_sources_path` or `approved_design_asset_sources` input derived from that authority, not attempt to rediscover intent from `.exports/`, `.temp/`, or an absent mockup manifest field. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workspaces/website/blueprints/local-business-website.md`

This is not a redefinition of "canonical data source." The framework's current canonical data source term is scoped to navigation-resident structured inventories rendered through composition `dataSource`. The planning brief should preserve that term and introduce an additive phrase such as "approved design asset source" or "approved asset provenance" for selected-design images. `.claude/docs/canonical-data-sources.md`

# Recommended Direction

Plan for three ordered workstreams inside the same implementation issue.

First, add a rendered stand-in classification to `image-slot-coverage`. Extend `SlotClassification` with a failing state such as `STAND_IN_SRC`, detect local rendered paths whose basename or normalized path matches an explicit sentinel set, and include at least `placeholder.svg`, `placeholder`, `stock`, and `generic` filename tokens. The classifier should emit per-page citations and remediation hints the same way `EMPTY` and `BROKEN_SRC` do today. `image-slot-coverage/scripts/lib/types.ts`; `image-slot-coverage/scripts/lib/classifier.ts`; `image-slot-coverage/scripts/lib/src-resolution.ts`

Second, add approved-design trace checking as an optional but enforced input when the handoff supplies approved asset authority. The cleanest shape is a small deterministic input to `test-verify`/`image-slot-coverage` containing the approved rendered image `src` set extracted from canonical `fidelity_sources`, rather than making the coverage runner parse arbitrary prior HTML from hidden locations. If the input is present, every local rendered image in an expected slot must either match the approved set after normalization or be explicitly allowlisted as a non-design asset such as an icon/logo exception. Unmatched local photos should classify as a failing state such as `UNAPPROVED_SRC`. `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`; `.claude/workflow/orchestrator/handoff-schema.md`

Third, update the upstream contract text so the design-to-dev-to-verify chain knows how to pass the authority forward. The handoff-schema documentation should say that canonical page-assembly `fidelity_sources` are the source used to derive approved image sources for render verification. Website and landing-page blueprint phase-contract rows for image slot coverage should name the provenance assertion, but the actual enforcement should remain in `test-verify/verify/image-coverage`. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

The primary verdict posture should be hard FAIL for stand-ins and for unapproved local image sources when approved authority is present. The only WARN posture I would keep is in `media-asset-integration` for manifest-level semantic confidence, where the existing contract already warns on `fallback`, `generic`, `stock`, and `placeholder` tokens. Render verification is too late in the pipeline for a quiet warning: once `development-render-verify` passes, the operator reasonably believes the built page is shippable. `.claude/docs/validation.md`; `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`

# Risks

The main risk is false positives from legitimate assets whose filenames contain broad words like `generic` or `stock`. Keep the mandatory sentinel small and path-aware: `placeholder.svg` should always fail, while broader filename tokens should be failing only under local image slot contexts or via a documented sentinel list, not from arbitrary text. This avoids turning a provenance gate into a naming-style gate.

The second risk is authority drift. If the approved source set is extracted once but not threaded to render verification, the verifier will keep operating in existence-only mode. The plan should require either a present approved-source input or an explicit "provenance authority unavailable" classification/report field so missing authority is visible during `development-render-verify`.

The third risk is expanding into scratch governance. `.exports/` and `.temp/` caused the observed human workflow problem, but the framework-owned fix is to pass selected authority forward, not to make the render verifier police every scratch directory. Scratch-surface hygiene can remain a follow-on unless implementation discovers that the selected authority cannot be carried without it.

The fourth risk is mixing logos, icons, and content photos into one rule. The first implementation can normalize local `<img>` paths and apply provenance to rendered image slots and unmatched page images, while documenting an allowlist mechanism for framework-generated or decorative assets. Do not add perceptual matching, EXIF checks, dimensions, or optimization requirements in this issue.

# Simpler Alternative

The smallest acceptable version is a hard-failing `STAND_IN_SRC` classification in `image-slot-coverage`, backed by fixtures proving `placeholder.svg` fails and a normal local image still passes. That would close the exact production placeholder symptom quickly and reuse the existing fixture harness. It should be accepted only as a scoped first slice if the synthesis decides chosen-variant provenance is too much for one implementation pass.

I do not recommend stopping there as the final issue outcome, because the seed describes two distinct failures: placeholder assets and stale-but-present approved-design drift. The second failure needs a traceable approved-source input or it remains invisible.

# Checklist

- [ ] Keep `image-slot-coverage` as the primary enforcement home for rendered provenance.
- [ ] Add failing classification states for stand-ins and, when approved authority exists, unapproved local sources.
- [ ] Update `CoverageStatus`, `SlotClassification`, report citations, and PASS/FAIL aggregation without changing existing `EMPTY`, `BROKEN_SRC`, `RESOLVED`, or `KNOWN_EXTERNAL` semantics for legitimate assets.
- [ ] Add fixture coverage for `placeholder.svg` hard fail, broader stand-in token behavior, legitimate local image pass, approved-source trace pass, and wrong-but-present local image fail.
- [ ] Add a deterministic approved-source input to the handoff/coverage context, derived from canonical `fidelity_sources` rather than from a non-existent `client_selected` field.
- [ ] Update `test-verify/SKILL.md` and `verify/image-coverage.md` so the advertised verifier contract says image coverage checks provenance, not only resolution.
- [ ] Update `image-slot-coverage/INDEX.md` and `resolve-src.md` with the new classification table and authority semantics.
- [ ] Update `media-asset-integration.md` only for owned manifest-path warnings or blocking rules; do not make it the only enforcement surface.
- [ ] Preserve the satellite-network exclusion unless a separate satellite issue changes `test-audit-pbn-network`.
- [ ] Preserve the narrow `canonical-data-sources.md` definition and document any new term as additive approved-design asset vocabulary.
- [ ] Verify with the image-slot fixture harness plus `bun run hooks:typecheck` and the repo's framework verification command named by the implementation plan.

## Rebuttal Addendum

Pending rebuttal - to be written after Codex's independent position exists, responding to Claude's independent position in `planning/claude.md`.

## Addendum Log

- Codex independent planning position written from `planning/plan.md`, configured grounding docs, and live image-verifier/dev-build/test-verify surfaces. Recommends implementing both stand-in failure and chosen-variant approved-source trace in this issue, with `image-slot-coverage` as the primary enforcement home.
