---
name: site-design
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Write one site's whole-site design package under 05-design-system/site-design/, using industry, direction, per-kind ideas and any redesign reasons.
inputs:
  required:
    - key: spec_path
      type: path
      description: Path of the per-site design spec YAML emitted by design-prep.
  optional:
    - key: directions_path
      type: path
      description: The network directions file the spec's direction field derives from.
    - key: network_config_path
      type: path
      description: Network config path carried on the handoff for the directions gate family.
---

# Site Design

## Inputs

Read the spec YAML at `work.items[0].spec_path`. Fields: `unit`, `site_id`, `industry`, `direction`, `kinds` (page_kind → idea map), `sitemap_path`, `chrome_path`, `bodies_dir`, `home_display_path`, `photos_path`, `site_root`, `output_dir` (`05-design-system/site-design`), `cycle`, `revision`, `repairs_used`, `client_link_placement` (the site's link-plan placement: footer | rank | home | null — when it is footer the chrome must carry `{{{client_link}}}` inside its footer), `lockup` (the directions-declared brand lockup: `integrated` means the site name is part of the logo artwork, `separate` means a mark beside a text wordmark), `pinning` (the directions-declared header pinning: `sticky` or `static` — the SITE_PACKAGE_PINNING rule binds the header's CSS position to it), `arrangements` (the directions-declared container arrangement per page kind, keyed like `kinds`: `one-column`, `two-column`, `grid`, `stepped` or `split`), and optionally `repair` carrying `{reasons, revision, repairs_used, kind?}` — `kind` names the repair family, `rebind` for the home-hero rebinding, and optionally `redesign` carrying `{replaced_revision?, operator_reason?, gate_reasons}`.

Whenever the spec carries `redesign`, the new package resolves every listed reason: `operator_reason` and each `gate_reasons` entry. When `redesign.replaced_revision` is present, the saved package in `output_dir` is being replaced; read it only to see what failed.

## Session reading

Read `.claude/skills/_shared/libraries/frontend-design/SKILL.md` before designing — the vendored skill supplies the design judgment.

The steering inputs are `industry`, `direction`, the per-kind `kinds` ideas, and any `redesign` reasons. Never hand the designer a wireframe, a house style, a fixed set of sections, or a reference catalog (style_hints, section_list, layout_catalog).

Package artwork (hero art, inline SVG, icons, dividers, marks) relates to the site's subject and pages, and the subject wins over an off-subject motif a direction or kind idea names; a variety reason is met through composition, typography, nav, lockup and arrangement, never through off-subject art.

## Reading inputs

Read the sitemap at `sitemap_path` for page kinds and slugs, the chrome at `chrome_path`, every page body under `bodies_dir` whose sitemap kind this package covers (bodies bind as `{{{body}}}` and the template styles them — the session designs the container, not the copy), the display sidecar at `home_display_path`, and the photos JSON at `photos_path`. In the home template `{{page.title}}` is the visible cover headline and `{{{display.lines}}}` renders the sidecar's lines beside it; never write the display copy as literal text.

Each kind's `arrangements` value is that kind's declared container arrangement: arrange the kind's template container by it (`one-column`, `two-column`, `grid`, `stepped` or `split`), the same steering role the kind's `kinds` idea plays, with no package check beyond the declared value.

Every site carries a drawn design constraint resolved from its network_id and site_id: the heading and body font families are picked from the spec's 4-family role shortlists and brand.accent/brand.accentHover in every palette scheme keep their hue inside the drawn interval (hue_centre ± hue_halfwidth degrees, wrapping at 360°) with HSL saturation at or above saturation_min%.

The spec's `constraint` block names this site's draw: `constraint.heading[].id` is the `family_id` fetch-font takes and `constraint.heading[].family`/`constraint.body[].family` the manifest family names; `constraint.accent` carries `hue_centre`, `hue_halfwidth` and `saturation_min`. Pick the heading and body entries freely across the shortlists and set the accent hexes so their hue lands inside the interval while meeting the saturation floor. The resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea.

The direction's named desktop nav treatment picks the chrome's desktop nav form: an inline bar of links, a side rail, a grouped menu (a dropdown, mega-panel or rail flyout of `details.site-nav-group` disclosures), or the collapsed menu toggle. An always-visible bar, rail or grouped menu adds one `{{{nav_links}}}` beside `{{{nav}}}`; the toggle alone carries `{{{nav}}}` only. Visible links are preferred when they fit at desktop width. Inline bar labels and the header CTA stay on one line at 1024 and wider. Keep `{{{nav}}}` and the brand inside the header. `display: none` switches between the forms — never show `nav.site-nav` and the toggle at once. The desktop menu as shown — links, or the closed menu button when collapsed — is fully on the first screen at 1024 and 1440 wide, 800 high: no menu item and no closed button sits past any screen edge (a side rail taller than the first screen therefore fails), and the save check refuses it under SITE_PACKAGE_HEADER_FIT naming the width. When the header sticks (sticky or fixed) at a width, set `scroll-padding-top` at that width covering the header's full drawn height, so an in-page link's heading target is not covered after the jump; the save check measures that arrival at 390 and 1440 and refuses a covered heading under the same rule, while enough `scroll-padding-top` or a header that does not stick is accepted.

The `contact_profile` object carries the site's drawn contact pair resolved to `field_profile`, `layout` and `fields`; each field carries `id`, `label`, `type` and `required`. The contact template renders one control per field in order — `name` set to `id`, `type` rendered as the control's `type` attribute, `<textarea>` for `type: "textarea"`, `required` present as an attribute only when `field.required` is true, the `label` text beside the control — and no other named field. Contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do.

## Output contract

Write under `<site_root>/05-design-system/site-design/`:

- `manifest.json` — the skeleton:
  ```json
  {
    "manifest_version": 2,
    "cycle": 0,
    "revision": 0,
    "repairs_used": 0,
    "repair_cycle_id": null,
    "theme_mode": "light",
    "direction": "<spec direction>",
    "palette": {},
    "fonts": [],
    "templates": {"<kind>": "templates/<kind>.html"},
    "chrome": "chrome.html",
    "stylesheet": "site.css",
    "logo": "logo.svg",
    "mark": "mark.svg",
    "acceptance": null
  }
  ```
  `cycle`, `revision`, `repairs_used` and `repair_cycle_id` are copied verbatim from the spec; a create or operator-redesign unit writes `repairs_used: 0`.
- `chrome.html` — header/footer/menu chrome, identical on every page.
- `site.css` — the design styles.
- `logo.svg` and `mark.svg` — draw a mark that still reads at 16px favicon size.
- `templates/<kind>.html` — one template for every kind the sitemap uses, its container arranged as the spec's `arrangements` declares for that kind.
- `fonts/` — fetched font files and their licence files.

## Fonts

For each chosen family run:

```bash
bun .claude/skills/design-satellite-homepage/scripts/fetch-font.ts <family_id> <role> <fallback> <design_dir>
```

It prints the manifest `fonts[]` entry as JSON; paste it verbatim, then set `first_screen: true` on the faces the first screen uses (it emits `first_screen: false`). A refusal exit means pick another family; never hand-write font files.

## Constraints

- No `<script>` anywhere — menu behavior is renderer-owned.
- Renderer-owned hooks the package may style: `details.site-menu` and its `summary` (the `{{{nav}}}` toggle), inside it the empty `.menu-icon` span and the `.menu-label` span carrying the site's `menu_label`. `nav.site-nav` is the `{{{nav_links}}}` desktop list, inside it `details.site-nav-group` disclosures and their `summary` carry the grouped-menu panels, and `.site-header`/`.site-topbar` are the header hooks the measure locates. The renderer supplies no icon and no label styling. `section[data-section][style]` is the photo section wrapper the renderer injects around `.bg-surface-card`; it carries a zero-specificity `:where()` default (cover sizing, centered position, `clamp` padding) that any package rule replaces, so no `!important` is needed. An open menu or group panel's covering styles (position, inset, background) sit on the panel list (`> ul`), not on `details[open]` or a sibling backdrop; the phone menu stays open until its toggle is used, and a group stays open until its toggle is used or another group in the same nav opens; the menu behavior and its CSS rule are renderer-owned.
- Hub/children sections bind verified facts only — absent facts stay absent.
- No headings that print template part names.

## Final gate

Run `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` and fix every printed violation until exit 0. The same run also resolves the site's renderer like the build — `00-network/renderer-upgrade.json`, then `07-build/build-record.json`, else `RENDERER_VERSION` — and runs that version's frozen bundle in prepare mode on a byte copy of the site root; a bundle refusal or resolution failure prints one line naming the version and its source (`RENDERER_UPGRADE_INVALID`, `BUILD_RECORD_INVALID`, `SITE_PACKAGE_VERSION_UNSUPPORTED`, `RENDERER_VERSION_UNAVAILABLE`, `RENDERER_RUNTIME_UNTESTED`, `RENDER_CHECK_FAILED`), and the real site root is never written.

## Log

Write `outputs.log_path` as a log-facts log. After the final gate exits 0, run `bun .claude/skills/design-satellite-homepage/scripts/log-outputs.ts <site_root>` and copy every line it prints as the unit's `outputs`, verbatim and in order — the lines already name `manifest.json` and every file it declares, so never derive or type the list by hand. Never list the package directory.

```yaml
---
skill: design-satellite-homepage
result: DONE
coverage: complete
units:
  - unit_id: <id>
    result: done
    outputs:
      - <one line per line log-outputs.ts prints, verbatim>
    findings: []
---
```
