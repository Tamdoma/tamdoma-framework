# Plan: rendered-variant-review

Direct synthesis (`debate: no`). Source: `brief.md` + `design.md` + live surfaces. Design wins on conflict; no conflicts found.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/browser-core/scripts/cdp-core.mjs` (`set_viewport` ~1823, `scroll` ~1443, op switch ~2093, `buildCommandArgs` ~2428, USAGE ~2480, `NEEDS_TARGET` ~2522)
- `.claude/browser-core/scripts/browser-core.mjs` (adapter op table ~140-180)
- `.claude/browser-core/tests/unit/override-commands.test.mjs`, `scroll.test.mjs`
- `.claude/skills/test-audit-design-impeccable/SKILL.md`, `test/run-fixtures.ts`
- `.claude/skills/_shared/scripts/inject-context.ts` (route resolution ~112-161)
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh`, `check-batch-reads.ts`
- `.claude/skills/design-compose-batch/SKILL.md` (repairs/reads precedent ~13-25)
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `scripts/verify-connector-fixtures.ts`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (Steps 3, 6)

## Decisions

- D1: New browser-core ops follow the existing `normalize*` + `*Str` + op-switch + USAGE + `NEEDS_TARGET` + adapter-table pattern. No new plumbing.
- D2: `emulate_media` maps `reduced-motion` to `Emulation.setEmulatedMedia` with `prefers-reduced-motion: reduce`, `none` clears it. `set_script_enabled` maps to `Emulation.setScriptExecutionDisabled`. Both register daemon-teardown cleanup like `set_viewport`. `wheel` sends `Input.dispatchMouseEvent` `type: mouseWheel` with `deltaX/deltaY`. `scroll` unchanged.
- D3: New unit tests go in one new file `.claude/browser-core/tests/unit/rendered-review-ops.test.mjs`. Existing test files untouched.
- D4: `review-variants.mjs` is a dependency-free node script that spawns `browser-core.mjs` ops as subprocesses, one Chrome launch, one tab per variant. It never imports `cdp-core.mjs` internals.
- D5: Measured fields that need judgment thresholds stay raw: `contrast_pairs` carries computed fg/bg + ratio per sampled text node, `fonts_rendered` carries `document.fonts` status entries, `motion_observed` carries observed animation/transition names. The script computes ratios, never passes or fails them.
- D6: `structure_signature.section_order` is `data-section` values in document order; `layout_shape` per section is a coarse computed-style shape (`grid-N`/`flex-row`/`flex-col`/`block`) for P2 comparison.
- D7: Fixtures are hand-made minimal HTML variants under `test/variant-review-fixtures/`, each failing exactly one field; the self-test runs the script in real headless Chromium and asserts the failing field per fixture.
- D8: Browser-launch failure exits non-zero with `BROWSER_UNAVAILABLE` on stderr and writes no files. The audit phase maps this to `VALIDATION_BLOCKED`.
- D9: `whole-skill-default.md` carries the current Process verbatim; `SKILL.md` keeps rules text and only changes frontmatter (`routes`), Execution (59-61), Process step 6 (107) and step 11 (112). `rendered-variant-review.md` holds run-script, judge P1/P2, advisory taste, repairs/summary writes.
- D10: `audit-routes.test.ts` shells the real `inject-context.ts` with three handoffs: no route resolves `default`, `route: rendered-variants` resolves it, undeclared route fails.
- D11: `check-review-summary.ts --self-test` uses inline/hand-made summary fixtures: all-3-present, `accepted` mismatch, >1 repair per variant, repaired-then-converged must be `halted`, shared hard-requirement section accepted, isolated repair + recheck.
- D12: `test/repair-fixtures/` holds literal `repairs.json` + `objective.txt`; the exact criterion-18 command produces one handoff per repaired variant under `.temp/homepage-variant-process/rendered-variant-review/handoffs`.
- D13: `design-variant-batch` gains `repairs: {functional: build/variant-builder, distinctness: build/variant-builder}` and `reads.repair: [path, spec_path, tokens_path, content_files, ia_path]`, mirroring `design-compose-batch` shape; Work Turn 2 gains the own-files-only repair sentence.
- D14: Blueprints touch only the `mockups-impeccable-audit` phase entries: add `route: rendered-variants` + `repairs_with: design-variant-batch`. Tables and prose untouched.
- D15: `variant-assembler.md` Step 3 drops the Fonts-URL/CDN-tier reads; Step 6 drops the Bold, Animations, Google Fonts, CDN-resilience rows; Validation CDN line (213) dropped. File count, content/placeholder/data-section/asset/photo rows and motion CLI stay.
- D16: `stage-publish-set.ts` copies gallery + intended HTML + referenced local assets only; `check-review-evidence.ts` gates upload; `publish.md` gains Steps 2.5/2.6, Step 3 `<publish_dir>` becomes the staged dir, Step 6 stores checked hashes. Round from `session.json`.
- D17: `verify-connector-fixtures.ts` gains staging + evidence cases with no upload dispatch: clean set, changed asset, missing summary, failed review, stale HTML, empty glob, refine round without `final.html`, exclusion of plans/briefs/evidence.
- D18: `package.json` gains `test:variant-review` running the script `--self-test` over `variant-review-fixtures/` in real headless Chrome.

Open limitation (preserved): real Lens CSP and widget behavior are not proven before the client sees the variants (P3-B Correction). No ordering dependency: all fixtures are hand-made.

## Interfaces

- `emulate_media <target> <reduced-motion|none>`, `set_script_enabled <target> <true|false>`, `wheel <target> <dx> <dy>` via `browser-core.mjs`.
- `review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>` writes `variant-NN.json`, `variant-NN-360.png`, `variant-NN-1440.png` per top-level `variant-*.html`, skipping `assets/`.
- `variant-NN.json`: measured fields per criterion 5, no verdict. `summary.json`: schema `variant-review-summary-v1` per design.
- `repairs.json`: `{blueprint, output_dir, units_per_batch: 1, repairs: [{unit_id, kind, items, path, spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path}]}`. `output_dir` repo-absolute with leading `/`, `path` relative to it, rest repo-relative.
- `stage-publish-set.ts --variants-dir <dir> --round <n> --out <deliverable_dir>/_lens-publish/round-NNN/`; `check-review-evidence.ts --publish-dir <dir> --summary <summary.json> --round <n>`.
- HALT literals: `VARIANTS_CONVERGED`, `REVIEW_EVIDENCE_STALE`, `REVIEW_EVIDENCE_MISSING`, `BROWSER_UNAVAILABLE`.

## Checklist

Ordered by dependency. Each item: files, then acceptance (done-criterion numbers).

1. browser-core ops: `.claude/browser-core/scripts/cdp-core.mjs`, `.claude/browser-core/scripts/browser-core.mjs`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md`, `.claude/browser-core/tests/unit/rendered-review-ops.test.mjs`. Accepts 1, 2, 3: ops in help, `NEEDS_TARGET`, adapter table, connector doc; scroll unchanged; unit tests cover valid args and reject bad media value, non-boolean flag, non-finite deltas, missing target.
2. Review script + fixtures: `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/*`, `package.json` (`test:variant-review`). Accepts 4, 5, 6, 7, 8: CLI writes per-variant JSON + 360/1440 screenshots, skips `assets/`, copies plan `section_ids`/`hard_requirements`/`industry_frame`; JSON holds all criterion-5 fields, no verdict; missing browser exits non-zero `BROWSER_UNAVAILABLE` with no output plus self-test missing-browser case; passing fixture + 7 failing-field fixtures + no-motion edge fixture.
3. Audit routes: `.claude/skills/test-audit-design-impeccable/SKILL.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`, `.claude/hooks/tests/audit-routes.test.ts`. Accepts 9, 10: `routes` map, default runs existing Process unchanged, rendered-variants judges P1/P2 with taste advisory and blocks only on P1/P2, route logged; injector test covers default/rendered-variants/undeclared.
4. Summary checker: `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts`. Accepts 12, 13, 14, 15: schema per design, `accepted` only when all p1 pass + p2 distinct; state rules (3 variants, accepted match, one repair max, repaired-then-converged is `halted`); shared-requirement fixture accepted; isolated-repair + recheck fixture.
5. Repairs wiring: rendered-variant-review.md repairs/summary writes (same file as 3), `.claude/skills/test-audit-design-impeccable/test/repair-fixtures/repairs.json`, `.../objective.txt`, `.claude/skills/design-variant-batch/SKILL.md`. Accepts 11, 16, 17, 18: `repairs.json` kind functional/distinctness, revised brief `variant-NN-brief-r1.md` beside original, concrete `items`; batch frontmatter `repairs` + `reads.repair`, own-files-only Work sentence; full-inputs entries with path conventions; literal make-repair-handoffs command + `check-batch-reads` pass, fail when `path` missing.
6. Blueprints: `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`. Accepts 19: `mockups-impeccable-audit` phases carry `route: rendered-variants` + `repairs_with: design-variant-batch`.
7. Assembler trim: `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`. Accepts 20: Step 3/6/CDN-line removals, listed rows stay.
8. Lens delivery: `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`, `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`, `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`. Accepts 21, 22, 23: staging copies gallery + intended HTML + referenced assets only, never plans/briefs/evidence; evidence check before upload with the three halt/fail outcomes + refine-round record, Step 6 keeps hashes; connector fixtures cover all criterion-23 cases without upload.

Agent docs affected (one line each): `browser-automation.md` gains the three new ops rows; `test-audit-design-impeccable/SKILL.md` gains routes + route logging; `whole-skill-default.md` new, holds existing Process; `rendered-variant-review.md` new, holds P1/P2/repair procedure; `design-variant-batch/SKILL.md` gains repairs/reads + own-files repair sentence; `variant-assembler.md` loses Fonts/CDN/taste-grep rows; `publish.md` gains Steps 2.5/2.6 + staged-dir Step 3; three website blueprints gain route/repairs_with on one phase each.
Human docs affected: none; no `docs/` or README changes.

## Verification

- `bun run browser-core:test`, `bun run test:variant-review`, `bun run test:audit-design-impeccable`, `bun run test:lens-connector`, `bun run hooks:verify`, `bun run skills:scan`, `bun run contracts:verify` all exit 0 (criterion 24).
- E2E (criterion 25): `bun run test:variant-review` runs the review script on fixtures in real Chrome; JSON, screenshots, log under `.temp/homepage-variant-process/rendered-variant-review/`; report names path + exit code.
- Credentials: none. Chrome/Chromium present at `/usr/bin/chromium` via browser-core PATH discovery.

## Implementation notes (2026-09-23 check.fix round 1)

- D2 refined: `wheel` must use a live-verified CDP mechanism. `Input.dispatchMouseEvent` `mouseWheel` hangs without response in headless Chromium 153 (review-B F1); the repair switches the send (likely `Input.synthesizeScrollGesture`) while keeping the `wheel <target> <dx> <dy>` CLI, `normalizeWheel` validation, and all criterion-2/3 surface requirements.
- Criterion 5 refined: the review script's loopback-server request log must be scoped per variant so `failed_requests` never leaks across variants (review-B F2); the self-test gains a two-variant case.
- Criterion 22 refined: `check-review-evidence.ts` checks summary existence/readability before the no-variant-HTML check, so a missing summary always ends `REVIEW_EVIDENCE_MISSING` (review-B F3).
- Doc parity: the canonical-op enumerations in `.claude/docs/browser-pack-authoring.md`, `.claude/docs/browser-default.md`, and `.claude/browser-core/SKILL.md` gain the three new ops and the corrected count (review-A F1).
- Review-B N1 (ephemeral port in `failed_requests`) left as-is: probe-collected entries are full URLs, so path-only server entries would be inconsistent; harmless to P1 judgment.
