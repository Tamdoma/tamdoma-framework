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
    extension.md    # Phase Contracts + rationale doc (required)
```

`<extension-id>` must match `^[a-z][a-z0-9-]*$` and must equal the `id`
field inside the manifest. Extension-aware blueprint references use that
same id.

## Contracts

- Manifest schema: `.claude/schemas/extension.schema.yaml`
- Phase Contracts: `extension.md` must carry `## Phase Contracts` with a `### Coverage` table using `produced_by` and `consumed_by` columns.
- Authoring and composition rules: `.claude/docs/extensions.md`

## Verification

Extension-aware verification scans this registry during `framework:verify`.
The registry holds `fixture-extension-proof/`, an integration fixture that
proves the extension mechanism end to end, and `journey-strategy-buildout/`,
the production strategy-buildout extension for the website blueprints. It also
holds `redirect-continuity/`, the opt-in prior-URL classification, static rule
emission, rebuild, and independent verification extension offered by all four
website-workspace blueprints.
