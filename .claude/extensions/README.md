# Extensions

Extensions are named declarative blueprint composition units. Each
definition lives in one top-level registry directory and is referenced by
id from extension-aware blueprint fields.

## Layout

One directory per extension under this folder:

```text
.claude/extensions/
  <extension-id>/
    extension.yaml  # manifest (required)
    extension.md    # rationale doc (required)
```

`<extension-id>` must match `^[a-z][a-z0-9-]*$` and must equal the `id`
field inside the manifest. Extension-aware blueprint references use that
same id.

## Contracts

- Manifest schema: `.claude/schemas/extension.schema.yaml`
- Authoring and composition rules: `.claude/docs/extensions.md`

## Verification

This registry is inert until extension-aware verification is wired. The
current folder intentionally contains no registry-resident definitions.
