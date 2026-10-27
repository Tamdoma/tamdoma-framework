# Brief 2 — subroutine instructions + vendored skill (plan D1, D2, D8)

## 1. Goal

Rewrite the design-satellite-homepage subroutines for the whole-site design package and vendor the official frontend-design skill they load. Plan decisions D1, D2, D8.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` — green (already committed red).
2. `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` — will only pass once the sibling unit's checker lands on the lane; in your worktree the checker still checks old rules, so this stays red — expected, report it, not your failure. What you CAN verify: each rewritten file carries the exact fenced block, the vendored path literal, and no forbidden tokens (see step 6).

A planned test that stays red because its own expectation is wrong is a mismatch: return it, do not edit the test.

## 3. Read-first list

- `~/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts` — pins the vendored tree and the provenance fields
- `.claude/skills/design-satellite-homepage/subroutines/units/{site-design.md, network-plan.md}` and `subroutines/repairs/site-design-repair.md` — current files being replaced
- `.claude/skills/_shared/libraries/site-design.ts` — `PAGE_KIND_BINDINGS`, `SitePackage` manifest type, the validator the instructions must state
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/` — a committed hand-written package: the concrete output shape to instruct (manifest.json, chrome.html, site.css, logo.svg, mark.svg, templates/<kind>.html, fonts/)
- Source to vendor: `~/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/` (`SKILL.md`, `LICENSE.txt`) and `~/.claude/plugins/known_marketplaces.json` (`lastUpdated` field)

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/_shared/libraries/frontend-design/` — new: `SKILL.md` + `LICENSE.txt` copied **verbatim** (byte-identical) from the source above, plus `PROVENANCE.json`
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — rewritten
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — updated
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — rewritten

### `PROVENANCE.json`

```json
{
  "source_path": "<absolute path of the vendored-from frontend-design dir>",
  "source_repo": "anthropics/claude-plugins-official",
  "marketplace_last_updated": "<lastUpdated value from known_marketplaces.json>",
  "retrieved_at": "<ISO date>",
  "skill_sha256": "<sha256 of the copied SKILL.md>",
  "license": "Apache-2.0"
}
```

The plugin carries no version of its own: the marketplace stamp plus the SKILL.md sha256 is the version pin.

### `site-design.md` — rewrite (frontmatter: update description to the whole-site package; required input stays `spec_path`, optionals `directions_path`, `network_config_path`)

Contents, in order:

1. Inputs: spec YAML at `spec_path`. Fields: `unit`, `site_id`, `industry`, `direction`, `kinds` (page_kind → idea map), `sitemap_path`, `chrome_path`, `bodies_dir`, `home_display_path`, `photos_path`, `site_root`, `output_dir` (`05-design-system/site-design`), `cycle`, `revision`, `repairs_used`, and optionally `repair` carrying `{reasons, revision, repairs_used}`.
2. Session reading: read `.claude/skills/_shared/libraries/frontend-design/SKILL.md` before designing — the vendored skill supplies the design judgment. The steering inputs are `industry`, `direction`, and the per-kind `kinds` ideas only. Never hand the designer a wireframe, a house style, a fixed set of sections, or a reference catalog (these are the same forbidden-steering tokens the checker scans: style_hints, section_list, layout_catalog).
3. The rules: ONE fenced code block containing exactly this text verbatim (the save check's agreement gate compares it byte-for-byte with the library export — do not paraphrase, reorder or extend it):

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

4. Reading inputs: read `sitemap_path` for page kinds and slugs, `chrome_path`, every page body under `bodies_dir` whose sitemap kind this package covers (bodies bind as `{{{body}}}` and the template styles them — the session designs the container, not the copy), `home_display_path`, `photos_path`.
5. Output contract under `<site_root>/05-design-system/site-design/`: `manifest.json` (manifest skeleton: `{manifest_version: 2, cycle, revision, repairs_used, theme_mode, direction, palette, fonts, templates: {<kind>: "templates/<kind>.html"}, chrome: "chrome.html", stylesheet: "site.css", logo: "logo.svg", mark: "mark.svg", acceptance: null}` — `cycle`/`revision`/`repairs_used` copied verbatim from the spec; a create or operator-redesign unit writes `repairs_used: 0`), `chrome.html` (header/footer/menu chrome, identical on every page), `site.css`, `logo.svg`, `mark.svg` (draw a mark that still reads at 16px favicon size), `templates/<kind>.html` for every kind the sitemap uses, `fonts/`.
6. Fonts: `bun .claude/skills/design-satellite-homepage/scripts/fetch-font.ts <family_id> <role> <fallback> <design_dir>` prints the manifest `fonts[]` entry as JSON — paste it verbatim, then set `first_screen: true` on the faces the first screen uses (it emits `first_screen: false`). A refusal exit means pick another family; never hand-write font files.
7. Constraints: no `<script>` anywhere (menu behavior is renderer-owned); hub/children sections bind verified facts only — absent facts stay absent; no headings that print template part names.
8. Final gate: run `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` and fix every printed violation until exit 0.
9. Log: keep the existing log-facts block convention at the end.

### `site-design-repair.md` — rewrite

Same sections: vendored-skill session reading, the identical verbatim fenced `SITE_PACKAGE_RULES` block (byte-identical — same fenced block as site-design.md), read the existing package under `05-design-system/site-design/` plus the spec, `repair.reasons` steers, manifest writes `cycle`/`revision`/`repairs_used` copied from the spec, `acceptance: null`, same save check until exit 0. Applies only when the spec carries `repair`.

### `network-plan.md` — update

Directions entries become `[{site_id, direction, kinds: {<page_kind>: <idea>}}]`: one idea per page kind each site's sitemap uses (the unit reads each site's `<network_root>/<site_id>/03-ia/sitemap.json`; `network_root` arrives on the handoff inputs and the spec), distinct directions AND distinct ideas for the same kind across sites, no client/business/domain tokens in either. Add `network_root` to the frontmatter required inputs. The check invocation becomes `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <directions_path> <network_config_path> <network_root>` (3 args).

## 5. Do-not, reasons and exceptions

- Do not edit test files, scripts, or `site-design.ts`: sibling unit owns those; a rule-text clash returns a mismatch with evidence, never a paraphrase.
- Do not paraphrase or extend the `SITE_PACKAGE_RULES` text: the agreement check compares the fenced block byte-for-byte against the library export.
- Do not carry over the old `BINDING_RULE` text, the semantic-carrier class rule, or the "renderer owns `<head>`/chrome/favicon" statements: the package contract replaced them — the binding grammar now lives inside `SITE_PACKAGE_RULES`' `SITE_PACKAGE_BINDING` line.
- Do not keep `homepage-design/` paths in the outputs: the package dir is `05-design-system/site-design/`.

Restating: scope is exactly the four owned paths; the verbatim block is the contract; drift returns a mismatch.

## 6. Ordered steps

1. Copy `SKILL.md` + `LICENSE.txt` verbatim into `.claude/skills/_shared/libraries/frontend-design/`; write `PROVENANCE.json` (criterion 1: vendored tree + provenance tests).
2. Rewrite `site-design.md` (sections above; name `check-site-design.ts` literally — a test requires that string).
3. Rewrite `site-design-repair.md` (the fenced block identical).
4. Update `network-plan.md` (widened shape + 3-arg check + `network_root` input).
5. Run `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts`.
6. Self-verify (the real agreement check lands on the lane): `grep -c '_shared/libraries/frontend-design/SKILL.md'` both rewritten files ≥1; `grep -n 'SITE_PACKAGE_'` each file inside its fenced block covers every literal listed above; `grep -E 'style_hints|section_list|layout_catalog|layout:'` returns only the sentence forbidding them or nothing; `grep -n 'check-homepage-directions.ts'` in `network-plan.md` shows the 3-arg form; `grep -c 'check-site-design.ts'` `site-design.md` ≥1.

Advisory size: 4 files + 3 vendored files, under 20 turns.

## 7. Commands

```bash
bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Vendored tree + provenance committed, three subroutine files rewritten per the shapes above, `vendored-skill.test.ts` green. Committed as one or few commits on your worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
