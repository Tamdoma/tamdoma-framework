---
name: site-design
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Write one site's whole-site design package under 05-design-system/site-design/ from industry, direction and per-kind ideas only.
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

Read the spec YAML at `work.items[0].spec_path`. Fields: `unit`, `site_id`, `industry`, `direction`, `kinds` (page_kind → idea map), `sitemap_path`, `chrome_path`, `bodies_dir`, `home_display_path`, `photos_path`, `site_root`, `output_dir` (`05-design-system/site-design`), `cycle`, `revision`, `repairs_used`, `client_link_placement` (the site's link-plan placement: footer | rank | home | null — when it is footer the chrome must carry `{{{client_link}}}` inside its footer), `lockup` (the directions-declared brand lockup: `integrated` means the site name is part of the logo artwork, `separate` means a mark beside a text wordmark), `pinning` (the directions-declared header pinning: `sticky` or `static` — SITE_PACKAGE_PINNING below binds the header's CSS position to it), `arrangements` (the directions-declared container arrangement per page kind, keyed like `kinds`: `one-column`, `two-column`, `grid`, `stepped` or `split`), and optionally `repair` carrying `{reasons, revision, repairs_used, kind?}` — `kind` names the repair family, `rebind` for the home-hero rebinding.

## Session reading

Read `.claude/skills/_shared/libraries/frontend-design/SKILL.md` before designing — the vendored skill supplies the design judgment.

The steering inputs are `industry`, `direction` and the per-kind `kinds` ideas only. Never hand the designer a wireframe, a house style, a fixed set of sections, or a reference catalog (style_hints, section_list, layout_catalog).

## The rules

```
The site design package lives at SITE_PACKAGE_DIR (05-design-system/site-design): manifest.json plus every file the manifest declares — one template per sitemap page kind, chrome.html, site.css, logo.svg, mark.svg and fonts/.
The save check is `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>`; it exits 1 printing "rule: detail" lines until every violation is fixed.
SITE_PACKAGE_MANIFEST: manifest.json parses, manifest_version is 2, cycle/revision/repairs_used are numbers, theme_mode is light|dark|both, direction and the declared-file paths are non-empty strings, palette and templates are objects, fonts is an array, acceptance is present.
SITE_PACKAGE_FILE_MISSING: every declared file exists under the package dir.
SITE_PACKAGE_THEME_MODE: palette carries exactly the scheme set theme_mode declares (light|dark, or both when theme_mode is both).
SITE_PACKAGE_PALETTE_KEY: palette groups stay inside surface|text|border|brand|surface_foreground and keys stay inside the renderer token key sets.
SITE_PACKAGE_PALETTE_VALUE: every token key carries a #rrggbb hex value; surface_foreground.<surface>.<role> is a <group>.<key> token reference inside the token key sets.
SITE_PACKAGE_BINDING: templates and chrome carry only bindings inside their kind's set — {{name}} text positions, {{{name}}} renderer-owned HTML; unknown ids and stray braces are violations. The sets: home: {{page.title}}, {{site.name}} text, {{{body}}}, {{{logo}}}, {{{display.lines}}} HTML; service, service_city, blog_post, about, contact, thank_you (the generic fallback for any unlisted kind): {{page.title}}, {{site.name}} text, {{{body}}}, {{{logo}}} HTML; comparison, provider_review, topn_list, topic_hub, topic_cluster, geo_cluster: {{page.title}}, {{site.name}} text, {{{body}}}, {{{items}}}, {{{logo}}} HTML; chrome.html: {{site.name}}, {{page.title}} text, {{{body}}}, {{{logo}}}, {{{nav}}}, {{{nav_links}}}, {{{client_link}}} HTML.
SITE_PACKAGE_TEMPLATE: every sitemap page kind declares a template.
SITE_PACKAGE_SCRIPT: no template, chrome or SVG carries <script>.
SITE_PACKAGE_HANDLER: no element carries an on* attribute.
SITE_PACKAGE_EXTERNAL: href/src/xlink:href/data/cite/poster/formaction/action and srcset/imagesrcset never carry external or javascript: references; CSS url() and @import never reference external URLs.
SITE_PACKAGE_CONTACT_FORM: the contact template carries exactly one form matching the site's drawn contact field profile — every field the profile names present with its required state and no other named field — and no action attribute.
SITE_PACKAGE_VIEWBOX: logo.svg and mark.svg declare a viewBox.
SITE_PACKAGE_MARK_TEXT: mark.svg carries no <text> element.
SITE_PACKAGE_FONT_NAME: every font file is named <family>-<subset>-<weight>-<style>.woff2 and its declared weight/style agree with the decoded name.
SITE_PACKAGE_FONT_SHA: every font file's sha256 matches the manifest.
SITE_PACKAGE_CONTRAST: every declared semantic contrast pair of each scheme meets its ratio.
SITE_PACKAGE_MAIN: every template carries a <main> element for the skip-link target.
SITE_PACKAGE_HEADER: chrome's {{{nav}}} menu sits under a <header> element or an element carrying site-header or site-topbar, so the header measure can identify the chrome. The renderer also emits details.site-nav-group disclosures with a summary per group in {{{nav_links}}} — renderer-owned hooks a package may style.
SITE_PACKAGE_PINNING: the site spec's pinning value (sticky|static) binds the chrome header's position — a sticky spec needs a CSS rule giving the chrome's first <header> element or element carrying site-header or site-topbar position sticky or fixed, a static spec forbids such a rule, and a site root whose spec declares no pinning is not checked for it.
SITE_PACKAGE_H1: chrome and templates carry no literal <h1>; each template emits exactly one h1 source through {{page.title}}.
SITE_PACKAGE_CARRIER: rendered pages place every text element under exactly one bg-surface-<role> class and one text-role-<role> class (the semantic-carrier contract the audited contrast check enforces).
SITE_PACKAGE_RENDER: the real page emitter accepts the package — chrome parses, every binding expands, logo.svg viewBox carries unitless width and height.
SITE_PACKAGE_CLIENT_LINK: rendered pages carry the link plan's client link — a footer-placement site's chrome carries {{{client_link}}} in its footer, and every sitemap route's client-anchor count, position, text and target match the audit's link payload rule. Every {{{client_link}}} slot in chrome.html sits alone in its own block: its nearest non-inline ancestor holds no text other than the slot and no non-inline child elements (inline wrappers a, span, small, strong, em, b, i allowed).
SITE_PACKAGE_REACHABILITY: reachability is judged on rendered links by this save check and the audit, so every indexable page needs a link chain from home through chrome or content — nav_routes remains only the menu selection.
SITE_PACKAGE_TEXT_REPEAT: the network save pass (`bun .claude/skills/_shared/scripts/check-site-design.ts --network <network_root>`, run once per design round after its site packages are saved) refuses each site whose chrome or template literal sentence — normalized, at least four words, ending in sentence punctuation — equals a literal sentence in another site's package, naming the sentence and the other sites. Bindings and short interface labels are never compared, and refused sites take a design-review-request repair like the gate's other violations.
```

## Reading inputs

Read the sitemap at `sitemap_path` for page kinds and slugs, the chrome at `chrome_path`, every page body under `bodies_dir` whose sitemap kind this package covers (bodies bind as `{{{body}}}` and the template styles them — the session designs the container, not the copy), the display sidecar at `home_display_path`, and the photos JSON at `photos_path`. In the home template `{{page.title}}` is the visible cover headline and `{{{display.lines}}}` renders the sidecar's 0-3 lines beside it; never write the display copy as literal text.

Each kind's `arrangements` value is that kind's declared container arrangement: arrange the kind's template container by it (`one-column`, `two-column`, `grid`, `stepped` or `split`), the same steering role the kind's `kinds` idea plays, with no package check beyond the declared value.

Every site carries a drawn design constraint resolved from its network_id and site_id: the heading and body font families are picked from the spec's 4-family role shortlists and brand.accent/brand.accentHover in every palette scheme keep their hue inside the drawn interval (hue_centre ± hue_halfwidth degrees, wrapping at 360°) with HSL saturation at or above saturation_min%.

The spec's `constraint` block names this site's draw: `constraint.heading[].id` is the `family_id` fetch-font takes and `constraint.heading[].family`/`constraint.body[].family` the manifest family names; `constraint.accent` carries `hue_centre`, `hue_halfwidth` and `saturation_min`. Pick the heading and body entries freely across the shortlists and set the accent hexes so their hue lands inside the interval while meeting the saturation floor. The resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea.

The direction's named desktop nav treatment picks the chrome's desktop nav form: an inline bar of links, a side rail, a grouped menu (a dropdown, mega-panel or rail flyout of `details.site-nav-group` disclosures), or the collapsed menu toggle. An always-visible bar, rail or grouped menu adds one `{{{nav_links}}}` beside `{{{nav}}}`; the toggle alone carries `{{{nav}}}` only. Visible links are preferred when they fit at desktop width. Keep `{{{nav}}}` and the brand inside the header. `display: none` switches between the forms — never show `nav.site-nav` and the toggle at once.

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
  `cycle`, `revision` and `repairs_used` are copied verbatim from the spec; a create or operator-redesign unit writes `repairs_used: 0`.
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
- Renderer-owned hooks the package may style: `details.site-menu` and its `summary` (the `{{{nav}}}` toggle), inside it the empty `.menu-icon` span and the `.menu-label` span carrying the site's `menu_label`. `nav.site-nav` is the `{{{nav_links}}}` desktop list, inside it `details.site-nav-group` disclosures and their `summary` carry the grouped-menu panels, and `.site-header`/`.site-topbar` are the header hooks the measure locates. The renderer supplies no icon and no label styling. `section[data-section][style]` is the photo section wrapper the renderer injects around `.bg-surface-card`; it carries a zero-specificity `:where()` default (cover sizing, centered position, `clamp` padding) that any package rule replaces, so no `!important` is needed.
- Hub/children sections bind verified facts only — absent facts stay absent.
- No headings that print template part names.

## Final gate

Run `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` and fix every printed violation until exit 0. The same run also resolves the site's renderer like the build — `00-network/renderer-upgrade.json`, then `07-build/build-record.json`, else `RENDERER_VERSION` — and runs that version's frozen bundle in prepare mode on a byte copy of the site root; a bundle refusal or resolution failure prints one line naming the version and its source (`RENDERER_UPGRADE_INVALID`, `BUILD_RECORD_INVALID`, `SITE_PACKAGE_VERSION_UNSUPPORTED`, `RENDERER_VERSION_UNAVAILABLE`, `RENDERER_RUNTIME_UNTESTED`, `RENDER_CHECK_FAILED`), and the real site root is never written.

## Log

Write `outputs.log_path` as a log-facts log. List `manifest.json` and every file it declares as individual file paths in `outputs`, including each template, chrome, stylesheet, logo, mark, font file and font licence. Expand the declared-file entry below once per file. Never list the package directory.

```yaml
---
skill: design-satellite-homepage
result: DONE
coverage: complete
units:
  - unit_id: <id>
    result: done
    outputs:
      - <design dir path>/manifest.json
      - <design dir path>/<declared file path>
    findings: []
---
```
