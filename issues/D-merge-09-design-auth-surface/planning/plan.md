# Design Auth Surface Planning Brief

Status: Approved
Approved on: 2026-04-22
Approved despite: `planning/codex.md` contained only
  `Pending independent planning position.` placeholders at approval
  time. The synthesis weighted Claude's independent position against
  four anticipated Codex forks captured in Claude's rebuttal
  addendum. The user explicitly approved the decision in that state
  and accepted that Codex did not contribute to this planning phase.

## User Intent Snapshot

- Requested change: decide how the framework handles
  credential-bearing pack inputs before any canonical op that
  consumes credentials ships.
- Decision outcome sought: a durable credential-transport and
  approval model for browser packs so `auth_basic` can be judged on
  a real trust boundary instead of informal convention.
- Why this matters now: issue 07 explicitly deferred `auth_basic`
  because credential handling is broader than an enum addition.
- Constraints and exclusions: do not pick or implement a secret-store
  backend in this issue. Do not ship `auth_basic` until the
  credential surface is approved. Do not broaden into request
  interception or general browser override policy.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.
- Decision trigger: user-approved on 2026-04-22 against the one-sided
  consultant record described in the approval note above.

## Scope

- Define the acceptable sources for credential-bearing values in
  pack invocation.
- Decide whether credentials can travel through existing pack input
  bindings or need a separate mechanism.
- Define the approval and review posture for credential-consuming ops.
- Record the downstream implications for `auth_basic`.

## Non-Goals

- Do not implement `auth_basic` in this issue.
- Do not choose a concrete secret-store product or service.
- Do not redesign general pack inputs that are not
  credential-bearing.
- Do not decide request interception or network mutation policy.

## Inputs Reviewed

- `planning/plan.md` (seed brief from issue 07 Fork D deferral).
- `planning/claude.md` — independent position, anticipatory
  rebuttal addendum, anticipatory counter-rebuttal addendum.
- `planning/codex.md` — placeholder only, treated as absent for
  synthesis weighting.
- `.claude/docs/browser-pack-authoring.md` — existing
  `{ input: "<name>" }` binding form, the explicit
  "credentials stay with the underlying `browser-core` install"
  rule, and the flat-ops / no-DSL contract.
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md` —
  `pack.start` / `pack.end` NDJSON logging and
  `BROWSER_CORE_QUIET=1` observable posture.
- `.claude/settings.json` — the settings perimeter that blocks the
  agent from reading or writing `.env`, `.env.*`, `**/secrets/**`,
  `*.key`, `credentials.json`.
- `.claude/workspaces/website/blueprints/national-brand-website.md`
  — only existing credentialed flow in the repo, already
  env-var-only (`GOOGLE_OAUTH_CLIENT_ID`,
  `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`).
- `issues/00-browser-platform-tracker.md` — `auth_basic` is named
  scope-risk in issue 07 and formally deferred to this issue.

## Findings

- The current pack contract transports caller values through the
  literal `{ input: "<name>" }` binding form; that form is adequate
  for ordinary business inputs and not sufficient for credentials.
- The framework already implicitly lives on an env-var-only
  credential posture: `GOOGLE_OAUTH_*` for analytics, and a
  settings perimeter that forbids the agent from reading
  credential-shaped files. Issue 09's job is to make that implicit
  posture explicit, typed, and schema-enforced.
- Any future credential op needs a threat model that names storage,
  review, and operator approval expectations at three layers: the
  pack manifest, the invocation subroutine's logs, and the
  blueprint phase's approval gate.
- The flat-ops contract (no `if:`, `when:`, `loop:`, `retry:`,
  `wait:`, `assert:` keys) is load-bearing and must not be
  destabilized by credential handling.

## Judge Synthesis

This synthesis treated Claude's independent position as one side
and the four plausible Codex forks captured in Claude's anticipatory
rebuttal as the best available proxy for the missing Codex position.
The user explicitly approved the decision in that state. The
one-sided nature of the inputs is preserved here for auditability;
the decision itself is no longer provisional.

### Fork 1 — where the credential value is sourced

- Claude: connector-sourced. Pack declares
  `{ secret_env: "UPPER_SNAKE" }` in `with:`; the connector resolves
  `process.env.UPPER_SNAKE` at op time. The value never enters the
  invoking skill, `invoke/browser-pack`, or the pack arguments log
  frame.
- Codex (anticipated): caller-sourced via a typed `secret` input
  inside the existing `{ input }` form. One binding form. Logger
  redacts by walking manifest field types.

Resolution: **Claude wins on topology**. Redaction-by-filter is
fundamentally weaker than "the value never reaches this layer".
Connector-sourcing keeps the credential out of every layer above
the connector; caller-sourcing relies on a log-time filter that
must be bug-free across every future caller, logger, and error
path. Per-invocation variance — the main Codex counter — is
preserved by allowing `{ secret_env: { input: "<env_var_name>" } }`
where the *name* of the env var is caller-supplied but the value
is not. This keeps credential values connector-local while giving
callers a knob.

### Fork 2 — transport choice (env var vs. workspace file)

- Claude: env-var transport via `process.env`.
- Codex (anticipated): workspace-scoped file transport
  (`.spec/workspaces/<name>/secrets/<key>` or encrypted analogue).

Resolution: **Claude wins on perimeter preservation**. Both
transports require operator hygiene; neither is self-auditing. The
decisive asymmetry is that env vars require hygiene *outside* the
framework's perimeter, while any in-repo file transport would
require the framework to *grow* a perimeter exception — which is
out-of-scope per the explicit non-goal "do not pick or implement a
secret-store backend in this issue". Env vars are backend-neutral:
every real store option exposes an env-injection CLI.

### Fork 3 — pick a concrete secret store now

- Claude: defer the store. Env-var shape for v1; additive
  `{ secret_store: "<key>" }` slot reserved for a later issue.
- Codex (anticipated): pick a real backend now (OS keychain,
  1Password, Vault, Doppler, Infisical) or block `auth_basic`
  until the store issue closes.

Resolution: **Merged**. Claude wins the non-goal argument —
picking a store in this issue violates the brief. But Codex's
calcification concern has bite: `secret_env` being "v1" suggests
it hardens once flows ship. The merged move: accept the env-var
transport as v1, and commit in this plan to filing an immediate
follow-on "design credential store backend" issue as a first-class
acceptance criterion. The store issue is a planning-layer
commitment; every `secret_env` usage landing before it closes must
survive the migration to a `secret_store`-capable transport.

### Fork 4 — pack-level binding vs. blueprint-level preamble

- Claude: pack-level `{ secret_env }` inside `with:`; blueprint
  supplies only the `checkpoint: true` approval boundary.
- Codex (anticipated): blueprint-level
  `browser_session.auth_basic: { ... }` preamble; packs stay
  credential-free.

Resolution: **Merged**. Claude wins the compositional-parity
argument: forcing the blueprint schema to grow for every
credentialed op category is a heavier long-term tax than a
one-time pack-schema union member. But Codex's "blueprint-level
for common-case simplicity" has real operator-ergonomics value.
The merged move: pack-level binding form is the primary surface;
blueprint-level `browser_session` is *also* supported as a
lighter-weight "every phase in this blueprint uses this account"
shorthand that lowers to the same `{ secret_env }` binding at
invocation time. Operators wanting per-invocation variance get
the pack-level form; operators wanting single-account blueprints
get the shorthand. Both converge on one connector code path.

## Decision

1. **Manifest surface.** Add input type `secret` and binding form
   `{ secret_env: "<UPPER_SNAKE>" }` to
   `.claude/schemas/browser-pack.schema.yaml`. Forbid
   `{ input: "<name>" }` on op fields typed `secret`. Allow
   `{ secret_env: { input: "<env_var_name>" } }` for
   caller-supplied env-var names (value still connector-sourced).
2. **Connector resolution.** `connectors/browser-automation`
   resolves `process.env.UPPER_SNAKE` at op dispatch time. Missing
   env var raises `BrowserCoreError: missing_secret_env` naming
   the variable but not any value.
3. **Logging.** `invoke/browser-pack` walks manifest field types
   when emitting `pack.start` / `pack.end` NDJSON and replaces any
   `secret`-typed arg value with `"<redacted>"`. Redaction is by
   field-class, not key-name. Regression test asserts the literal
   value never appears in either emission. `BROWSER_CORE_QUIET=1`
   parity preserved.
4. **Reviewer posture.** Credentialed packs are schema-locked at
   `status: candidate` until a reviewer signs a required
   `## Credential Boundary` section in `pack.md` naming env vars,
   operator setup, target trust level, and approval boundary.
   Evidence must include one missing-env-error run log and one
   happy-path run log.
5. **Blueprint posture.** framework-verify fails when a blueprint
   phase references a pack with any `secret`-typed arg without
   `checkpoint: true`. Blueprint-level
   `browser_session.auth_basic` shorthand is supported; it lowers
   to pack-level `{ secret_env }` at invocation.
6. **Op-field allowlist.** V1 allows `secret` typing on
   `auth_basic.password` only. Expansion requires an explicit
   allowlist addition in a future issue.
7. **Framework-verify lint.** Flag op contracts that name
   credential-shaped fields (`password`, `token`, `api_key`,
   `secret`, `bearer`) without typing them `secret`.
8. **Immediate follow-on.** File "design credential store backend"
   issue whose acceptance criterion is an additive
   `{ secret_store: "<key>" }` binding form on the same
   `secret`-typed op fields, migratable without pack rewrites.
9. **Echo-channel discipline.** `secret`-typed binding is explicitly
   *not* legal on `type.text`, `eval.script`, `html.*` selectors,
   or `snapshot` arguments in v1. Post-auth DOM leakage is out of
   scope; the blueprint checkpoint is the operator's cue.

## Dependencies

- Issue 07 (canonical op surface expansion) remains legitimately
  blocked on this issue's close for `auth_basic` specifically.
- Future credentialed ops beyond `auth_basic` depend on this
  issue's schema surface plus an allowlist expansion.
- Store-backend issue is an immediate follow-on rather than a
  prerequisite — v1 ships against env-var transport.

## Detailed Checklist

### Decision work (this synthesis)

- [x] Credentials are forbidden from `{ input }` bindings on
  `secret`-typed op fields.
- [x] V1 binding form is `{ secret_env: "<UPPER_SNAKE>" }`.
- [x] New manifest field-type class: `secret`.
- [x] Env-var-only resolution in v1; store is an immediate
  follow-on, not this issue.
- [x] Blueprint phases consuming secret-typed packs must set
  `checkpoint: true`; framework-verify enforced.
- [x] Reviewer posture: automatic `candidate` lock plus required
  `## Credential Boundary` section in `pack.md`.
- [x] Logging redacts by field-type in `pack.start`/`pack.end`
  NDJSON.
- [x] V1 secret-typed field allowlist: `auth_basic.password`.
- [x] Blueprint-level `browser_session.auth_basic` shorthand
  supported; lowers to pack-level binding.

### Documents to update in the implementation phase

- [ ] `.claude/schemas/browser-pack.schema.yaml`
  - add `secret` to the input-type enum
  - add `{ secret_env: "<UPPER_SNAKE>" }` and
    `{ secret_env: { input: "<name>" } }` as accepted value shapes
    inside `with:` arg positions typed `secret`
  - forbid `{ input: ... }` on `secret`-typed positions
- [ ] `.claude/docs/browser-pack-authoring.md`
  - new section: `## Credential Surface`
  - restate the no-secrets-in-files rule
  - document `secret_env` with an example and the echo-channel
    allowlist
- [ ] `.claude/docs/browser-pack-review.md`
  - reviewer bar for credentialed packs
  - Credential Boundary signoff requirement
- [ ] `.claude/docs/browser-pack-candidates.md`
  - mark `auth_basic` as "design unblocked by issue 09, ships in
    next canonical-op issue"
- [ ] `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
  - add secret-resolution contract and caller-supplied-env-name
    path
  - add redaction rule for logging
  - add `missing_secret_env` error
- [ ] `.claude/schemas/blueprint.schema.yaml`
  - add optional `browser_session.auth_basic` shorthand that
    lowers to `{ secret_env }` at invocation
  - framework-verify rule: phase referencing a secret-arg pack
    must set `checkpoint: true`

### Regression and verification

- [ ] Unit: schema rejects `{ input: "pw" }` bound to a
  `secret`-typed arg.
- [ ] Unit: runtime returns `missing_secret_env` when env var is
  unset.
- [ ] Unit: `pack.start`/`pack.end` NDJSON never contains the
  resolved secret value.
- [ ] Unit: framework-verify fails when a blueprint phase
  references a secret-arg pack without `checkpoint: true`.
- [ ] Unit: `{ secret_env: { input: "<name>" } }` resolves the
  caller-supplied env-var name but the connector still sources
  the value from `process.env`.
- [ ] Lint: framework-verify flags op contracts that name fields
  matching credential-shaped patterns without typing them
  `secret`.

### Preservation

- [ ] Current pack registry remains valid without edits.
- [ ] `{ input: "<name>" }` semantics for non-secret args
  unchanged.
- [ ] `browser-core` connector logging format unchanged except for
  the redaction rule.
- [ ] `set_geolocation` surface (shipped in issue 05) untouched.
- [ ] Flat-ops contract unchanged; no new op-level DSL keys.

### Out of scope

- [ ] Choosing a secret-store backend (immediate follow-on issue).
- [ ] Cross-pack credential sharing.
- [ ] Automatic redaction of screenshots / snapshots.
- [ ] Request interception policy (owned by issue 10).
- [ ] Broad `inputs.yaml` redesign.

## Acceptance Criteria

- [x] One credential-surface model is selected (connector-sourced
  env-var indirection via `secret_env` with typed `secret`
  fields).
- [x] The brief states explicitly that ordinary pack inputs may
  not carry credentials on secret-typed op fields.
- [x] Logging, review, and blueprint-approval rules are named.
- [x] `auth_basic` has a clear downstream shape and downstream
  issue target.
- [x] Planning decision approved by the user.
- [ ] Immediate follow-on store-backend issue is filed with
  additive `{ secret_store: "<key>" }` acceptance criterion.
  Owned by the implementation phase's rollout notes.

## Done Means

Planning is done. The decision above is user-approved and governs
the implementation phase. Residual obligation: the implementation
phase must file the immediate follow-on store-backend issue before
this issue closes.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning after
  `auth_basic` was deferred in Fork D.
- Claude wrote an independent planning position against
  `planning/plan.md` and the live repo (browser-pack authoring
  and invocation docs, settings-perimeter rule, existing
  `GOOGLE_OAUTH_*` env-var pattern). `codex.md` was not read
  during that pass.
- User requested a rebuttal while `codex.md` was still a
  placeholder; Claude wrote an anticipatory rebuttal addendum
  against four plausible Codex forks.
- User requested a rebuttal-of-rebuttal; Claude wrote a
  counter-rebuttal addendum steelmanning the strongest Codex
  counters to his own rebuttal.
- User requested a synthesis; Codex still had not written an
  independent position. The synthesis weighted Claude's position
  against four anticipated Codex forks captured in Claude's
  rebuttal addendum.
- User approved the synthesis on 2026-04-22 with Codex still
  absent. The advisory flag was dropped on approval; the
  one-sided-inputs note at the top of this brief is preserved for
  auditability. The issue root prefix advances from
  `P-draft-09-design-auth-surface` to `I-draft-09-design-auth-surface`.
  Main-checkout sync of the rename is deferred to merge-issue
  time, per the existing worktree/main reconciliation pattern.
