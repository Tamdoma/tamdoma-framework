# Subroutine: tokens/typography-scale

## Purpose

Record client-supplied fonts as delivery facts, from any source.

## When to Use

Invoke during Step 4 of design-create-design-system.

## Process

### Client Fonts From Any Source

Record every font the client supplies (brand guidelines, asset folders, hosted kits) as one entry per family under `primitive.typography.client_fonts.fonts`. Any source is valid: `local`, `provider-embed`, `google`, or `system`. There is no preferred provider and no rejected-family list.

Each entry carries exactly these fields:

```yaml
client_fonts:
  assets_root: ""  # Relative to the directory holding the tokens file
  fonts:
    - family: ""              # string
      roles: []               # string[] — roles this family covers (heading, body, mono)
      faces: []               # {weight_min: int, weight_max: int, style: normal|italic|oblique}[]
      variable_axes: []       # {tag: string, min: number, max: number}[]
      language_coverage: []   # string[] — subset names such as latin, latin-ext
      source: ""              # local | provider-embed | google | system
      files: []               # {path: string (relative to assets_root), weight_min: int, weight_max: int, style: normal|italic|oblique}[]
      embed_url: null         # string | null — exact embed URL or null
      license_evidence: ""    # string
      access:
        status: ""            # granted | missing | not-needed
        evidence: ""
        owner: ""             # client | operator
```

A font the client named but did not deliver (no files, no license, no granted access) is still recorded, with `access.status: missing` and `owner: client`.

`font_family.heading` and `font_family.body` hold a family name only for roles the client supplies; otherwise they stay empty. `mono` is a free-form optional string.

### Operator-Tooling System Mode

When `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, record one system entry:

```yaml
typography:
  font_family:
    heading: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    body: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
  client_fonts:
    assets_root: ""
    fonts:
      - family: "system-ui"
        roles: [heading, body, mono]
        faces: []
        variable_axes: []
        language_coverage: []
        source: system
        files: []
        embed_url: null
        license_evidence: ""
        access:
          status: not-needed
          evidence: "operator tooling UI"
          owner: operator
```

### Font Import

Emit a font `@import` only when a recorded font has a non-null `embed_url`:

```css
@import url('[EMBED_URL]');
```

Omit the import for `local` files (loaded via `@font-face` downstream) and for `system` mode.

## Output

Returns the typography token structure: `font_family` roles plus `client_fonts` with one entry per recorded family.

## Validation

- [ ] Every client-supplied family is recorded with all 10 fields and a valid `source`
- [ ] `font_family.heading`/`body` are filled only for client-supplied roles
- [ ] `files[].path` values are relative to `assets_root`
- [ ] Operator-tooling mode records the system entry with `access.status: not-needed` and `embed_url: null`
- [ ] `@import` emitted only for entries with a non-null `embed_url`
