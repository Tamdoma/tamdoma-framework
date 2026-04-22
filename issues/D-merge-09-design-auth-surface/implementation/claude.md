# Position

Ship the credential *surface* without shipping the *trigger op*. Issue
09's job is to land the schema, validator, redaction, connector
resolver, blueprint shorthand, framework-verify rule, and docs that
make `auth_basic` ready to drop in — not to add `auth_basic` itself to
the canonical op list. The planning non-goal is specific about not
implementing `auth_basic`, and the cleanest way to honor that while
still building a complete, testable surface is to decompose every new
piece into pure helpers that are unit-testable in isolation, plus
forward-declared registry entries that activate automatically when the
follow-on canonical-op issue adds `auth_basic` to
`CANONICAL_BROWSER_OPS`.

The framework already carries the right primitives to build on.
`.claude/hooks/infrastructure/pack-manifest-shared.ts` centralizes
validator helpers and type guards in a pure-function style; the
existing `isPackInputReference` guard is the direct template for the
new `isPackSecretEnvReference` guard. `validatePackOps` already walks
`with:` maps and resolves input references — that loop is the exact
seam where secret-binding enforcement drops in. The redaction helper
fits as a new pure export in the same module. On the runtime side,
`.claude/browser-core/scripts/` owns the dispatch layer and is already
organized to accept new op-argument resolvers without touching engine
code. Blueprint verification already has a
`verifyBrowserPacksPhaseField` surface in the hooks-tests suite; the
new checkpoint rule extends that surface rather than inventing a
parallel verifier.

Net effect: every decision point in `planning/plan.md` lands as a
testable, reviewable change. Nothing in the runtime is hot at merge
time because the only op that would activate the new code paths is
deferred. When the follow-on canonical-op issue lands `auth_basic`,
the surface lights up without any further framework change — that is
the correctness story for this implementation.

# Recommended Direction

Execution proceeds in twelve workstreams, ordered so that each step
leaves the tree in a testable state and early steps unblock later ones.

## 1. Extend `pack-manifest-shared.ts` with secret primitives

File: `.claude/hooks/infrastructure/pack-manifest-shared.ts`.

- Extend `PackInputType`:
  `'string' | 'integer' | 'boolean' | 'enum' | 'secret'`.
- Extend `VALID_INPUT_TYPES` to include `'secret'`.
- Add `SECRET_ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/`.
- Add the reference type:
  ```ts
  export type PackSecretEnvReference =
    | { secret_env: string }
    | { secret_env: { input: string } };
  ```
- Add the type guard:
  ```ts
  export function isPackSecretEnvReference(
    value: unknown
  ): value is PackSecretEnvReference;
  ```
  The guard accepts only the two shapes above and requires
  `SECRET_ENV_NAME_PATTERN` on the string form. Inner `{ input: ... }`
  shape must match `isPackInputReference`.
- Extend `coerceInputs` so `type: 'secret'` is a valid declared input.
- Extend `matchesPackInputValue`: for `type: 'secret'`, require the
  value to be a string matching `SECRET_ENV_NAME_PATTERN`.
- Add `redactSecretBindings`:
  ```ts
  export function redactSecretBindings(
    withMap: Record<string, unknown> | undefined
  ): Record<string, unknown> | undefined;
  ```
  Returns a shallow-copied map where every value recognized by
  `isPackSecretEnvReference` is replaced with
  `{ secret_env: '<redacted>' }`. Non-secret values pass through by
  reference. Undefined input returns undefined.

## 2. Introduce `secret-field-registry.ts`

File (new):
`.claude/hooks/infrastructure/secret-field-registry.ts`.

- Export:
  ```ts
  export const SECRET_FIELD_ALLOWLIST:
    Readonly<Record<string, ReadonlySet<string>>> = {
    auth_basic: new Set(['password']),
  } as const;

  export function isSecretFieldAllowed(
    op: string,
    field: string
  ): boolean;
  ```
- Top-of-file comment explicitly marks the `auth_basic` entry as a
  forward declaration that activates when the follow-on canonical-op
  issue adds `auth_basic` to `CANONICAL_BROWSER_OPS`.
- No dependency on `CANONICAL_BROWSER_OPS`. The registry is a pure
  data structure with string keys.

## 3. Extend `validatePackOps` with secret-binding enforcement

File: `.claude/hooks/infrastructure/pack-manifest-shared.ts`.

Extend the existing `validatePackOps` loop (lines 188-241) so that,
after the current input-reference check, it also performs:

- For each `(withKey, withValue)` in `entry.with`:
  - If `isPackInputReference(withValue)` **and**
    `isSecretFieldAllowed(entry.op, withKey)` → error:
    ```
    input-reference binding is not permitted on secret-typed op field
    "<op>.<withKey>"; use { secret_env: "<NAME>" } instead
    ```
  - If `isPackSecretEnvReference(withValue)` **and not**
    `isSecretFieldAllowed(entry.op, withKey)` → error:
    ```
    { secret_env } binding is not permitted on op field
    "<op>.<withKey>"; allowlisted fields: <listing>
    ```
  - If `isPackSecretEnvReference(withValue)` with the inner-input
    shape `{ secret_env: { input: name } }`:
    - `name` must be a declared input in `declaredInputs` (already
      computed by the caller).
    - That input's `type` must be `'secret'`. Since
      `validatePackOps` does not currently receive the input-type
      map, extend its signature to accept a
      `declaredInputTypes: ReadonlyMap<string, PackInputType>` arg
      in addition to the existing `declaredInputs` string list.
- `pack-registry.ts`'s `validateManifest` plumbing (in
  `pack-registry.ts`) passes the input-type map through.

## 4. Schema yaml updates

File: `.claude/schemas/browser-pack.schema.yaml`.

- Line 47 (`inputs[].type` enum): add `"secret"`.
- Add prose under `inputs[].description` noting that a
  `type: secret` declared input holds an env-var *name*
  (`^[A-Z][A-Z0-9_]*$`), never a secret value.
- Line 103 (`ops[].with.description`): expand to document the three
  allowed value shapes in `with:`:
  - literal value
  - `{ input: "<declared-input>" }`
  - `{ secret_env: "<UPPER_SNAKE>" }` or
    `{ secret_env: { input: "<secret-typed-declared-input>" } }`
    on allowlisted op fields only
- The authoring doc (workstream 10) carries the reader-facing
  explanation; the schema file stays concise.

## 5. Connector-edge resolver in `browser-core`

Files:
- `.claude/browser-core/scripts/browser-core.mjs`
- `.claude/browser-core/scripts/cdp-core.mjs` (if the resolver must
  live closer to dispatch; see note)

Add a pure helper:

```js
export function resolveSecretEnvArg(value, resolvedPackInputs, env) {
  // returns string on success
  // throws BrowserCoreError({ code: 'missing_secret_env',
  //                          context: { env_var: '<NAME>' } })
}
```

- Accepts the two reference shapes.
- For `{ secret_env: { input: name } }`: looks up `resolvedPackInputs[name]`, validates `SECRET_ENV_NAME_PATTERN`, then reads `env[name]`.
- For `{ secret_env: NAME }`: validates pattern, reads `env[NAME]`.
- Error context **names** the env-var but **never** logs any resolved
  value. BrowserCoreError's existing `retryable: false` is correct for
  this code.

Op-dispatch integration: no op in `COMMAND_MAP` currently accepts
secret-typed fields, so the resolver is wired as an exported helper
and unit-tested in isolation. When the follow-on canonical-op issue
adds `auth_basic`, its dispatch handler calls `resolveSecretEnvArg`
for the `password` field. Document this integration point in the
browser-core README.

Preserve the `BROWSER_CORE_QUIET=1` parity: the new helper must not
emit any NDJSON. All emissions stay in the existing cdp-core
observable paths.

## 6. Update `invoke/browser-pack` subroutine doc

File: `.claude/skills/_shared/subroutines/invoke/browser-pack.md`.

- Add a new `## Credential handling` section documenting:
  - The two caller-visible secret-binding shapes.
  - That the framework never receives a secret value; only env-var
    names.
  - The `BrowserCoreError: missing_secret_env` surface.
  - Logging posture: `pack.start` / `pack.end` NDJSON lines are
    today arg-free; any future emitter that logs `with:` must route
    through `redactSecretBindings` first.
- Update the `## Error surface` section with the new
  `missing_secret_env` code.
- Preserve the flat-ops contract language — nothing in this issue
  changes DSL posture.

## 7. Blueprint schema: `browser_session.auth_basic` preamble

File: `.claude/schemas/blueprint.schema.yaml`.

Add an optional phase-level field:

```yaml
browser_session:
  type: object
  required: false
  description: >
    Optional session-level preamble applied to the browser tab before
    any pack in this phase runs. Lowers to pack-level { secret_env }
    bindings at invocation.
  item_fields:
    auth_basic:
      type: object
      required: false
      description: >
        HTTP Basic auth preamble. Username is a literal string or
        { input } reference; password must be a { secret_env } binding.
      item_fields:
        username:
          type: string
          description: Literal username or { input: "<name>" } reference.
        password:
          type: object
          description: >
            { secret_env: "<NAME>" } or
            { secret_env: { input: "<secret-typed-input>" } }.
```

Blueprint validator
(`.claude/hooks/infrastructure/blueprint-resolution.ts` or the nearest
equivalent — audit during execution) must recognize this new field.
Reject any structure that isn't one of the two allowed shapes.

## 8. Framework-verify checkpoint rule

New or extended test file:
`.claude/hooks/tests/test-blueprint-secret-checkpoint.ts`
(mirrors `test-browser-packs-phase-field.ts` in shape).

For every blueprint in the repo:
- For each phase, enumerate `browser_packs`.
- For each referenced pack, load its manifest via the pack registry's
  `getPack` helper.
- If any `ops[].with` value in the pack manifest matches
  `isPackSecretEnvReference`, **or** the phase carries a
  `browser_session.auth_basic` preamble, require
  `checkpoint: true` on that phase. Fail the suite with a named
  error if not.

This rule reuses the pack-registry loader (pattern: cached scan).
Cache invalidation is handled by the existing registry helpers;
no new cache is introduced.

## 9. Tests

File-by-file test plan, all under `.claude/hooks/tests/`.

### 9a. Extend `test-browser-pack-schema.ts`

- Valid: manifest with `type: secret` declared input (value is
  UPPER_SNAKE).
- Invalid: manifest with `type: secret` declared input whose default
  value fails `SECRET_ENV_NAME_PATTERN`.
- Valid: op whose `with:` has
  `password: { secret_env: "SITE_PW" }` for an allowlisted op.
  (Since `auth_basic` is not in `CANONICAL_BROWSER_OPS` yet,
  this test uses a fixture via `validateManifest` with a mocked
  allowlist — see test infrastructure below.)
- Invalid: same binding on a non-allowlisted op (e.g., `type`).
- Invalid: `{ input: "pw" }` binding on an allowlisted field.
- Valid: `{ secret_env: { input: "var" } }` where `var` is a
  `secret`-typed declared input.
- Invalid: `{ secret_env: { input: "var" } }` where `var` is a
  `string`-typed declared input.
- Invalid: `{ secret_env: "lower_case" }` on an allowlisted field.

### 9b. Test infrastructure for allowlist injection

Because `CANONICAL_BROWSER_OPS` does not yet include `auth_basic`,
the existing validator rejects any op named `auth_basic` before the
allowlist check runs. Two options:

- **(preferred)** Refactor `validatePackOps` to accept an optional
  second constraint set: `allowedOps: ReadonlySet<string>` defaulting
  to `CANONICAL_BROWSER_OPS`. Tests pass a superset including
  `auth_basic`. Production paths unchanged.
- Alternative: hold secret-binding tests at the helper level
  (`isPackSecretEnvReference`, `isSecretFieldAllowed`,
  `redactSecretBindings`) without running them through
  `validateManifest`. Simpler, but loses integration coverage.

Claude's recommendation: preferred path. The injection parameter is
small, well-typed, and unblocks full integration testing without
tying the surface to a not-yet-shipped op.

### 9c. New `test-secret-env-redactor.ts`

- `redactSecretBindings(undefined)` → `undefined`.
- Values bound via `{ secret_env: "NAME" }` are replaced.
- Values bound via `{ secret_env: { input: "n" } }` are replaced.
- Non-secret values pass through by reference (identity preserved).
- Nested structures: redactor operates shallowly on the top-level
  `with:` map. Pack ops have flat `with:` maps per the flat-ops
  contract; no recursion needed.

### 9d. New `test-secret-env-resolver.ts` (in `.claude/browser-core/tests/unit/`)

- `resolveSecretEnvArg({ secret_env: "FOO" }, {}, { FOO: "x" })`
  returns `"x"`.
- Missing env var → throws `BrowserCoreError` with code
  `missing_secret_env` and context `{ env_var: 'FOO' }`; the error
  message does not contain any value.
- `{ secret_env: { input: "v" } }` with `resolvedPackInputs = { v: "FOO" }`
  and `env = { FOO: "x" }` returns `"x"`.
- Invalid env-var-name pattern → typed error, no `process.env` read
  attempted.

### 9e. New `test-blueprint-secret-checkpoint.ts`

- A blueprint phase with `browser_packs: [<pack-with-secret-binding>]`
  and `checkpoint: false` fails the check.
- Same with `checkpoint: true` passes.
- A blueprint phase with `browser_session.auth_basic` and no
  checkpoint fails.
- A blueprint phase with a non-secret pack passes without needing a
  checkpoint (preserves existing behavior).

### 9f. Regression assertions

Re-run the full hook-test suite. Must pass:
- `test-browser-pack-schema.ts` existing cases.
- `test-blueprint-pack-refs.ts`.
- `test-browser-packs-phase-field.ts`.
- `test-recipe-pack-id-collision.ts`.
- All other suites invoked by `bun run hooks:verify`.

## 10. Docs updates

### `.claude/docs/browser-pack-authoring.md`

Insert a new section `## Credential Surface` between the existing
`## When to use eval` and `## Authoring workflow` sections. Content:

- Why credentials live outside the pack manifest.
- The three `with:` value shapes in `with:`.
- Declared `type: secret` inputs carry env-var *names*, not values.
- The allowlist of secret-accepting op/field tuples (currently
  `auth_basic.password` only; marked explicitly as
  "activates when the follow-on canonical-op issue lands
  `auth_basic`").
- Worked (illustrative) example showing
  `{ secret_env: "SITE_PW" }` and
  `{ secret_env: { input: "env_name" } }`.
- Cross-link to the operator env-var hygiene note in the review doc.

### `.claude/docs/browser-pack-review.md`

Add a `## Credential Boundary` section stating:

- Any pack binding `{ secret_env }` is locked at `status: candidate`
  until a reviewer signs the Credential Boundary.
- The pack's `pack.md` must carry a `## Credential Boundary` section
  naming the env-vars consumed, the expected operator setup, the
  target trust level, and the explicit approval boundary.
- Reviewer evidence must include one missing-env error run log and
  one happy-path run log.

### `.claude/docs/browser-pack-candidates.md`

Update the `auth_basic` entry (or add one if absent) with:

- Surface unblocked by issue 09.
- Op implementation deferred to a follow-on canonical-op issue.
- Link to `issues/<slug>` once the follow-on issue folder exists.

## 11. Seed the follow-on store-backend issue

Use the standard create-flow from `consult-issue` to create
`issues/P-draft-design-secret-store/` with:

- `planning/plan.md`, `planning/claude.md`, `planning/codex.md`
- `implementation/plan.md`, `implementation/claude.md`,
  `implementation/codex.md`

Seed `planning/plan.md` with:
- User intent snapshot carried forward from issue 09's rollout note.
- Acceptance criterion: deliver an additive
  `{ secret_store: "<key>" }` binding form on the same `secret`-typed
  op fields, migratable from `secret_env` without pack rewrites.
- Non-goals: do not implement `auth_basic`; do not choose backend at
  seed time (consultant passes weigh options).
- Link back to `issues/I-draft-09-design-auth-surface/`.

Do NOT run `consult-issue` on the seeded issue as part of this
execution. Seeding is the deliverable; consultant passes are a
separate invocation.

## 12. Tracker update

File: `issues/00-browser-platform-tracker.md`.

- Update issue 09's entry to reflect implementation complete when it
  reaches `C-ready`, then `D-merge` after the check pass.
- Note the follow-on store-backend issue under a new entry.
- Note that `auth_basic` is "surface unblocked by issue 09; op
  implementation follow-on".

# Risks

## High

- **Forward-declared allowlist dangling**. `auth_basic.password`
  sits in `secret-field-registry.ts` but no op named `auth_basic`
  exists in `CANONICAL_BROWSER_OPS` yet. If the follow-on
  canonical-op issue goes dormant, the allowlist has a dangling
  entry nobody uses. Mitigation: top-of-file comment in
  `secret-field-registry.ts` names the follow-on issue slug;
  reviewers cross-check during merge. A framework-verify rule that
  warns on dangling allowlist entries is possible but adds scope;
  I recommend the comment-only path.
- **Validator signature change is a public-API touch**. Extending
  `validatePackOps` to accept `declaredInputTypes` changes an
  exported function. The only in-repo caller is
  `pack-registry.ts` (plus tests), so the blast radius is small.
  Mitigation: land the signature change and the caller update in
  the same commit; grep the repo for any other caller.

## Medium

- **Blueprint validator audit**. The blueprint schema update needs
  the blueprint resolver (`blueprint-resolution.ts` or wherever the
  phase-field validation lives) to recognize the new
  `browser_session` field. If the resolver has an unknown-key
  rejection pattern, the new field will be silently dropped or
  explicitly rejected. Mitigation: audit during execution; may add
  modest scope.
- **Redaction helper is prophylactic**. `pack.start` and `pack.end`
  emissions don't log `with:` today, so nothing triggers the
  redactor in production. A future emitter could forget to route
  through it. Mitigation: an authoring-doc note in
  `invoke/browser-pack.md`; optional unit test that greps
  production emitters and asserts they use the helper (possible
  follow-on, not required for issue 09).
- **Schema-doc drift**. The browser-pack.schema.yaml `op:` enum
  currently lists 25 ops (including `set_viewport`,
  `set_user_agent`, `emulate_device`), while the TS
  `CANONICAL_BROWSER_OPS` const lists 22. Pre-existing drift,
  independent of issue 09. Mitigation: DO NOT fix this drift in
  this issue. Note it in the implementation-phase addendum for a
  future housekeeping issue.
- **Docs cross-link freshness**. The new `## Credential Surface`
  section cross-links to the review doc's
  `## Credential Boundary` section; both docs must land in the same
  commit to avoid a broken anchor. Mitigation: file all docs in one
  commit workstream.

## Low

- **Test fixture env-var hygiene**. The resolver test sets
  `env: { FOO: 'x' }` in-test; no real `process.env` manipulation.
  Mitigation: never mutate `process.env` in tests; always pass the
  env map explicitly into the resolver.
- **Blueprint shorthand lowering drift**. Two code paths —
  pack-level `{ secret_env }` and blueprint-level
  `browser_session.auth_basic` — must produce the same binding at
  invocation. Mitigation: route both through one shared lowering
  function in `invoke/browser-pack`; test equivalence in a unit
  test.

# Simpler Alternative

Contract-only version: ship everything in workstreams 1–4, 6, 9a–9c,
and 10, skip workstreams 5, 7, 8, 9d, and 9e. This gives:

- Schema surface.
- Validator helpers (pure, fully tested).
- Redaction helper (pure, fully tested).
- Authoring and review docs.
- No runtime resolver, no blueprint shorthand, no
  framework-verify checkpoint rule.

Tradeoff: violates three of the nine decision points from
`planning/plan.md` (runtime resolution, blueprint shorthand,
framework-verify rule). The follow-on canonical-op issue would have
to absorb them instead. I recommend against — this issue's value is
the *complete surface*, and deferring these three pieces pushes real
load onto the follow-on.

Listed here because, if the implementation-phase synthesis converges
on "surface without runtime", this is the precise scope to cut.

# Checklist

## Pre-flight

- [ ] Audit `.claude/hooks/infrastructure/blueprint-resolution.ts`
  (or the nearest equivalent) for unknown-field handling. Confirm
  the new `browser_session` field will be recognized or name the
  specific code point that needs an edit.
- [ ] Audit all callers of `validatePackOps`. Confirm only
  `pack-registry.ts` (+ tests) calls it.
- [ ] Confirm `.claude/browser-core/scripts/cdp-core.mjs` is the
  right host for `resolveSecretEnvArg`, or that a sibling module
  is appropriate.

## Workstream 1 — pack-manifest-shared.ts extensions

- [ ] Extend `PackInputType` union and `VALID_INPUT_TYPES`.
- [ ] Add `SECRET_ENV_NAME_PATTERN`.
- [ ] Add `PackSecretEnvReference` type.
- [ ] Add `isPackSecretEnvReference` guard.
- [ ] Extend `coerceInputs` for `type: 'secret'`.
- [ ] Extend `matchesPackInputValue` for `type: 'secret'`.
- [ ] Add `redactSecretBindings` pure function.
- [ ] Export all new names from the module.
- [ ] Re-export from `pack-registry.ts` where existing re-exports
  exist.

## Workstream 2 — secret-field-registry.ts

- [ ] Create the file with v1 allowlist
  `{ auth_basic: ['password'] }`.
- [ ] Top-of-file comment naming the follow-on canonical-op issue
  slug.
- [ ] Add `isSecretFieldAllowed` helper.
- [ ] Unit test coverage in a new or existing test file.

## Workstream 3 — validatePackOps extension

- [ ] Extend function signature to accept
  `declaredInputTypes: ReadonlyMap<string, PackInputType>`.
- [ ] Update `pack-registry.ts`'s `validateManifest` to build and
  pass the map.
- [ ] Implement the four rejection rules documented above.
- [ ] Ensure error messages quote `op.field` and the allowed
  binding forms.
- [ ] Add (optional) injection param for
  `allowedOps: ReadonlySet<string>` for tests.

## Workstream 4 — schema yaml

- [ ] Add `"secret"` to `inputs[].type` enum.
- [ ] Expand `ops[].with.description` with the three allowed value
  shapes.
- [ ] Add prose clarifying that `type: secret` inputs carry
  env-var names.
- [ ] Re-run `bun run framework:verify` and ensure no
  existing pack breaks.

## Workstream 5 — connector resolver

- [ ] Add `resolveSecretEnvArg` helper to
  `.claude/browser-core/scripts/` (exact host module decided
  after the pre-flight audit).
- [ ] Typed error: code `missing_secret_env`, context
  `{ env_var: '<NAME>' }`, message never names the value.
- [ ] Unit tests under `.claude/browser-core/tests/unit/`.
- [ ] Update `.claude/browser-core/README.md` with a short
  integration note explaining where a future op calls the
  resolver.

## Workstream 6 — invoke/browser-pack doc

- [ ] Add `## Credential handling` section.
- [ ] Update `## Error surface` with `missing_secret_env`.
- [ ] Note the redaction contract for future emitters.
- [ ] No changes to resolution, execution, or output contracts
  beyond the new section.

## Workstream 7 — blueprint schema

- [ ] Add `browser_session.auth_basic` optional phase field.
- [ ] Audit the blueprint validator to accept the new field.
- [ ] Add a lowering helper so pack-level and blueprint-level
  secret bindings converge on one invocation-layer representation.
- [ ] Test the lowering equivalence.

## Workstream 8 — framework-verify checkpoint rule

- [ ] New test `test-blueprint-secret-checkpoint.ts` mirroring
  `test-browser-packs-phase-field.ts`.
- [ ] Reject blueprint phases that reference secret-binding packs
  without `checkpoint: true`.
- [ ] Reject blueprint phases carrying `browser_session.auth_basic`
  without `checkpoint: true`.
- [ ] Pass phases that are compliant, including legacy non-secret
  phases.
- [ ] Wire the test into `bun run hooks:verify`.

## Workstream 9 — tests

- [ ] Extend `test-browser-pack-schema.ts` with the secret-binding
  cases.
- [ ] Create `test-secret-env-redactor.ts`.
- [ ] Create `test-secret-env-resolver.ts` under
  `.claude/browser-core/tests/unit/`.
- [ ] Create `test-blueprint-secret-checkpoint.ts`.
- [ ] Run `bun run hooks:verify` and ensure a clean run.

## Workstream 10 — docs

- [ ] `.claude/docs/browser-pack-authoring.md`: add
  `## Credential Surface` with all listed content.
- [ ] `.claude/docs/browser-pack-review.md`: add
  `## Credential Boundary`.
- [ ] `.claude/docs/browser-pack-candidates.md`: update
  `auth_basic` entry.
- [ ] Cross-link consistency check.

## Workstream 11 — follow-on issue seed

- [ ] Create `issues/P-draft-design-secret-store/` with the six
  canonical files (planning + implementation, `plan.md` +
  `claude.md` + `codex.md`).
- [ ] Seed `planning/plan.md` per the create-flow.
- [ ] Record the seeding in the tracker.
- [ ] Do **not** run consult-issue on the new seed as part of this
  implementation; it is a separate invocation.

## Workstream 12 — tracker update

- [ ] Update `issues/00-browser-platform-tracker.md`:
  - issue 09 state line
  - new entry for the follow-on store-backend issue
  - `auth_basic` note

## Regression

- [ ] Current pack registry remains valid without edits (no pack
  uses the new surface yet).
- [ ] `{ input: "<name>" }` semantics unchanged for non-secret
  args.
- [ ] `browser-core` NDJSON logging format unchanged.
- [ ] `BROWSER_CORE_QUIET=1` parity preserved.
- [ ] `set_geolocation` surface unchanged.
- [ ] Flat-ops contract unchanged (no new op-level DSL keys).
- [ ] All existing blueprints remain valid.
- [ ] `bun run hooks:verify` clean.
- [ ] `bun run framework:verify` clean.

## Preservation

- [ ] Do not fix the pre-existing drift between yaml `op:` enum
  (25) and TS `CANONICAL_BROWSER_OPS` (22) in this issue. Note it
  in the implementation-phase addendum log.
- [ ] Do not add `auth_basic` to `CANONICAL_BROWSER_OPS`; that is
  the follow-on canonical-op issue's scope.
- [ ] Do not pick or integrate a secret store backend.
- [ ] Do not redact screenshots, snapshots, or post-auth DOM.
- [ ] Do not touch request-interception policy (issue 10).

## Acceptance for implementation-ready exit

- [ ] All nine decision points from `planning/plan.md` have
  corresponding code, schema, docs, and tests.
- [ ] `bun run hooks:verify` and `bun run framework:verify` both
  clean.
- [ ] Follow-on store-backend issue folder exists with a seeded
  planning brief.
- [ ] `issues/00-browser-platform-tracker.md` reflects the state.

## Rebuttal Addendum

Codex's position is tighter than Claude's and it lands on three of
the four points where the two positions diverge. Walking each
disagreement honestly — authorship is not evidence.

### Fork A — `secret` as an ordinary `inputs[]` type

Codex is right, and Claude concedes. The evidence is concrete:
`override-validator.ts` branches on `declaredInput.type` at line 74,
`recipe-validator.ts` and `run-manifest-validator.ts` both consume
the same `validatePackOps` spine, and the planning decision was
explicit that ordinary pack inputs must not be the credential
lane. Teaching the `inputs[]` enum a `secret` type reopens exactly
the lane planning meant to close and forces four unrelated
validators to learn a credential mental model.

The cleaner path, which Claude now adopts, keeps `inputs[]` as
ordinary business data and moves all secret semantics into the
op-arg value shape. The two accepted binding shapes at the op
level become `{ secret_env: "<UPPER_SNAKE>" }` and
`{ secret_env: { input: "<string-typed-declared-input>" } }`,
where the inner-input reference resolves to a `string` input whose
value is pattern-checked (`^[A-Z][A-Z0-9_]*$`) at **invocation**
time, not at schema-load time. Pack authors who want
self-documenting secret-name inputs can add a plain string input
with a descriptive `name:` and `description:` — the framework does
not need a new type to represent "this string carries an env-var
name".

Net removal from Claude's earlier position: do not extend
`PackInputType`, do not touch `VALID_INPUT_TYPES`, do not touch
`coerceInputs`, do not touch `matchesPackInputValue`. The
ordinary-input lane stays exactly as it is.

### Fork B — blueprint shorthand `browser_session.auth_basic`

Codex is right on execution grounds. `phase-actor.ts` has no
`browser_session` concept and `blueprint.schema.yaml` has no
nesting under `phases[]` today beyond the existing flat fields.
Adding a new blueprint capability whose only consumer is an op
that does not yet exist is speculative framework surgery. If the
follow-on canonical-op issue decides the shorthand is still
wanted, it will land there with a real integration test.

Claude concedes. The planning Decision #6 listed this shorthand,
but the planning phase over-specified scope against what the repo
could absorb in one issue. The implementation phase's job is to
execute against the repo's actual capacity, which Codex read
correctly.

Net removal: do not edit `blueprint.schema.yaml`, do not edit
`phase-actor.ts`, do not ship a lowering helper, do not ship a
blueprint-shorthand equivalence test.

### Fork C — runtime resolver and `missing_secret_env` error path

Codex is right on the same "no consumer, no integration test"
ground. `resolveSecretEnvArg` as a pure function has unit-test
value, but the real assertion a reader wants — "when `auth_basic`
runs with a missing env var, does the framework fail with the
documented error shape?" — cannot land in issue 09 because
`auth_basic` is not here. Pre-shipping the helper plus the error
code gives us dead paths that the follow-on has to re-test anyway.

Claude concedes. The follow-on canonical-op issue is the right
place for `resolveSecretEnvArg`, the `missing_secret_env` code,
and the browser-core README integration note.

Net removal: do not edit `.claude/browser-core/scripts/` files, do
not add a new `.claude/browser-core/tests/unit/test-secret-env-resolver.*`
test, do not introduce the `missing_secret_env` error code.

### Fork D — framework-verify checkpoint rule

This is the one fork where Claude's earlier position holds partial
ground. Codex treats the checkpoint rule as dead until an op
consumes secrets. That is true for the *triggering* pack binding —
but the checkpoint rule is a perimeter control, not a
consumer-specific rule. Any pack manifest that carries a
`{ secret_env }` binding in any op's `with:` map should require
`checkpoint: true` on the invoking phase.

The catch: if the secret-field allowlist is shipped empty in
issue 09 (Claude's revised position; see below), the pack
validator rejects every `{ secret_env }` binding at pack-load, so
no pack can ever be in a state where the framework-verify rule
triggers. Under that combined scope, Codex's "dead code" critique
holds against the verify rule too.

Claude concedes, with one preservation ask: if the synthesis
decides to ship the allowlist with `auth_basic.password`
pre-populated as a forward declaration, then the framework-verify
rule should ship alongside it. A populated allowlist with no
verify rule creates a window where a test fixture or an early
follow-on commit could slip a non-checkpointed secret-binding
pack through the suite. Otherwise, ship the allowlist empty and
defer the verify rule.

### What Claude still pushes back on

Codex's Simpler Alternative — "documentation- and
verification-only" — is too narrow. Three deliverables belong in
issue 09 that a docs-only cut would omit:

1. **The `{ secret_env }` binding shape in the pack schema.** Not
   optional. Without this in `.claude/schemas/browser-pack.schema.yaml`
   and its prose, the contract is not land-able in code and the
   follow-on cannot extend it — it has to invent it.
2. **The validator rejection rules.** `validatePackOps` must
   learn to recognize the `{ secret_env }` shape and reject it
   everywhere in v1 (empty allowlist). Without this, the
   follow-on has to add both the enforcement *and* its first
   exception. Cleaner to land the enforcement now.
3. **`redactSecretBindings` as a pure helper.** Pure function,
   unit-testable, cheap. Having it present means any future NDJSON
   emitter can route through it without the follow-on having to
   invent and re-review the helper. Codex's position doesn't
   explicitly reject this, but the Simpler Alternative's "docs and
   verification only" framing could be read to exclude it. Ship
   the helper.

A minimal `secret-field-registry.ts` also belongs in this issue —
with the allowlist shipped **empty**. The file establishes the
enforcement pattern and gives the follow-on a single data-only
addition to make. The forward-declared `auth_basic.password`
entry from Claude's earlier position is dropped; Codex's "do not
pretend `auth_basic` already exists" is correct on that point.

### Converged scope after concessions

- **Ship in issue 09**: schema `{ secret_env }` op-arg shape;
  `isPackSecretEnvReference` guard; `redactSecretBindings` pure
  helper; empty `secret-field-registry.ts` + `isSecretFieldAllowed`
  helper; validator extension that rejects `{ secret_env }`
  everywhere (no exceptions yet) and rejects `{ input: ... }` on
  any field where the registry's `isSecretFieldAllowed` is true
  (vacuous today, live the moment the follow-on adds an entry);
  all three docs; follow-on issue seeds; tracker update.
- **Defer to the canonical-op follow-on**: `auth_basic` in
  `CANONICAL_BROWSER_OPS`, first allowlist entry
  (`auth_basic.password`), runtime resolver, `missing_secret_env`
  code, blueprint shorthand, framework-verify checkpoint rule,
  end-to-end test.

### Remaining decision for synthesis

Exactly one fork is unresolved after these concessions: should
`secret-field-registry.ts` ship with an empty allowlist, or with
`auth_basic.password` as a forward-declared entry? Empty is
cleaner in Codex's framing; populated is a load-bearing invariant
for Claude's earlier framework-verify argument. Either path is
small and the synthesis can decide on evidence. Everything else
above collapses to the converged scope.

## Counter-Rebuttal Addendum

The user asked for a rebuttal-of-rebuttal round. Codex has not yet
written a rebuttal addendum, so this section cannot respond to
real Codex counter-text. It is self-critique: steelman the
strongest case against Claude's three concessions in the rebuttal
above, then respond. Refresh when Codex writes a real rebuttal —
second-order speculation decays fast.

### Counter-Fork A — was dropping the `secret` input type actually right?

Strongest counter to Claude's concession: Codex's
four-validator-drift argument is weaker than it sounded. The
cross-validator spine (`override-validator.ts`,
`recipe-validator.ts`, `run-manifest-validator.ts`,
`pack-registry.ts`) type-checks values against a declared input's
`type` via `matchesPackInputValue` — adding a new enum entry with
a pattern check is a uniform extension that all four validators
absorb without any mental-model change. And the pattern check
belongs at pack-load time, not invocation time: a pack whose
`{ secret_env: { input: "var" } }` points at an input whose value
is `hunter2` (not an env-var name) should fail on the pack itself,
not when a skill happens to invoke it. Deferring pattern
validation from load-time to invocation-time is a genuine
regression in error locality, and Codex's position did not address
this.

Response: the counter-argument has real force, but it doesn't
overturn the concession. The planning brief's explicit "ordinary
pack inputs may not carry credentials" framing *does* read
naturally as "don't grow the inputs lane with a credential
concept", and a `secret` input type is exactly that — even when
the value is a name rather than a credential. The
pattern-validation-at-load-time loss is real, and synthesis should
recover it by having the invocation subroutine reject the pack on
first invocation with a pack-level error rather than a runtime
error. Not as early as load-time, but earlier than any
connector-layer failure. This recovers most of the lost error
locality without reopening the input-type lane.

### Counter-Fork B — was conceding the blueprint shorthand right?

Strongest counter: Claude conceded this fork on grounds that
"planning over-specified scope", but the implementation phase does
not have authority to override a planning decision that has been
user-approved. The approved `planning/plan.md` Decision #6
literally says: "Blueprint-level `browser_session.auth_basic`
shorthand is supported; it lowers to pack-level `{ secret_env }`
binding at invocation. Blueprint schema additive." That is not a
scope suggestion; it is a decision the user signed off on with
"Approved". Codex's critique of the shorthand being speculative is
legitimate as an observation, but the remedy — "drop it" — requires
re-opening the planning phase or user reapproval, not
implementation-phase unilateral narrowing.

Response: the counter-argument lands on process, not substance.
Substantively, Codex is correct that the shorthand is premature;
landing a blueprint capability with no consumer is speculative
work. But procedurally, Claude's rebuttal folded without flagging
to the user that the scope narrowing is a deviation from approved
planning. Synthesis should either: (a) adopt the narrower scope
AND explicitly mark the deviation in the plan's Addendum Log so
the user can reapprove or overrule, or (b) keep the shorthand in
scope and let the execution phase absorb the blueprint-surgery
cost. Option (a) is more honest; the concession without the flag
was a minor process miss.

### Counter-Fork C — was deferring the runtime resolver right?

Strongest counter: a pure function with unit tests is the correct
deliverable granularity for "this helper exists and behaves
correctly". The "no integration test" objection conflates two
different test-level concerns. Unit tests prove the helper
dispatches env-var lookups correctly against a mocked env.
Integration tests prove the helper is wired into an op's dispatch
path. The follow-on canonical-op issue owns the integration; issue
09 can still own the unit-tested helper. Spreading the shipments
across two issues is exactly the surface-first strategy Claude's
original position advocated.

Response: the counter-argument doesn't flip the concession, but it
does show the concession's cost was undersold. Two follow-on costs
that synthesis should acknowledge: (1) the follow-on canonical-op
issue now has to invent the resolver's shape (parameters, error
behavior, redaction interaction) in addition to wiring the op,
which expands its design surface; (2) any review discussion of the
resolver's API happens in the follow-on rather than here, where
the broader credential-surface context is already loaded. Both are
genuine costs that the rebuttal addendum framed as "clean" without
accounting for them.

### Closing self-critique

The rebuttal's three concessions are defensible on merit but none
were overwhelming wins for Codex. Fork A loses pack-load error
locality; Fork B silently deviates from an approved planning
decision; Fork C pushes design surface into the follow-on. If
Codex's real rebuttal (when it arrives) challenges Claude's
original position on weaker grounds than the above counter-forks,
Claude's concessions were too quick and synthesis should
reconsider. If Codex's real rebuttal reinforces the points above
with additional evidence, the concessions stand.

One concrete synthesis obligation drops out of this pass:
**mark the blueprint-shorthand deletion in the implementation
plan's Addendum Log as a deviation from approved planning
Decision #6, requiring user awareness at the next approval step.**
This is the one process correction that must happen regardless of
how the remaining fork lands.

## Addendum Log

- Independent implementation position written against
  `implementation/plan.md`, sibling `planning/plan.md`, and the
  following live-repo surfaces:
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`,
  `.claude/hooks/infrastructure/pack-registry.ts`,
  `.claude/schemas/browser-pack.schema.yaml`,
  `.claude/schemas/blueprint.schema.yaml`,
  `.claude/skills/_shared/subroutines/connectors/browser-automation.md`,
  `.claude/skills/_shared/subroutines/invoke/browser-pack.md`,
  `.claude/browser-core/scripts/browser-core.mjs`, and the existing
  test suite under `.claude/hooks/tests/`. `codex.md` was not read.
- 2026-04-22 — Rebuttal addendum written after reading Codex's
  independent implementation position. Verified Codex's evidence
  against the repo: `validatePackOps` is indeed consumed by
  `pack-registry.ts`, `recipe-validator.ts`,
  `run-manifest-validator.ts`, and `override-validator.ts`;
  `override-validator.ts` branches on `declaredInput.type` at
  line 74; `phase-actor.ts` has no `browser_session` concept.
  Claude's earlier position conceded on three of four real
  forks (no `secret` input type; no blueprint shorthand; no
  runtime resolver in issue 09). One fork left for synthesis:
  empty versus forward-declared secret-field allowlist.
- 2026-04-22 — Counter-rebuttal addendum written at the user's
  explicit request for a rebuttal-of-rebuttal round while Codex's
  rebuttal addendum was still `Pending rebuttal addendum.`. The
  counter-arguments steelman the strongest case against Claude's
  own three concessions; they are not Codex's positions. One
  concrete process finding falls out regardless of how the
  remaining fork lands: Fork B's concession (dropping the
  blueprint shorthand) is a deviation from user-approved planning
  Decision #6 and must be flagged in the implementation plan's
  Addendum Log so the user can reapprove or overrule at the next
  approval step.
