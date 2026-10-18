# Brief 2 — U2: family-membership census mode (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u2 (detached at leaf HEAD)

## 1. Goal

Plan D5: `family-membership.ts check` gains a census mode feeding the same `resolveFamilies` — one authority per shape. Done-criteria 4 and 5.

## 2. Acceptance criteria

- `bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <dir> --landing-census <dir> --offer-slug <slug>` resolves the writer census synthesized from `readLandingCensus(dir)`: units `landing-page`, `disclaimer`, `privacy-policy` with `path` = census file name and `route` = `offerRoutes(slug)` `/`, `/disclaimer`, `/privacy` routes; `secondaryUnitIds` = the legal file stems (`disclaimer`, `privacy-policy`). Exit 0 prints the same `{families, custom, secondary}` JSON.
- `--landing-census` and `--writer-manifest` are mutually exclusive; `--secondary` is rejected in census mode (the census derives the SECONDARY list). Missing flag counterparts → usage/exit-2 style error.
- A missing census file or empty sequence halts naming the file: `LandingCensusError` propagates to stderr with its file name (`landing-page.md`, `prep/section-sequence.md`) — never a `{error,...}` finding list.
- Planned tests: `bun test ./.claude/hooks/tests/landing-composition.test.ts` — `criterion 4` and `criterion 5` describes green; the rest may stay red.
- Existing behavior unchanged: `bun test ./.claude/hooks/tests/family-resolver.test.ts` stays green.

## 3. Read-first

- `.claude/skills/_shared/scripts/family-membership.ts` — `loadWriterManifest`/`loadSecondary`/`resolveFamilies`/`check` flag parsing (its usage arity today is exactly 3 flags; census mode needs a second 3-flag shape).
- `.claude/skills/_shared/libraries/landing-census.ts` — `readLandingCensus`, `LandingCensusError`, `LandingCensus { basePage, legalPages[{file,membership}], sections, variantPages }`.
- `.claude/skills/_shared/scripts/offer-routes.ts` — `offerRoutes(slug, variants)` (parallel unit U1 writes it; if absent on your HEAD it may not exist — import it anyway; the file is the interface and lands on the lane before A's rerun; if your run needs it sooner, check whether `../../_shared/scripts/offer-routes.ts` exists in your worktree and, only if absent, return a mismatch instead of duplicating the rule).
- `.claude/hooks/tests/family-resolver.test.ts` — CLI spawn precedent.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/scripts/family-membership.ts` only.

- Build `WriterManifest` in-process: `dir` = the census dir (artifact checks join `dir + path`), units from `readLandingCensus`'s `basePage`/`legalPages` (file stem as `unit_id`, file name as `path`, routes from `offerRoutes(slug, [])` — census reports no variants so variants list is empty).
- `unit_id`/`route` mapping: `landing-page`→`routes[0]` (`/<slug>`), `disclaimer`→`/<slug>/disclaimer`, `privacy-policy`→`/<slug>/privacy` (from `optional_routes`). Use the file stem → route map, not array positions, so a future census file needs no silent slot.
- `WriterUnit` fields you must satisfy: `unit_id`, `unit_type` (any non-empty string is fine — used only for manifest joins), `path`, `route`, `status` (`null`), `page_type`/`generated` undefined.
- Usage text updates: `family-membership.ts check --compositions <dir> (--writer-manifest <file> --secondary <file> | --landing-census <dir> --offer-slug <slug>)`.

## 5. Do-not

- Do not add a THIRD route list: routes come only from `offerRoutes` (U1's file). If it is missing, mismatch — never recompute routes inline.
- Do not wrap `readLandingCensus` errors into `AssignmentError[]`; missing required input is a halt (criterion 5).
- Do not change `resolveFamilies`, `loadCompositions`, `loadWriterManifest` or writer-mode flag handling.
- Do not edit tests or write new ones.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Import `readLandingCensus` from `../libraries/landing-census` and `offerRoutes` from `./offer-routes` (AC1 plumbing).
2. Add the census-branch flag parsing + unit synthesis + secondary derivation (AC1-AC3).
3. Run targeted commands (section 7).

Advisory: 1 file, under 12 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/landing-composition.test.ts` (criteria 4-5 must pass).
- `bun test ./.claude/hooks/tests/family-resolver.test.ts` and `./.claude/hooks/tests/family-membership-spine.test.ts` (must stay green).
- The repo's hooks typecheck (`package.json` script covering `.claude/skills`).

## 8. Done-when / report

Census mode works end to end through the real CLI; writer mode untouched. Commit with a `feat(landing-composition):`-style message naming census mode.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
