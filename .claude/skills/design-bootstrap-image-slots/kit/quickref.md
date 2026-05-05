---
version: "1.0.0"
skill: design-bootstrap-image-slots
---

# Design Bootstrap Image Slots Quick Reference

Default-loaded context for deterministic `06-images/` bootstrapping.

## Runtime Inputs

| Input | Purpose |
|---|---|
| `persona_path` | Site identity, niche, geography, and stable persona id. |
| `anatomy_path` | Leaf 4 pages and page kinds. |
| `chosen_design_system_path` | Leaf 7 design tokens. |
| `output_path` | Site root that receives `06-images/`. |

## Output Files

| File | Purpose |
|---|---|
| `06-images/logo.svg` | Per-site deterministic logo reference. |
| `06-images/background.svg` | Per-site deterministic background reference. |
| `06-images/og-card-template.svg` | 1200 by 630 OG-card SVG reference. |
| `06-images/image-manifest.json` | Machine-readable slot contract consumed by Leaf 9. |
| `06-images/helper-prompt.md` | Operator-facing image-generation and EXIF-strip instructions. |
| `06-images/pages/<slug>/.gitkeep` | Drop-path marker for each page. |

## Dispatch Shortcuts

| Situation | Dispatch |
|---|---|
| Full bootstrap | Omit `handoff.subroutines`. |
| Design tokens changed only | `targeted/regenerate-svg-only` |
| Anatomy changed only | `targeted/regenerate-manifest-only` |

All dispatch paths use the same four runtime inputs listed above.

## Verification

Run:

```bash
bun test ./.claude/skills/design-bootstrap-image-slots/test/primitives.test.js ./.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js ./.claude/skills/design-bootstrap-image-slots/test/compositions.test.js ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js ./.claude/skills/design-bootstrap-image-slots/test/golden-fixtures.test.js ./.claude/skills/design-bootstrap-image-slots/test/missing-version-json.test.js ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js
bun run skills:scan
bun run hooks:typecheck
bun run framework:verify
```

The full end-to-end fixture run is covered by `pipeline-contract.test.js` against the current Leaf 4 and Leaf 7 planning snapshots.

## EXIF Reference

Canonical:

```bash
exiftool -all= -overwrite_original *.{webp,jpg,png}
```

Alternate:

```bash
magick mogrify -strip *.{webp,jpg,png}
```

Do not use `xattr -c` as an EXIF-strip command. It clears macOS extended attributes only.
