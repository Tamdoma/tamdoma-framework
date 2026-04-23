---
name: invoke/browser-pack
type: shared
version: "1.0.0"
description: |
  Invoke a browser pack by id. Resolves the pack from the pack registry at
  .claude/browser-packs/, validates caller inputs against the pack's declared
  inputs schema, expands the flat ops list into sequential
  connectors/browser-automation invocations, and surfaces typed errors with
  pack_id context. Zero-runtime contract layer above the shared browser engine.
---

# Browser Pack Invocation

## Purpose

Let skills and orchestrator phases invoke a reusable browser workflow by
id instead of re-authoring operation scripts. Packs are flat ordered
lists of `browser-core` operations — a deliberately non-Turing-complete
recipe format. This subroutine is the single contract used by every
caller of a pack.

## Inputs

- `pack_id` (string, required): Kebab-case id of the pack to invoke.
  Must match a directory under `.claude/browser-packs/` with both
  `pack.yaml` and `pack.md` present.
- `inputs` (map, optional): Caller-supplied values for the pack's
  declared inputs. Keys must match `inputs[].name` in the manifest.

## Resolution contract

1. Load the pack registry at
   `.claude/hooks/infrastructure/pack-registry.ts`. Call
   `getPack(pack_id)`.
2. If `getPack` returns `undefined`, HALT with a typed error:
   ```
   BrowserCoreError: unknown pack_id "<pack_id>" — no directory under
   .claude/browser-packs/<pack_id>/ with a valid pack.yaml
   ```
3. Validate `inputs` against the pack manifest's `inputs[]` declaration:
   - Unknown keys → HALT with
     `BrowserCoreError: pack "<pack_id>" rejected input "<key>" (not declared)`.
   - Missing required inputs (no `required: false`) → HALT with
     `BrowserCoreError: pack "<pack_id>" missing required input "<name>"`.
   - Type mismatch against `type: string|integer|boolean|enum` → HALT
     with the field path and expected type.
4. Apply declared defaults for omitted optional inputs.

## Execution contract

Expand the flat `ops:` list into sequential
`connectors/browser-automation` invocations:

- For each entry in `ops[]`, invoke
  `connectors/browser-automation` with op name `entry.op` and the
  resolved `entry.with` arguments. Caller-input substitution is
  literal (no template strings; the schema forbids them).
- The ops list is not a DSL: there are no `if:`, `when:`, `loop:`,
  `retry:`, `wait:`, or `assert:` keys. If an op fails, bubble the
  underlying `BrowserCoreError` up immediately, wrapped in a
  `{ pack_id, op_index, op }` context field — do not re-classify the
  error.

## Credential handling

Issue 09 reserves `{ secret_env }` as a pack-op argument shape, but it
does not activate any live op field yet. The validator allows the shape
to be recognized and then rejects every current use because the
allowlist is empty.

- String form: `{ secret_env: "SITE_PASSWORD" }`
- Indirect form: `{ secret_env: { input: "password_env_name" } }`

Today this subroutine still performs only the existing caller-input
substitution for `{ input: "<name>" }`. It does not resolve
`{ secret_env }`, and it must not invent `missing_secret_env` or any
other runtime credential error until the follow-on canonical-op issue
ships the first consumer.

When future NDJSON emitters include resolved op-argument maps in
`pack.start` or `pack.end`, those emitters must route the raw `with:`
map through `redactSecretBindings` from
`.claude/hooks/infrastructure/pack-manifest-shared.ts` before logging.

Operator setup for render-into-env patterns lives in
[Secret Env Operator Setup](../../../../docs/secret-env-operator-setup.md).
That guide explains how to make the named env var present at invocation
time without changing this subroutine's current non-resolving behavior.

## Logging

Emit NDJSON lines on the skill's stderr pipe to match the logging
style `browser-core` already uses for `cdp.attach` / `render.ok`:

- `{"event":"pack.start","pack_id":"<id>","pack_version":"<version>"}`
- `{"event":"pack.candidate","pack_id":"<id>","pack_version":"<version>"}` when the resolved manifest has `status: candidate`
- `{"event":"pack.deprecated","pack_id":"<id>","pack_version":"<version>"}` when the resolved manifest has `status: deprecated`
- `{"event":"pack.end","pack_id":"<id>","outputs":{...},"duration_ms":<n>}`

Honor `BROWSER_CORE_QUIET=1` parity with the existing `browser-core`
observable stderr stream.

## Outputs

Outputs are the `outputs[]` entries declared in the pack manifest,
each resolved to a literal value by the pack's own ops. The
invocation returns a map `{ <output_name>: <value>, ... }`. Formats
are literal `file | string | json` — no template strings.

## Error surface

All failures propagate as `BrowserCoreError` with a `pack_id`
context field added:

- Unknown pack id → `unknown_pack`
- Caller-input validation failure → `invalid_pack_inputs`
- Underlying `browser-core` op failure → bubble the original
  `BrowserCoreError.code` with `pack_id` and `op_index` attached;
  do not reclassify.

## Related

- Pack manifest schema:
  `.claude/schemas/browser-pack.schema.yaml`
- Pack registry:
  `.claude/hooks/infrastructure/pack-registry.ts`
- Underlying browser capability:
  `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- Blueprint phase field:
  `browser_packs:` in
  `.claude/schemas/blueprint.schema.yaml` (additive field)
- Operator reference: `.claude/docs/browser-packs.md`
- Authoring guide: `.claude/docs/browser-pack-authoring.md`
