# Brief U3: fixture projects and helpers (emdash-conversion)

## 1. Goal

Build the static fixture client project, the landing fixture, and shared test helpers that every later script unit runs against. Plan decisions: D2. Later units copy the fixture to scratch before mutating (plan IN4).

## 2. Numbered acceptance criteria

1. `test/fixture/` is a coherent static client project: `package.json` (static Astro), `astro.config.mjs` (static, with page-map writer), `src/data/` (two pages, one template family with two entries, one gallery image reference, one form section, product + category routes data), `src/data/shared/site-chrome.json`, `src/data/shared/navigation.json` (shape in kit `adapters.ts`: `NavigationSpec` with `desktop.items`), `src/pages/` (incl. product and category routes), `src/components/` chrome (`Header.astro`, mobile nav, `Footer.astro` importing `src/data/shared/*.json`), `src/layouts/` base layout with `<html lang="hr">` and `siteTitle`, `public/images/brand/` logo + favicon, `public/` content images, `dist/` frozen build output containing `.page-map.json` with every route, `.gitignore`, and a static `wrangler.jsonc` deployment config.
2. Fixture `src/data` includes the check-5 field shapes: true and false booleans, an omitted date, Unicode text, multi-line paragraphs, a table, a nested list, and links.
3. `test/fixture/inputs/` holds the conversion inputs: deploy config with `account_label`, a deploy accounts registry with `emdash.footer_label_env` and `emdash.email_sender_domain_env` naming fixed test variables, an analytics config with `security.headers`, composition maps with `comp-*` components and section roles matching `block-map.json` roles, and an approved redirect map (`approved-redirect-map-v1`: `version`/`origin`/`route_patterns`/`entries`) containing an on-site redirect, a `merged` row, a file-like source (`/old.html` style), an off-site target, a `live-route` row, and an `excluded` row.
4. `test/landing/` is a landing fixture with one `offer_slug` (`spring-sale`): `src/offers/spring-sale/`, `public/offers/spring-sale/`, routes `/spring-sale` and `/spring-sale/v/<variant>`, composition maps with a `body-prose` section.
5. `test/helpers/` exports `copyFixture(name, scratchRoot)` (recursive copy to a scratch dir outside any git repo) and `freePort()`; helpers have a smoke test proving a scratch copy builds the identical file tree.
6. All fixture JSON parses; a test asserts criteria 1-4 structurally (required files exist, `.page-map.json` routes match `src/pages`, redirect map validates against the schema shape, composition roles exist in `block-map.json`).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/` (proven project layout to mirror for the EmDash side; fixture is its static counterpart)
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`NavigationSpec`, site-chrome keys `header|footer|logo|contact`)
- `.claude/skills/dev-build-astro/kit/emdash/block-map.json` (roles the composition maps must use)
- `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json`
- `.claude/skills/dev-build-astro/kit/pattern-*.mjs` static templates (page-map writer, site-url) to keep the fixture static-shaped

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/test/fixture/`, `test/landing/`, `test/helpers/`, `test/fixture-structure.test.ts` (or one structural test file under `test/`).
Landed prerequisites: none. Consumed output: none. Later units read the fixture read-only via scratch copies; negative fixtures belong to the script units, not here.
Binding facts: `<html lang>` is `hr`; offer slug is hyphenated `spring-sale`; registry env names are fixed test values (never real secrets); `dist/` must contain `.page-map.json` since the EmDash config has no page-map writer.

## 5. Do-not, reasons and exceptions

- Do not include any EmDash config, seed, or `src/emdash/` in the fixture; `write-profile` must create the EmDash side or C2 proves nothing. Exception: none.
- Do not put real secrets or real agency values in the fixture; tests run anywhere. Exception: none, fixed test values only.
- Do not build negative fixtures here; each script unit owns its codes' negatives. Exception: none.
- Do not edit `scripts/`, skill docs, or `package.json`. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: static-only fixture, fake values, no negatives, no scripts or docs; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; inspect the kit site layout and static kit templates (all criteria).
2. Build `test/fixture/` per C1-C3, keeping every file minimal but coherent (C1-C3).
3. Build `test/landing/` per C4 (C4).
4. Write `test/helpers/` + smoke test (C5).
5. Write the structural test deriving assertions before finalizing files; run `bun test` on owned paths plus the section 7 command (C6).
Advisory size: about 30 small files, under 30 turns.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results and the section 7 command. Commit only owned paths; return the commit ID. Report the exact fixture tree (top two levels) and input file paths for later units.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
