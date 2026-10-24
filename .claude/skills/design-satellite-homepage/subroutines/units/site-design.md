---
name: site-design
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Write one site's saved homepage design under 05-design-system/homepage-design/ from industry plus direction only.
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

Read the spec YAML at `work.items[0].spec_path`. Fields: `unit`, `site_id`, `industry`, `direction`, `home_body_path`, `home_display_path`, `photos_path`, `output_dir`, and optionally `repair` carrying `{reasons, revision, repairs_used}`.

Read the site's verified home body markdown at `home_body_path`, the `home_display_path` sidecar, and the photos JSON at `photos_path`.

Give the design nothing else: the industry and the direction in the spec are the only steering. Do not hand the designer a wireframe, a house style, a fixed set of sections, or a reference catalog.

## Functional rules

The renderer owns `<head>`, the site header/chrome, nav chrome and the favicon; `home.html` is the `<body>` inner fragment only.

Semantic-carrier rule: every element carrying text must carry exactly one surface class (`bg-surface-base`, `bg-surface-card` or `bg-surface-elevated`) and exactly one text-role class (`text-role-body`, `text-role-heading`, `text-role-muted`, `text-role-link` or `text-role-inverse`). The palette's `semantic.colors.<scheme>.surface_foreground` declarations are what those classes resolve to.

Text sits on a solid colour. `home.css` never paints a `background-image`, gradient or image behind an element that carries text, or behind any of its ancestors up to the nearest surface carrier. The rendered contrast audit cannot measure text over a painted background and halts the build. Gradients and images belong only on elements with no text inside them.

The published binding rule, verbatim:

```
Bindings are {{ kind.id }} markers in home.html with optional inner whitespace.
copy.<sectionId> or copy.opening: the element's sole text child; the element receives that section's rendered markdown as innerHTML. Every copy group must be bound exactly once.
display.headline and display.line.<n> (1-based): text position; the h1 must be exactly one element whose sole text child is {{display.headline}}.
nav.<id>: text position; id is a nav url_path minus the leading slash ("/" becomes "home").
route.<slug>: href only; any sitemap slug resolves to its url_path. contact: href only; resolves to the contact url_path.
photo.<slot>: src or href only, resolving to the placed photo href. photo.<slot>.alt: alt only (decorative photos resolve empty).
A binding in the wrong position, an unknown id, an unbound copy section, or a missing h1 halts the build and writes binding-repair.json {site, binding, evidence, missing}.
home.html carries no <script>, no on* attribute and no javascript: attribute value.
```

## Output contract

Write under `<site_root>/05-design-system/homepage-design/` (the spec's `output_dir` resolves inside it):

- `manifest.json` — exactly the `HomepageDesignManifest` shape:
  ```json
  {
    "manifest_version": 1,
    "direction": "<spec direction>",
    "palette": {},
    "fonts": [],
    "revision": 1,
    "repairs_used": 0,
    "acceptance": null
  }
  ```
  `palette` is the tokens-yaml object shape from `satellite-tokens.schema.json` (`meta`, `primitive.colors.brand` with `primary`/`secondary`/`accent` scales, `semantic.colors.<scheme>.surface` and `.surface_foreground`).
- `home.html` — the bound body fragment following the rules above.
- `home.css` — the verbatim design styles. Use the semantic carriers for text contrast and `var(--design-font-heading)`/`var(--design-font-body)` for the chosen fonts.

Revision: a create unit, or an operator-named redesign where the spec carries no `repair` object, writes `revision: 1` and `repairs_used: 0` (when the spec carries no `revision` or `repairs_used` fields at all, that is revision 1 and repairs_used 0; an operator-named redesign of a site with a saved design raises previous revision by 1). A repair unit (the spec carries a `repair` object) writes `revision: repair.revision` and `repairs_used: 1`. Always `acceptance: null`.

## Fonts

For each chosen family run:

```bash
bun .claude/skills/design-satellite-homepage/scripts/fetch-font.ts <family_id> <role> <fallback> <design_dir>
```

It prints the `manifest.json` `fonts[]` entry JSON to stdout; paste it verbatim. A refusal exit (non-open licence or API error) means pick another family; never hand-write font files.

## Log

Write `outputs.log_path` as a log-facts log:

```yaml
---
skill: design-satellite-homepage
result: DONE
coverage: complete
units:
  - unit_id: <id>
    result: done
    outputs: [<design dir path>]
    findings: []
---
```
