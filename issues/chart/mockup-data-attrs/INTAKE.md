# Intake: mockup-data-attrs

## Scope

Pending map by fresh A. The shared opening map (`issues/chart/satellite-slugs/slots/map-merged.md`) found no fork for #395, and A's split pick makes it one lifecycle leaf in framework.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#395

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#395

# Lens publish staging refuses a mockup with data-action="consent-settings" as "MockupDependencyError UNRESOLVED: …/consent-settings is missing"

Source: Tamdoma/tamdoma-framework#395
URL: https://github.com/Tamdoma/tamdoma-framework/issues/395

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`dev-lens-connector` `connectors/publish` step 2.5 (`stage-publish-set.ts`) stopped with:

```
MockupDependencyError UNRESOLVED: …/consent-settings is missing
```

The mockup has no file reference named `consent-settings`. The only occurrence is a JS hook on a button, variant-01 line 717:

```html
<button type="button" data-action="consent-settings">Postavke kolačića</button>
```

Nothing was uploaded and no review link was created.

## Location

Korvat repo, workspace website, blueprint ecommerce-website, phase lens-client-review, 2026-10-26. `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:117` → `mockupDependencyFiles` in `.claude/skills/_shared/scripts/mockup-dependencies.ts`.

## Reproduction

1. Put a mockup HTML in the variants dir with an element like `<button data-action="foo">` (or `<div data-href="/x/">`, `data-src`, `data-poster`).
2. Run Lens publish (or anything calling `mockupDependencyFiles` / `readMockupDependencies`).
3. It fails with `UNRESOLVED: …/foo is missing`. Reproduces every time.

## Expected behavior

`data-*` attributes are not file references and should not be read as dependencies. Only real `src`, `href`, `poster`, `action` attributes should be.

## Urgency

Any mockup using `data-action` / `data-href` / `data-src` hooks (common for inline JS) cannot be published to Lens, and the error points at a nonexistent file instead of the cause. The same scanner is used by `check-review-evidence.ts`, `check-refine-freshness.ts`, `select-mockup.ts` and `active-set.ts`, so those paths are likely affected too (not tested).

Workaround applied locally and verified (operator approved), `mockup-dependencies.ts` line 53 only:

```diff
-  const attributes: string = urls.replace(/((src|href|poster|action)\s*=\s*["'])([^"']+)(["'])/gi,
+  const attributes: string = urls.replace(/((?<![\w-])(src|href|poster|action)\s*=\s*["'])([^"']+)(["'])/gi,
```

After the patch, `readMockupDependencies` on Korvat variants 01, 11, 15, 16 reports every dependency present (10, 15, 14, 15 files) and `bun run hooks:typecheck` passes. No test file references `mockup-dependencies.ts`.

## Suspected cause

`mapMockupReferences` (`.claude/skills/_shared/scripts/mockup-dependencies.ts:53`) matches attributes with `/((src|href|poster|action)\s*=\s*["'])…/gi` and has no left boundary, so `data-action=`, `data-href=`, `data-src=` and `data-poster=` also match. `navigationReference` (same file, around lines 25-39) then returns false for them (`action` counts as navigation only on `form`, `href` only on `a`/`area`/`base`/`link`), so the value goes through `map()` and `readMockupDependencies` treats it as a local file, which is missing. Contributing: the `srcset` pattern at line 56 has the same missing boundary (`data-srcset` would match). It was not patched or reproduced.

Whose view: both (reporter and agent, confirmed by reading code and the patched run).

Files read: `.claude/skills/_shared/scripts/mockup-dependencies.ts` (lines 30-110), callers found by grep: `stage-publish-set.ts:117`, `check-review-evidence.ts:157`, `check-refine-freshness.ts:102`, `select-mockup.ts:405`, `active-set.ts:170`. Consumer copy at framework release d42932e4a.

Not inspected: whether the Lens upload safety check matches attributes the same way, and callers other than staging were not run.

Related reports: Tamdoma/tamdoma-framework#271 (closed). Same scanner, different defect: real navigation hrefs (`./`, `privacy-policy`) read as missing files, fixed by `navigationReference`. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-24` (limit 20, #390-#394, none related), `"mockup-dependencies"` (limit 5) and `"data-action dependency"` (limit 5).

## Agent findings

- Opening map for all six seeds: `issues/chart/satellite-slugs/slots/map-A.md`, `map-B.md`, `map-merged.md` (line on #395: attribute regex has no left boundary at `mockup-dependencies.ts` (A,B); `stage-publish-set.ts` gallery scanner has the same suffix issue (B)), rebuttal `map-rebuttal-B.md`.
