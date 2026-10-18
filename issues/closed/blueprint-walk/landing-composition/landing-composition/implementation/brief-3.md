# Brief 3 — U3: check-candidate-bindings census mode (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u3 (detached at leaf HEAD)

## 1. Goal

Plan D6: `check-candidate-bindings.js` gains `--landing-census <dir> --offer-slug <slug>` so landing links and fragments resolve against offer routes and landing copy files — done-criterion 3 and Gate 12/13's landing input.

## 2. Acceptance criteria

- `--landing-census <dir> --offer-slug <slug>`: both required together; `ia_path` positional must be `-` (an IA path plus census flags is `INVALID_INPUT`). Census dir read through `readLandingCensus` (`require('../../_shared/libraries/landing-census.ts')` — `.ts` requires in `.js` files are the repo precedent, see `check-extracted-entries.js:61`); routes through `offerRoutes(slug, [])` from `../../_shared/scripts/offer-routes.ts` (U1 writes it on the lane; if absent in your worktree, return a mismatch — never recompute routes inline).
- Census mode known routes = `routes` + `optional_routes` (`/<slug>`, `/<slug>/disclaimer`, `/<slug>/thank-you`, `/<slug>/privacy`). Writer frontmatter routes still join when present.
- `writerPages` in census mode: each census file registers by file stem (`landing-page`, `disclaimer`, `privacy-policy`) with `route` bound (`landing-page`→`/<slug>`, `disclaimer`→`/<slug>/disclaimer`, `privacy-policy`→`/<slug>/privacy`) even though the files carry no route frontmatter.
- Base file sources: `normalizedSources`/`sections` for `landing-page` = one source per `##` heading block, keyed by kebab-cased census `sections[]` names in sequence order (the census is the section authority; `##` headings are structural labels, already marked `label` via `isLandingCopyMarkdown`). Positional pairing: Nth `##` block → Nth census name. If the counts differ, fall back to one source keyed by the file stem covering the whole file — never invent ids. Kebab rule: strip `(...)` parenthetical, lowercase, non-`[a-z0-9]` runs → `-`, collapse `-`, trim `-` (`Form (CTA)` → `form-cta`).
- Legal files keep `parseSections`-derived sources (markerless files yield empty sections — acceptable; their inventories exist only for fragments under the legal route).
- `--mockup`, `--component-root`, `--phone/--email`, `--forms-config` semantics unchanged.
- Planned tests: `bun test ./.claude/hooks/tests/landing-composition.test.ts` — `criterion 3` describe green (link to `/offer-a/privacy` resolves; `/offer-a/no-such-page` and `/offer-a#no-such-fragment` fail `unresolved-ref`); the rest may stay red.
- Existing behavior: `bun test ./.claude/hooks/tests/composition-spine.test.ts` (except its landing describe, red until the recording lands) and `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` stay green.

## 3. Read-first

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — argv parse :178-215, `writerPages`/`writerRoutes`/`fragments`/`knownRoutes` :300-345, `normalizedSources` build :375-390.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `buildInventory`, `normalizeRouteValue`, `isLandingCopyMarkdown`, fragment anchor rule.
- `.claude/skills/_shared/libraries/landing-census.ts` — `readLandingCensus` contract and error names.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — current route math (U1 moves it to `_shared/scripts/offer-routes.ts`).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:61` — `.ts` require precedent.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

Owns: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` only (its usage header comment updates in-file).

- `writerPage` shape your census mode must produce per file: `{slug, file, route, sections: Map<id,markdown>, landingCopy}`. For the base file `sections` is your census-block map; for legal files, `parseSections(truncateAtMetadataBoundary(body))` as today.
- `walkMarkdown` discovery keeps running so writer frontmatter routes still join; census mode adds the stem-keyed + route-bound registrations and overrides the base file's `sections`.
- `fragments`: base file's heading slugs under `/<slug>`; legal files' heading slugs under their routes (the existing per-page loop already emits heading units — feeding the census `sections` map through it yields the same slugs).

## 5. Do-not

- No third route list: routes come only from `offerRoutes`; section names only from the census. No hardcoded `landing-page`/`disclaimer`/`privacy-policy` beyond the census files the reader itself names (`basePage`, `legalPages[].file`).
- No behavior change for the writer/IA path: positional `ia_path` non-`-` + census flags is an error, not a merge.
- No test edits; no new files.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Flag parsing + `INVALID_INPUT` rules (AC1).
2. Census-derived `writerPages`/`knownRoutes`/`fragments` (AC2-AC4, AC6).
3. Kebab + positional block split for the base file (AC5).
4. Usage header text.
5. Targeted commands (section 7).

Advisory: 1 file, under 16 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/landing-composition.test.ts` (criterion 3 must pass).
- `bun test ./.claude/hooks/tests/composition-spine.test.ts` (all but the new landing describe green).
- `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` (green).

## 8. Done-when / report

Census mode resolves and fails per criterion 3; writer path untouched. Commit with a `feat(landing-composition):`-style message naming the census input.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
