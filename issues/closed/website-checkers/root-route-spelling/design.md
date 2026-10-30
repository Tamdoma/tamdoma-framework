# Design: root-route-spelling

## Binding decisions, verbatim

Source: `issues/chart/website-checkers/forks/declared-facts.md`, section Taken (A's picks under autopilot, 2026-10-29, round in door pane wA:pMT: 1a 2a 3a 4a 5a 6a), with Correction 2026-10-29, Correction 2 2026-10-29 and Correction 3 2026-10-29 (no Correction 3 line applies here), each binding over the earlier lines it changes; where lines below conflict, the later correction wins. Applicable here: Q5 (Taken, Correction 2) and Q6. Other questions belong to sibling leaves of issue website-checkers and are excluded.

- Q5 = 5a: delete `entry === ""` in `readBuildOriginRoutes`; non-string still refused; producer unchanged. Dissent: none.
- Q6 = 6a: one issue `website-checkers`, five leaves, no `blocked-by`, each carrying all five sources. Dissent: none (B's "epic" names the same five leaves).
- Q5 kit-shaped case (C-13; replaces "calling the kit's own mapping"): the kit-shaped case drives `pattern-build-origin.cjs`'s integration hooks (`astro:config:done` then `astro:build:done`) in a temporary directory with a pages list whose root pathname is `""`, and reads the record it writes.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: proof is `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts` with new `readBuildOriginRoutes` cases (criterion 3 by its existing cases plus `test/file-format-capture.test.ts`). The kit-shaped case drives `pattern-build-origin.cjs`'s integration hooks (`astro:config:done`, then `astro:build:done`) in a temporary directory with a pages list whose root pathname is `""`, and reads the record it writes, so no mapping is hand-copied. Criterion 1 is the red-first reproduction of #491. No new machinery.

## Leaf architecture

Owned surfaces: `readBuildOriginRoutes` in `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (delete the `entry === ""` clause; keep the `typeof entry !== "string"` refusal, the normalization and the first-occurrence dedupe); `.claude/skills/test-verify/test/site-capture.test.ts`.

Changed preconditions and their consumers: `""` now reads as `/`. Consumers: `captureFinishedSite` and `test-verify/scripts/run-site-capture.ts`; route lists for records that already parse are unchanged. `test-verify/scripts/measure-text-contrast.ts` `collectRoutes` already maps `""` to `/` (unchanged).

Exclusions: the kit producer `kit/pattern-build-origin.cjs` unchanged; no shared route reader; `format: file` route shapes unchanged.
