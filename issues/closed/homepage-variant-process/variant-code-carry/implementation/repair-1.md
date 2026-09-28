# Repair brief 1 (check.fix round 1): F1 + accepted nits

## 1. Goal

Repair review-A F1 (blocking) and accepted nits A-N1, B-N1, B-N2, B-N3, B-N4 on head 2d96c544fdaa5c0ac9887c11f3b3cbff77cfbabf. Prior reviewed head: same. No criteria weakened.

## 2. Numbered acceptance criteria

1. F1: a scripts-only variant (`styles: []`, one classic script correctly mounted, no `variant.css`, no variant import) passes `checkMotionMount`. A new `scripts-only` self-test fixture proves it, red before the fix, green after. Double import and styles-without-import still fail.
2. A-N1: `teardownMotion` removes `data-motion-armed` and inline `--motion-delay` from all `[data-animate]`; both kits stay byte-identical; `bun run test:motion-coverage` green.
3. B-N1: parity `--self-test` asserts every failure of an expect:fail fixture contains the named field; full `bun run test:variant-parity` green. If a fixture shows failures outside its field, narrow the fixture (not the assertion) so it fails only on its named field; if that is impossible, return a mismatch.
4. B-N2: contracts.md manifest `styles[].file` prose reads "path under `_variant-code/`" (matching the `styles/base.css` example).
5. B-N3: unknown scenario `status` fails that scenario with an `unknown status` error instead of silently running as automated.
6. B-N4: motion-mount-guide Variant Mount documents that the architecture check reads `_variant-code/manifest.json` from the project root and falls back to reference-only verification when absent.
7. Full criterion-21 suite green: `test:variant-parity`, `--self-test-motion-mount`, `test:motion-coverage`, `validators:verify-motion-vocabulary-fixtures`, `hooks:verify`, `skills:scan`, `contracts:verify`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` (variant block ~100-190)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runMotionMountSelfTest`)
- Both kits' `pattern-motion-observer.js` (`teardownMotion`)
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (`selfTest` expect block, scenario status dispatch)
- `.claude/skills/design-create-components/kit/contracts.md` (manifest field table)
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` (Variant Mount)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- motion-check.js: gate the `@import "./variant.css"` count check on `manifestStyles.length > 0 || fs.existsSync(variantCssPath)` instead of `hasVariantCode`. Keep the manifest-declares-styles-but-missing-file check.
- verify-astro-architecture.js: add `scripts-only` pass fixture (manifest with `styles: []` + one classic script, layout with its mount tag, no variant.css, plain app.css).
- Both observers: teardown clears arming + `--motion-delay` first, then disconnects. Keep contract-parser shapes (no new setProperty, no renamed literals).
- verify-variant-parity.ts: `some` → `every` in the expect-field match; unknown status → scenario failure string.
- contracts.md + motion-mount-guide.md: one line each.

## 5. Do-not, reasons and exceptions

- Do not rename the self-test out-dir (declined A-N2): C22 pins `.temp/homepage-variant-process/variant-code-carry/`. Exception: none.
- Do not touch typed-nav-rendering.md:47 (declined A-N3): outside leaf scope. Exception: none.
- Do not gate effect transforms on arming (declined A-N4): plan-literal, operator-flagged. Exception: none.
- Do not weaken any criterion or existing assertion to get green. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: out-dir frozen (C22); typed-nav:47 out of scope; transforms plan-literal; no weakening; mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Add scripts-only fixture, watch it fail (criterion 1 red).
2. Fix the import gate (criterion 1 green); confirm double-import and missing-import fixtures still fail.
3. Teardown change in build kit, copy to pitch kit, diff (criterion 2).
4. Parity `every` + unknown-status changes; fix fixtures if exclusivity exposes extra failures (criteria 3, 5).
5. Contracts + mount-guide lines (criteria 4, 6).
6. Run the full criterion-7 suite.
Advisory size: 6 files, under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold. Paste red/green evidence + full suite outputs + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
