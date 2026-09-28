# Review A: variant-code-carry

Base: 661df5789552efe4c667a80e4c3f3c1f42072e3c
Reviewed head: 2d96c544fdaa5c0ac9887c11f3b3cbff77cfbabf
Debate: off (no positions/rebuttals, expected).

## Verification evidence

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount` → `[PASS] motion mount fixtures verified`, exit 0.
- `bun run test:variant-parity` → 13/13 fixtures pass (6 pass + 7 expected-fail on named fields), exit 0. Traces + parity-report.json + parity.log under `.temp/homepage-variant-process/variant-code-carry/variant-parity-selftest/`.
- `bun run test:motion-coverage` → exit 0; stagger fixture shows 0/40/80ms + data-delay 250ms kept; js-disabled, reduced-motion, init-failure all visible.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings only).
- Leaf token grep over changed files (`motion.stagger_step|duration_scale|easing|reveal_distance|enabled_by_default`) → empty.
- Kits byte-identical: `diff -q` on both `pattern-motion-observer.js` and `pattern-motion-styles.css` → identical.
- No AREA.md files in the diff; no deleted files.
- Reproduced defect below with a direct `checkMotionMount` call on a hand-built scripts-only fixture.

## Findings

### Fix

F1. `motion-check.js` requires `@import "./variant.css"` whenever any variant code exists, including scripts-only variants. The check at `motion-check.js` ~line 113 runs under `hasVariantCode`, which is true when `manifestScripts.length > 0` or `src/scripts/variant/` has files, even with zero styles and no `variant.css`. The documented contract (motion-mount-guide.md Variant Mount, whole-skill-default.md Phase 5 item 2) imports `variant.css` only "when the component library carries variant styles", and an empty-styles manifest generates no `variant.css`. Reproduced: a fixture with `styles: []`, one classic script, correct mount tags and no `variant.css` fails with `Expected exactly one @import "./variant.css" layer(components); found 0`. A build that follows the written contract is blocked by the gate. Done criterion: C9/D6 mount rules and the guide's own conditional wording; the check must gate the import on `manifestStyles.length > 0 || fs.existsSync(variantCssPath)`, not `hasVariantCode`.

### Nits

N1. `teardownMotion` does not remove `data-motion-armed` or the inline `--motion-delay`. On a `pageshow` re-init that throws mid-arm, elements armed by the previous successful init stay armed (hidden) because the catch only unwinds the current `armed[]` list. Rare path, but one line in teardown removes the whole class.

N2. `verify-variant-parity.ts` `selfTest` hardcodes `.temp/homepage-variant-process/variant-code-carry/variant-parity-selftest` — a leaf-specific path baked into a permanent script. Works (`.temp/` is gitignored) but the next leaf's artifacts will write under this leaf's name.

N3. `typed-nav-rendering.md:47` still references `motion_accessibility.reduced_motion.duration`, a token path that does not exist in `pattern-tokens-template.yaml` (the template has `accessibility.reduced_motion`). Adjacent line 46 was updated to runtime CSS vars; this one was missed. Outside the leaf grep scope, so not a criteria failure.

N4. Report L1 confirmed: unarmed `[data-animate]` keeps effect transforms (e.g. translateY 30px) at opacity 1 — JS-off content is visible but shifted. D8 only gated the hiding rule; acceptable per plan, flagged for awareness.

## Verdict

fix — F1 is a reproducible defect: the blocking check fails a build that follows the documented mount contract.

---

## Re-check after check.fix (repair 1)

Repair head: 2c712b2aa (diff from reviewed head 2d96c544f, 7 files, +34/-3).

### Earlier findings

- F1 FIXED: import check now gated on `manifestStyles.length > 0 || fs.existsSync(variantCssPath)`. Reproduced scripts-only fixture now returns `ok: true`. New `scripts-only` self-test fixture covers the case; motion-mount-guide documents the manifest-absent fallback.
- N1 FIXED: `teardownMotion` removes `data-motion-armed` and `--motion-delay` from all `[data-animate]` elements in both kits (still byte-identical).
- N2 OPEN: selfTest artifact path still hardcodes this leaf's name. Nit stands.
- N3 OPEN: `typed-nav-rendering.md:47` stale `motion_accessibility` reference. Nit stands.
- N4: unchanged, awareness only.

### Repair-diff inspection

- Unknown scenario status now fails instead of silently passing as a note — correct hardening, matches the schema enum.
- `expect.field` check tightened from `some` to `every`: failing fixtures must fail only on their named field. All 7 failing fixtures still pass under the stricter rule.
- contracts.md `styles[].file` description corrected to "path under `_variant-code/`" — consistent with the `styles/base.css` example and the checker's mapping.
- No defect introduced by the repair.

### Re-check evidence

- `--self-test-motion-mount` → PASS, exit 0 (includes new scripts-only fixture).
- `bun run test:variant-parity` → 13/13 fixtures pass, exit 0.
- `bun run test:motion-coverage` → exit 0, both kits.
- `bun run hooks:parity` → 17/17. `bun run contracts:verify` → ok.
- Kits byte-identical after repair.

### Re-check verdict

ready — F1 resolved with a regression fixture; no new blocking findings.

---

## Merge pass (slot A)

Rebase target: origin/main `13afca103` (was AKROGON_BASE `661df578`; upstream gained client-font-delivery + variant-brief-planner). Prior reviewed head `2c712b2aa` → rebased head `ea0fc355a`. No conflicts; range-diff shows only context drift (font-delivery line in whole-skill-default.md, framework:verify:core gaining test:font-delivery/test:font-inputs/test:variant-plan).

Post-rebase checks (AKROGON_BASE=13afca10359307d5f3bed0afda22c8e844dd241a):
- `bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → contracts: ok (pre-existing backlink-portfolio warnings)
- `bun run hooks:selftest` → 1578 pass, 0 fail
- `test_changed` (parity + contracts under AKROGON_BASE) → green

Lesson recorded: N2 → `learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md` + LESSONS.md line in the registered checkout, left for operator commit.
