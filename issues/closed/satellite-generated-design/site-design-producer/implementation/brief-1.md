# Brief 1 — producer scripts, shared library, consumers (plan D3–D7, D9, D10, D13)

## 1. Goal

Switch the design producer to the site-design package model: the widened directions check, package-based design-prep classification with the one-repair-per-cycle bound, the verbatim `SITE_PACKAGE_RULES` export, the subroutine/spec key checker, the v2 font entry shape, and the two consumer reads (verify allowance, replay probe). Plan decisions D3, D4, D5, D6, D7, D9, D10, D13.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — green (already committed red).
2. `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — green.
3. `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` and `bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` — green.
4. `bun test ./.claude/skills/design-satellite-homepage/test/replay-no-design.test.ts`, `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`, `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`, `bun test ./.claude/skills/design-satellite-homepage/test/fetch-font.test.ts`, `bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — green.
5. `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0 (it will only pass once U2's subroutines land on the lane; in your worktree it stays red for missing subroutine text — that is expected, report it, it is not your failure).

A planned test that stays red because its own expectation is wrong is a mismatch: return it, do not edit the test.

## 3. Read-first list

- `~/.pi/agent/skills/implement-issue/ponytail.md` (this repo's style file)
- Your tests (they pin every interface): `homepage-directions.test.ts`, `design-instructions.test.ts`, `design-prep.test.ts`, `repair-regressions.test.ts`, `replay-no-design.test.ts` under `.claude/skills/design-satellite-homepage/test/`; `photo-gate.test.ts` (F4) under `dev-render-satellite/test/`; `verify-rendered-review.test.ts` (new allowance tests at the end) under `test-audit-satellite-network/test/`
- `.claude/skills/_shared/libraries/site-design.ts` — the validator your `SITE_PACKAGE_RULES` states
- `.claude/skills/_shared/libraries/homepage-design.ts` — `DESIGN_REPAIR_ALLOWANCE`
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `check-homepage-directions.ts`, `check-design-instructions.ts`, `fetch-font.ts`, `verification-gates.json`, `SKILL.md`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites`, `openCycleSite`, `cycleBaseline`
- `.claude/workflow/scripts/run-satellite-live-replay.ts` lines ~935–990 (`hasDesign`, `recordStep`)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` ~line 738 (`holdsAllowance`)

## 4. Change list and needed interfaces

Owned paths (touch nothing else):

- `.claude/skills/_shared/libraries/site-design.ts` — add `export const SITE_PACKAGE_RULES`, the exact text below
- `.claude/skills/_shared/libraries/homepage-design.ts` — `DESIGN_REPAIR_ALLOWANCE = 1`
- `.claude/skills/design-satellite-homepage/scripts/{check-homepage-directions.ts, design-prep.ts, check-design-instructions.ts, fetch-font.ts}`
- `.claude/skills/design-satellite-homepage/{verification-gates.json, SKILL.md}`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `holdsAllowance` only
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `hasDesign` probe + `recordStep` manifest path only

`SITE_PACKAGE_RULES`, the one canonical text (copy verbatim into the export, joined as one string; a sibling unit embeds the identical text in the subroutines, so any drift between the two fails the agreement check):

```
The site design package lives at SITE_PACKAGE_DIR (05-design-system/site-design): manifest.json plus every file the manifest declares — one template per sitemap page kind, chrome.html, site.css, logo.svg, mark.svg and fonts/.
The save check is `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>`; it exits 1 printing "rule: detail" lines until every violation is fixed.
SITE_PACKAGE_MANIFEST: manifest.json parses, manifest_version is 2, cycle/revision/repairs_used are numbers, theme_mode is light|dark|both, direction and the declared-file paths are non-empty strings, palette and templates are objects, fonts is an array, acceptance is present.
SITE_PACKAGE_FILE_MISSING: every declared file exists under the package dir.
SITE_PACKAGE_THEME_MODE: palette carries exactly the scheme set theme_mode declares (light|dark, or both).
SITE_PACKAGE_PALETTE_KEY: palette groups stay inside surface|text|border|brand|surface_foreground and keys stay inside the renderer token key sets.
SITE_PACKAGE_PALETTE_VALUE: every token key carries a #rrggbb hex value; surface_foreground.<surface>.<role> is a <group>.<key> token reference inside the token key sets.
SITE_PACKAGE_BINDING: templates and chrome carry only bindings inside their kind's set — {{name}} text positions, {{{name}}} renderer-owned HTML; unknown ids and stray braces are violations.
SITE_PACKAGE_TEMPLATE: every sitemap page kind declares a template.
SITE_PACKAGE_SCRIPT: no template, chrome or SVG carries <script>.
SITE_PACKAGE_HANDLER: no element carries an on* attribute.
SITE_PACKAGE_EXTERNAL: href/src/xlink:href/data/cite/poster/formaction/action and srcset/imagesrcset never carry external or javascript: references; CSS url() and @import never reference external URLs.
SITE_PACKAGE_CONTACT_FORM: the contact template carries exactly one form with name/email/message fields.
SITE_PACKAGE_VIEWBOX: logo.svg and mark.svg declare a viewBox.
SITE_PACKAGE_MARK_TEXT: mark.svg carries no <text> element.
SITE_PACKAGE_FONT_NAME: every font file is named <family>-<subset>-<weight>-<style>.woff2 and its declared weight/style agree with the decoded name.
SITE_PACKAGE_FONT_SHA: every font file's sha256 matches the manifest.
SITE_PACKAGE_CONTRAST: every declared semantic contrast pair of each scheme meets its ratio.
```

### `check-homepage-directions.ts` — new signature and widened shape

`bun check-homepage-directions.ts <directions> <config> <network_root>` (3 args; usage error exit 2). Directions entries: `{site_id, direction, kinds: {<page_kind>: <idea>}}`. Refusals (exit 1, naming site/kind):

- unknown site id in the file, or a config site missing from the file, or a site entry missing a non-empty `direction` — keep existing rules
- a sitemap page kind missing from the site's `kinds`, or a `kinds` entry naming a kind the site's `<network_root>/<site_id>/03-ia/sitemap.json` (`pages[].page_kind`) does not use
- two sites sharing a normalized direction (existing), or sharing a normalized idea for the same page kind
- a direction or an idea carrying a denylist token: ≥2-char tokens of client `name`, `business_name_override`, `primary_site` hostname, `domain.preferred_name`, minus industry tokens (existing denylist mechanism, extended to ideas)

### `design-prep.ts` — package reads, cycle emission, selection

Keep CLI and staged shape. Changes:

- Read the package manifest loosely at `<site>/05-design-system/site-design/manifest.json` (read `{manifest_version:2, cycle, revision, repairs_used}`; `homepage-design/` is never read anywhere in this file). A v1 homepage-only manifest is not a package.
- Site spec becomes: `unit: site`, `site_id`, `industry`, `direction` (directions entry's `direction`), `kinds` (directions entry's `kinds` object, verbatim), `sitemap_path: '03-ia/sitemap.json'`, `chrome_path: '04-content/chrome.json'`, `bodies_dir: '04-content/pages'`, `home_display_path`, `photos_path`, `site_root: 'seo/satellite-network/<id>/<site>'`, `output_dir: '05-design-system/site-design'`, `cycle`, `revision`, `repairs_used`, and `repair` only on repair units as `{reasons, revision, repairs_used}`.
- Network-plan spec gains `network_root` (the same `netRel` value the display-copy handoff already passes); `planHandoff` inputs and verified_inputs gain `network_root` too.
- Selection per site, in order (bindings now live inside `site-design/`):
  - `bindingRepair` at `05-design-system/site-design/binding-repair.json` and `reviewRequest` at `05-design-system/design-review-request.json`, both with the existing `isConsumed`/`consume` keyed on the package revision.
  - Block when `manifest.repairs_used >= DESIGN_REPAIR_ALLOWANCE` (ALLOWANCE now 1): repairs_used 0 → first request emits, repairs_used 1 → blocked row. `site` in the blocked row is the site id, `revision` the package revision.
  - Operator redesign (`homepage-design-request.json` operator_named_sites, unconsumed at the package revision): create unit, `cycle = (package?.cycle ?? 0) + 1`, `revision = (package?.revision ?? 0) + 1`, `repairs_used: 0`, no `repair` key.
  - Create unit (no repair, no operator name): only when there is no package AND the site is unbuilt — under `--root`, `07-build/build-record.json` absent; in production, `07-build/build-record.json` absent AND (`openCycleSite(ledger, siteId) === null` OR `cycleBaseline(openCycleSite(ledger, siteId).site) === null`). `cycle: 1`, `revision: 1`, `repairs_used: 0`. A built package-less site is skipped outright.
  - Repair units (unconsumed binding-repair/review-request) require a package — a package-less site with a pending request falls through to create/skip by the rule above.
  - Repair unit emits `cycle = package.cycle`, `revision = package.revision + 1`, `repairs_used = 1`, `repair: {reasons, revision, repairs_used}` where revision/repairs_used are the emitted (next) values.
  - Keep: display-copy detour (`missing: copy` + absent home-display, or absent home-display on an emitted unit), photo-gate detour (`missing: photo` without `photo_gate_completed_at`), stale-handoff prune, `homepage-design-*` filenames, `inputs.repair = {kind:'design', items:[reasons]}`.
- `renderer-upgrade.json`: `to_version` becomes `RENDERER_VERSION` imported from `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (currently `"1.11.3"`); `site_ids` = every site with a `site-design` package plus this run's emitted units. `DESIGN_MIN_RENDERER` import removed.
- `siteHandoff`/`renderManifest` unit `path` becomes `…/05-design-system/site-design/manifest.json`; `deliverable_dir` becomes `…/05-design-system/site-design/`.

### `check-design-instructions.ts`

- Import `SITE_PACKAGE_RULES` from `site-design.ts` (drop `BINDING_RULE`). `--check-subroutines` asserts a fenced code block in `units/site-design.md` AND one in `repairs/site-design-repair.md` each equals `SITE_PACKAGE_RULES` verbatim.
- Drop the semantic-carrier scan and its import, and the "renderer owns/<head>/chrome/favicon" needle scan — package templates do not carry carrier classes; the package rule block is the contract now.
- Keep the forbidden-token scan over all three subroutine files; add a check that `units/site-design.md` and `repairs/site-design-repair.md` both contain the literal `_shared/libraries/frontend-design/SKILL.md`, and `units/network-plan.md` contains `check-homepage-directions.ts`.
- `SITE_KEYS` = {unit, site_id, industry, direction, kinds, sitemap_path, chrome_path, bodies_dir, home_display_path, photos_path, site_root, output_dir, cycle, revision, repairs_used, repair}; `NETWORK_PLAN_KEYS` = {unit, industry, site_ids, directions_path, output, network_root}; `REPAIR_KEYS` unchanged {reasons, revision, repairs_used}.
- Keep stdout "OK site-design\nOK network-plan\nOK site-design-repair\n" on pass.

### `fetch-font.ts`

`manifestEntry` emits `{family, role, licence, licence_path, files:[{path, sha256, weight, style, first_screen}]}`: decode weight/style from each file name with `/^(.+)-([a-z0-9]+)-(\d{3})-(normal|italic)\.woff2$/` (same decode as the validator), `first_screen: false`. `fallback`, `source`, `version` are gone (the contract parse rejects nothing extra but emits only these fields). Update the doc comment.

### `verify-rendered-review.ts`

`holdsAllowance` becomes `(sites.get(siteId)?.repairs_used ?? 0) < DESIGN_REPAIR_ALLOWANCE`. Nothing else (the homepage-design manifest read stays — sibling leaf's migration).

### `run-satellite-live-replay.ts`

`hasDesign` (line ~948) probes `05-design-system/site-design/manifest.json`; `recordStep`'s manifest read (line ~979) uses the same path. Nothing else.

### `verification-gates.json` + `SKILL.md`

Gate `homepage-directions-valid` args gains `"${network_root}"`. SKILL.md: description stays homepage-skill name; subroutine table outputs become `05-design-system/site-design/`; the repair row describes the package repair; the phase-lane prose keeps its prep/dispatch mechanics (filenames unchanged); note inputs `network_root` feeds the directions gate.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a wrong or red planned test returns as a mismatch with evidence.
- Do not touch `verify-rendered-review.ts` beyond the `holdsAllowance` line and its imports already present (`DESIGN_REPAIR_ALLOWANCE` is already imported): review routing belongs to a sibling leaf; the exception is nothing.
- Do not add fallbacks for missing sitemaps/bodies beyond what the tests name: the check refuses, prep emits as tested.
- Do not rename `homepage-design-*` 00-network files or the phase/skill names: locked design note.
- Do not run `akrogon verify` or commands outside section 7; run targeted tests only.

Any interface clash (e.g. `openCycleSite` shape not matching the brief) returns a mismatch, not a workaround. Restating: test edits, out-of-scope edits and invented behavior are excluded; the only exception is a revised brief from A.

## 6. Ordered steps

1. `homepage-design.ts` constant + `verify-rendered-review.ts` `holdsAllowance` → run the verify allowance tests + design-prep blocked/emit tests (criterion 4).
2. `site-design.ts` `SITE_PACKAGE_RULES` export (verbatim text above) → design-instructions literal test (criterion 3; the `--check-subroutines` half stays red until U2 lands).
3. `check-homepage-directions.ts` rewrite → homepage-directions tests (criterion 2).
4. `design-prep.ts` rewrite → design-prep + repair-regressions tests (criteria 4, 5).
5. `check-design-instructions.ts` + `verification-gates.json` + `SKILL.md` + `fetch-font.ts` → design-instructions spec-key tests + fetch-font tests (criteria 2, 3).
6. `run-satellite-live-replay.ts` probe + recordStep → replay-no-design + photo-gate F4 (criterion 5).

Advisory size: ~10 files, under 50 turns.

## 7. Commands

```bash
bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/replay-no-design.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/fetch-font.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts
bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts
bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

Every criterion-2/3/4/5 command green except the noted `--check-subroutines` subroutine-text failures awaiting U2, committed as one or few commits on your worktree HEAD. The vendored-skill agreement parts that need U2's files are not yours to make pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
