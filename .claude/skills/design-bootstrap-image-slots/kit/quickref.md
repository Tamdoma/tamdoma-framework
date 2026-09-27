---
version: "1.0.0"
skill: design-bootstrap-image-slots
---

# Design Bootstrap Image Slots Quick Reference

Default-loaded context for deterministic `06-images/` bootstrapping.

## Runtime Inputs

| Input | Purpose |
|---|---|
| `persona_path` | Producer-shaped site identity and stable persona id. |
| `page_schema_path` | Keyed page slugs and producer page kinds. |
| `design_tokens_path` | Satellite design-system name and colors in YAML. |
| `geography` | Human-readable target geography scalar. |
| `output_path` | Site root that receives `06-images/`. |

`output_path/06-images/slot-plan.json` is a file input, not a handoff key: `arch-plan-satellite-network` route `plan` writes it via `planImageSlots`. When the file exists this skill reads and validates it; when it is absent this skill derives the same plan in memory via `planImageSlots` and never writes it.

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
| Full bootstrap | Resolved route carries no entries. |
| Design tokens changed only | `targeted/regenerate-svg-only` |
| Page schema changed only | `targeted/regenerate-manifest-only` |

All dispatch paths use the same five runtime inputs listed above.

## Verification

Run:

```bash
bun test ./.claude/skills/design-bootstrap-image-slots/test/primitives.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/compositions.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/golden-fixtures.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/missing-version-json.test.js
bun test ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js
bun run skills:scan
bun run hooks:typecheck
bun run framework:verify
```

The full end-to-end fixture run is covered by `pipeline-contract.test.js` against the live persona, page-schema, and satellite-token producer contracts.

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
