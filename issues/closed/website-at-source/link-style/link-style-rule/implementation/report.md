# Report: link-style-rule

Slot A implement, 2026-11-24. Delegated mode, wave 1 = U1+U2+U3 (disjoint owned paths, no shared resource). Base `373b2c3d55`, head `b36ee4183f`. Refresh history: `5fca986e`->`373b2c3d` before the wave; second refresh after picks found the branch already current.

## Landed commits

- `2e9c28f993` test(link-style): body-link rule and contrast-finding proofs (#841) — test commit from plan.synthesis.
- `97c0224ec5` (U1) canonical rule: `:where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class])` + `color: var(--role-link, currentColor)` + `text-decoration: underline` in `design-create-mockup/kit/pattern-mockup-template.html` and new `dev-build-astro/kit/pattern-link-styles.css` (`@layer components`); `tailwind-setup.md` gains `@import "./link-styles.css" layer(components)` after `variant.css`.
- `d0820edaa1` (U2) `measure-text-contrast.ts`: `LINK_CONTAINERS` list, `collectLinkEvidence(containers)` in-page pass, per-link WCAG 1.4.1 evaluation (no underline + ratio < 3 vs block text -> `fail`, `threshold: 3`; parse failure -> `unresolved`), `PageLike.evaluate` arg overload.
- `b36ee4183f` (U3) docs: `tailwind-integration-reference.md` underline-removal example repointed to the unlayered-selector case and `:global(a)` recovery deleted; `[&_a]:underline [&_a]:text-role-link` lines removed from `contentAreaClasses`/`contentAreaClassesTight` in `content-separation-patterns.md` and `content-rendering-helpers.md` (plus the two orphan `// Links` comments — see worker note below); `tailwind-integration.md` preflight bullet repointed to the shared components-layer rule.

## Proofs

- C1 `check c1-link-rule: 0 implementation/check-c1-link-rule-1795500886324-2930027.log` on `b36ee4183f` — all 5 pass. Planning red `check-c1-link-rule-1795500350867-2100601.log` (kit file ENOENT, template/doc/checker assertions).
- C2 `check c2-link-finding: 0 implementation/check-c2-link-finding-1795500889513-2934372.log` on `b36ee4183f` — 4 fail findings (2 planted links x 2 viewports), 7 excluded cases unflagged. Planning red `check-c2-link-finding-1795500354131-2106250.log`; deliberate-break reds `breakA` (10/vport) and `breakB` (6/vport) recorded in plan.md Kept runs.
- C3 (model-choice record): the reviewing seat reads `tailwind-integration-reference.md`, `tailwind-setup.md`, `tailwind-integration.md`, `content-separation-patterns.md`, `content-rendering-helpers.md`, `design-create-components` prose surfaces. Unproven mechanically: that no other framework text reintroduces underline-removal or a link class. U3 grep (`check u3-link-prose: 0`, log `check-u3-link-prose-1795500818559-2825976.log` in the u3 worktree captures) confirms no prose `a { text-decoration: none` or `[&_a]` remains in dev-build-astro libraries/subroutines.
- `check c2-contrast-reuse: 0 implementation/check-c2-contrast-reuse-1795500899744-2941296.log` — whole reuse suite green after the checker change (its input `measure-text-contrast.ts` changed).
- `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1795500923998-2960180.log`; `verify leaf b36ee4183f: green`. A later trailer-only commit `974fe049cb` (Test-Change citation for `package.json` — it matches `src/test-files.ts` by declaring test scripts; the planning test commit added `test:sb-link-style` + `test:sb-arch-selftests` wiring without the trailer) changed no file contents, so the green receipt still covers the committed tree.

## Worker returns

- U1 `c6ac645276` -> `97c0224ec5`, 3 files, targeted tests 4 pass.
- U2 `0e0e287647` -> `d0820edaa1`, 1 file, `u2-link-finding`/`u2-checker-list`/`u2-dependsOn` all 0; `bun run hooks:typecheck` clean.
- U3 `bf78fe881b` -> `b36ee4183f`, 4 files, grep exit 1 clean. Worker note: also deleted the two `// Links` label comments orphaned by the `[&_a]` deletions (they would have mislabeled `// Strong`). Mid-task it edited the lane worktree by relative-path mistake; edits were moved and the lane restored — verified clean before picks.

## Refresh record

Prior base `5fca986e`, new base `373b2c3d`, prior head `23af462283`, new head `974fe049cb` (test commit rebased + 3 picks + trailer commit). Second refresh after the wave: no move, branch current.

## Known limitations

- `li` stays unstyled (locked).
- Checker excludes links by computed display/background/border; a link visually styled as a button through other means (e.g. background via a parent) could flag — same boundary the criterion names.
- Color parse failures emit `unresolved`, never `fail`; no planted case for unparsable colors (code path only).

## check.fix — 2026-11-24 (reviewed head `974fe049cb`)

B handed F1+F2 (both code+proof pairs). Repairs:

- **F1**: `1a2359b1d` test correction (kit file must be unlayered — real Buffalo cascade `review-b-buffalo-cascade` proved `@layer components` inside `layer(components)` nests `components.components`, losing `color` to a carried bare reset; red on head `check c1-link-rule: 1 ...1795501716575`), `d5417ec624` product fix (wrapper removed; layer now assigned only by the `layer(components)` import clause; `check c1-link-rule: 0 ...1795501729494`).
- **F2**: `ff42040db` handed near-cutoff case (fixture `.near` link 2.9998:1 vs 1b1b1b block; red on head `check c2-link-finding: 1 ...1795501652758` — rounded-to-3 let it pass), `6e2730260` product fix (`rawRatio` compared and reported, reason prints `toFixed(4)`; `check c2-link-finding: 0 ...1795501688810`, 6 fails on 3 planted links across 2 viewports). The commit also carries one corrected expectation — near-case producer is `dev-build-astro`, the default `resolveProducer` returns for an unsectioned fixture (cited run output).
- Green on head `d5417ec624`: `check c2-contrast-reuse: 0 ...1795501758379` (6 pass); `verify leaf d5417ec624: green` (`check-cheap-1795501781990-109052.log`). Refresh after repairs: `origin/main` still `373b2c3d55`, no move.
- `plan.md` Implementation notes updated for both defect corrections.
- `3761ce3f6` trailer-only commit: `index.html` needed its own `Test-Change:` line (citation parses one path per trailer line); same tree as `d5417ec624`, so the green receipt stands. Handed-off head `3761ce3f6`.

## Wall time

- C2 link-finding test: ~0.4 s per run (seconds-class).
- Contrast reuse suite: ~6.2 s.
- `akrogon verify` (cheap): ~1.6 min.
