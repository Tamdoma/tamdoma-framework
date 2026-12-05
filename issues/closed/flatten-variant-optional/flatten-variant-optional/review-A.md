# Review A: flatten-variant-optional

Blind initial review, slot A, 2026-12-02. Base e757c9db5dbe6e5aac562433537029f949d71e31 (origin/main at review time), reviewed head ad1cfa63833730282940eec7ca0a193807eab26d. Diff scope: 5 leaf commits, 20 files, all inside the leaf's owned surfaces; no sibling-leaf file touched.

## Method

Read brief.md, design.md, plan.md (incl. implementation notes), implementation/report.md. Walked the whole diff file by file, traced the changed behavior into live callers (`validateManifestStructure` at validate-handoff-schema.ts:1547, `checkSubroutineInputShape` in scanRepo, `allManifestEntries`/`applyRemainingOverlayInputs`/`checkOverlayEntryPath` in handoff-resolver.ts), and followed the doc surfaces that describe manifests (`.claude/workflow/orchestrator/input-manifest.md` variants schema).

## Verification evidence

Independent spot checks on the reviewed head:

- Concrete scenario, validator: traced a manifest shaped like the pre-flatten `dev-cf-workers-deploy` SKILL.md (`variants[0]` carrying `optional`) through `validateManifestStructure` as called at line 1547. The new loop at lines 514-518 emits `Malformed manifest at <skill>.inputs.variants[0]: key 'optional' is not allowed; variant keys are limited to 'when' and 'required'` — names skill, index and key as criterion 1 requires. Ordering verified: the shape check (`typeof variant !== 'object'`) `continue`s before the key loop, so no key errors on a non-object variant; no key-based error can fire for `when`/`required` themselves.
- Concrete scenario, scan: `checkSubroutineInputShape` lines 592-599 emit one blocking `subroutine_input_shape` finding per stray key naming `variants[<index>]` and the key, with the `variants[i].required` section walk intact. T50's clean/offending pair passes, and T-LIVE scans the real repo green.
- Concrete scenario, resolver: the flatten puts `url_lists_root`/`approved_redirect_map_path`/`old_origin` in `test-audit-technical-seo` SKILL.md top-level `inputs.optional`; `allManifestEntries` (handoff-resolver.ts:175) reads top-level required+optional, and `applyRemainingOverlayInputs` (line 1109) runs `checkOverlayEntryPath` for each key in that map. The two red-first route-less tests pass. Behavior consequence beyond the tests verified by reading `checkOverlayEntryPath`: a valid-but-missing overlay path for these keys now also yields `invalid_overlay_missing_on_disk` — the intended consequence of the design's overlay-check decision, not a regression.
- No production reader of `variants[].optional` remains: grep of `.claude/hooks` for `variant`-adjacent `.optional` reads outside tests returns nothing. `subroutine-registry.ts:194` reads `variant.required` only, correct post-flatten.
- Removed variants carried zero `required` entries (verified in the pre-flatten parse recorded in plan.md's YAML comparison log), so `activeVariantInputs`, `validateInputsAgainstManifest` and `activeRequiredEntries` behavior is provably unchanged; nothing a handoff previously required is now optional or vice versa. `zone_id`, `deploy_at_planned` etc. were never validated before and are not in `providedOptionalTypedInputs` now (plain string/path types, no typed bounds), so no validation behavior change there either.
- Typed-input presence check for the moved `url_lists_root`/`approved_redirect_map_path` (type path, no path_class): not in `manifestInputsToValidate`'s typed set before or after — identical treatment to the redirect-inventory route manifest, which the design names as the parity target.
- Receipts: `akrogon verify` green on the reviewed head (`verify setup: 0`, `verify cheap: 0`, leaf green); whole-file runs 322/150/46 pass; grep and YAML-comparison evidence for criterion 3 are in the cited logs. `Test-Change` trailer judgment belongs to slot B; not duplicated here.
- Proof freshness: the two expectation corrections (zone_id, object-input fixture) are A's own cited corrections under the first exception, and the whole-file green runs cited are after those corrections (final head), so no stale-proof gap.

## Doc check

Opened `.claude/workflow/orchestrator/input-manifest.md` (the doc page describing manifest shape). Its schema already documented variants as `when` + `required` only — no documented behavior changed, and no claim in it is wrong after the diff. Kit docs of the three skills carry no `variants[].optional` declaration guidance. No AREA.md exists in this repo or in the diff; nothing to list. One line: no documented behavior changed.

## Findings

### Nits

- N1 — `.claude/hooks/scripts/scan-skill-shape.ts` header comment for `subroutine_input_shape` (line ~35-36) still reads "Accepts any non-empty strings and variant sections." After this leaf a variant *key* other than `when`/`required` is refused, so the sentence under-describes the scanner's new behavior; a future reader of the file header could conclude variant sections are uniformly accepted. Deferred because the comment is imprecise rather than wrong today ("variant sections" can still be read as the sections the scanner walks), it misleads no code path, and the finding's promotion evidence would be a maintainer change that wrongly widens variant keys guided by this comment. Concern only; no repair opened.

No Fixes. Uncertainty notes: none unresolved — every question I raised during the read (duplicate keys after flatten, validation-behavior deltas, variant-removal safety, doc claims) was settled by tracing live code as recorded above.

## Verdict

`nits`
