---
name: site-design-repair
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Repair an existing whole-site design package under 05-design-system/site-design/ against the reasons a binding halt or reviewer recorded.
inputs:
  required:
    - key: spec_path
      type: path
      description: Path of the per-site design spec YAML carrying a repair object.
  optional:
    - key: directions_path
      type: path
      description: The network directions file the spec's direction field derives from.
    - key: network_config_path
      type: path
      description: Network config path carried on the handoff for the directions gate family.
---

# Site Design Repair

Applies only when the spec carries a `repair` object.

## Session reading

Read `.claude/skills/_shared/libraries/frontend-design/SKILL.md` before designing — the vendored skill supplies the design judgment.

## Repair

Re-read the existing package under `05-design-system/site-design/` (`manifest.json`, `chrome.html`, `site.css`, `logo.svg`, `mark.svg`, `templates/`, `fonts/`) and the spec fields. The steering input is `repair.reasons`; apply it to the existing package — everything else stays. Each kind's `arrangements` value stays the declared container arrangement for that kind's template; a repair keeps it unless `repair.reasons` names it.

When `repair.kind` is `rebind` the repair touches only the home template's hero: `{{page.title}}` becomes the visible cover headline, `{{{display.lines}}}` renders the display lines beside it, the literal display copy leaves, and nothing else in the package changes. The save check (`check-site-design.ts`) applies as for any repair.

The output contract, the reading inputs, the font-fetch step and the constraints are the same as `units/site-design.md`; follow it. Write `manifest.json` with `cycle`, `revision`, `repairs_used` and `repair_cycle_id` copied from the spec and `acceptance: null`.

Every site carries a drawn design constraint resolved from its network_id and site_id: the heading and body font families are picked from the spec's 4-family role shortlists and brand.accent/brand.accentHover in every palette scheme keep their hue inside the drawn interval (hue_centre ± hue_halfwidth degrees, wrapping at 360°) with HSL saturation at or above saturation_min%.

The spec's `constraint` block names this site's draw the same way `units/site-design.md` describes. The resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea. The package under repair keeps satisfying it: when `repair.reasons` names a font family or an accent colour, or the package violates the constraint after the change, pick a replacement from the spec's `constraint` block and keep the rest of the package unchanged.

The `contact_profile` object carries the site's drawn contact pair resolved to `field_profile`, `layout` and `fields`; each field carries `id`, `label`, `type` and `required`. The contact template renders one control per field in order — `name` set to `id`, `type` rendered as the control's `type` attribute, `<textarea>` for `type: "textarea"`, `required` present as an attribute only when `field.required` is true, the `label` text beside the control — and no other named field. Contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do.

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
