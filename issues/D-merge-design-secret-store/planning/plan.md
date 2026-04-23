# Design Secret Store Planning Brief

## User Intent Snapshot

- Requested change: decide the follow-on secret-store posture for the
  framework now that issue 09 has shipped the reserved
  `{ secret_env }` binding surface.
- Decision outcome sought: a backend-agnostic credential-handle model
  that preserves issue 09 compatibility while allowing future ops to
  resolve secrets without embedding credentials in framework files.
- Why this matters now: issue 09 deliberately stopped at the reserved
  contract and left resolution unimplemented; the canonical-op
  follow-on will activate the first live allowlist entry and needs a
  settled resolution story to land against.
- Constraints and exclusions: do not implement a backend in this
  issue; do not reopen the issue 09 validator contract unless additive
  compatibility truly fails; do not bundle the first credentialed op
  into this design issue.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse or reshape the issue 09 contract instead
  of creating competing credential lanes.

## Scope

- Decide what secret-store abstraction, if any, the framework should
  own.
- Define how a future store coexists with or migrates from
  `{ secret_env }`.
- Clarify operator setup, failure surfaces, and portability
  expectations.
- Record downstream implementation criteria without selecting a
  concrete non-env backend prematurely.

## Non-Goals

- Do not implement a secret-store backend.
- Do not implement `auth_basic` or any other credentialed op.
- Do not add a blueprint shorthand or a new pack input type.
- Do not introduce a `SecretResolver` plugin interface or provider
  registry.
- Do not ship per-workspace secret scoping, rotation primitives, or
  audit stores.
- Do not broaden into screenshot redaction or request interception.
- Do not redesign ordinary pack inputs.

## Deliverables

- The durable planning decision on framework-owned secret-store
  posture (this brief).
- A migration story that is strictly additive-compatible with issue
  09's shipped `{ secret_env }` surface.
- An operator-facing setup doc specifying env-transport patterns
  across local, CI, and hosted environments.
- Acceptance criteria the later canonical-op implementation issue can
  build against.
- An implementation brief skeleton (seeded after planning approval)
  that the canonical-op follow-on consumes when it activates the
  first allowlist entry.

## Inputs Reviewed

- `.claude/schemas/browser-pack.schema.yaml` — reserved
  `{ secret_env }` binding shape in the pack-ops contract.
- `.claude/hooks/infrastructure/pack-manifest-shared.ts` — shipped
  validator, `SECRET_ENV_NAME_PATTERN`, `isPackSecretEnvReference`,
  `redactSecretBindings`.
- `.claude/hooks/infrastructure/secret-field-registry.ts` — the empty
  `SECRET_FIELD_ALLOWLIST` and `isSecretFieldAllowed` guard.
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md` — the
  pack-invocation contract, today's explicit "does not resolve
  `{ secret_env }`" language, and the redaction-before-logging rule.
- `.claude/docs/browser-pack-authoring.md` — credential-surface
  authoring prose, including the "env-var name" semantics carried
  forward by issue 09.
- `.claude/docs/browser-pack-candidates.md` — the "design unblocked"
  entry for `auth_basic` naming it as the prospective first
  consumer.
- `issues/00-browser-platform-tracker.md` — issue 09 `C-ready` state
  and the stated split between contract, canonical-op activation, and
  secret-store follow-on.
- Planning consultants' independent positions, rebuttal addendums,
  and the one user-requested deep-debate round.

## Findings

- Issue 09 shipped the binding shape, the UPPER_SNAKE name pattern,
  the allowlist machinery (empty in v1), and the log-time redactor —
  but did **not** ship any runtime resolution or any activation of
  the allowlist.
- The shipped authoring doc, schema description, and validator
  message all carry one consistent meaning for the bound string:
  "env-var name." Silently redefining that string as an opaque
  handle in a new framework-owned provider namespace would mutate
  the shipped semantics rather than preserve them.
- The pack-invocation subroutine is the single site where resolution
  must happen: immediately before the canonical op receives its
  `with` argument. Resolution outside that site risks leaking
  secrets into logs, NDJSON, snapshots, or pack caches.
- No live credentialed op exists in the repo today. The first one
  (`auth_basic`) is "design unblocked" in the candidates doc, not
  authored. No second-backend consumer has been named.
- Every realistic secondary-backend candidate we can name — GCP
  Secret Manager, AWS Secrets Manager, AWS Parameter Store, Vault,
  1Password, Kubernetes Downward API, GitHub Actions `secrets:`,
  systemd `EnvironmentFile=` — ships a render-into-env primitive as
  its standard integration path. Those are not framework-patching
  shims; they are the OS-level composable primitives every tool in
  this space is designed to plug into.
- Consultant agreement is wide: both sides reject a pack-level
  secret store, a plugin registry, a `SecretResolver` marketplace, a
  blueprint shorthand, a new input type, hidden provider fallback,
  and resolution outside op-dispatch time. Both sides require
  typed failure context (`{ pack_id, op_index, op, field }`), no
  caching, no persisted resolved values, and allowlist-orthogonal-
  to-storage semantics.

## Judge Synthesis

Three related forks survived two debate rounds.

**Fork A — does the framework own a runtime resolver abstraction
now?** Claude argued for a single pure function
(`resolveSecretBinding(value, envLookup, inputs)`) with an injectable
env lookup for test isolation; Codex argued for one framework-owned
"runtime resolution boundary" selected by explicit per-run provider
configuration, with env as the first provider. Judged against the
complexity posture ("Prefer the lowest net complexity change …
instead of creating competing credential lanes") and against the
absence of any second-backend consumer, the pure-function seam wins.
A provider boundary — even scoped to one provider in v1 — imports a
configuration surface (selection, activation semantics, "provider
not configured" vs "handle missing" distinction, per-environment
wiring) that solves a problem no current consumer has. A function
body can be replaced by a dispatcher body later without touching
schemas or manifests; that replacement is localized and additive.

**Fork B — does `{ secret_env }` mean "env-var name" or "opaque
handle for the configured provider"?** Claude read the shipped issue
09 surface literally: schema description, validator message, and
authoring doc all name env vars. Codex proposed a softer reading
where the bound string is a "stable handle identifier" that happens
to map to env today. The shipped language wins. Redefining
`{ secret_env }` from "env-var name" to "opaque handle" now, without
shipping a non-env backend, is a silent semantic shift — it is
precisely the "reopen the issue 09 validator contract" move the
planning constraints forbid. Codex's own second-round addendum
conceded this: "silently changing semantics would be wrong" and
"author-facing files still carry env-shaped names like
`SITE_PASSWORD`." The synthesized plan keeps env-var semantics
literal and crisp.

**Fork C — should the plan declare this posture durable, or leave a
reserved expansion slot?** Claude's initial framing was "no
framework-owned store, ever." Codex's second-round framing softened
to "don't collapse the planning answer into 'env vars are the only
legitimate backend forever.'" Both positions have merit. The merge
is: this issue selects env-var lookup as the durable chosen
direction for the foreseeable future, and the plan names three
additive paths that remain available if a real non-env consumer
ever emerges. The plan does not lock future issues out of
revisiting, but it does refuse to build infrastructure for a future
that has no consumer today.

Where both sides fully converge — execution-time-only resolution,
typed `missing_secret_env` failures, redaction of bindings in NDJSON,
no caching or persistence of resolved values, allowlist independence
from storage, narrow first implementation slice — the synthesis
preserves the consultant language verbatim because those invariants
are load-bearing for security and QA regardless of which fork
resolved which way.

## Decision

**The framework does not own a secret-store backend.** The reserved
`{ secret_env }` binding shape from issue 09 stays exactly as
shipped: the bound string is the name of an environment variable
present at op-dispatch time. The framework's contribution to secret
transport is the already-shipped validator, allowlist, and redactor,
plus — when the canonical-op follow-on activates the first
allowlist entry — a single pure-function resolver
(`resolveSecretBinding`) that looks up the referenced env var and
hands the string to the canonical op.

Normative rule (for the later canonical-op follow-on to implement;
not shipped by this planning issue):

1. `{ secret_env: "NAME" }` resolves `envLookup("NAME")`.
2. `{ secret_env: { input: "key_name" } }` resolves the declared
   caller input `key_name` to a string `NAME`, validates `NAME`
   against `SECRET_ENV_NAME_PATTERN`, then resolves
   `envLookup(NAME)`.
3. Missing or empty resolution raises
   `BrowserCoreError: missing_secret_env` with
   `{ pack_id, op_index, op, field }` context and the referenced
   env-var name (never the value).
4. Resolved values live in memory for the one op dispatch only —
   no caching, no persistence, no inclusion in NDJSON, snapshots,
   screenshots, or any other artifact. Logs continue to emit the
   redacted binding shape (`{ secret_env: "<redacted>" }`) via
   `redactSecretBindings`, plus a flat `secret_refs: ["NAME", ...]`
   field (names only) for operator-side audit.
5. Resolution runs **only** at op-dispatch time inside
   `invoke/browser-pack`. Authoring, parsing, registry load, pack
   validation, and logging paths never resolve `{ secret_env }`.

Reserved additive paths (not activated by this issue — documented
so future revisits do not require reopening issue 09 under deadline
pressure):

- (a) **Operator render-into-env.** Hosted backends (GCP SM, AWS
  SM/Parameter Store, Vault, 1Password, Kubernetes Downward API,
  dotenv, direnv, GitHub Actions secrets, systemd `EnvironmentFile=`)
  all ship render-into-env primitives. Operator chooses one; the
  framework reads env. Zero framework change. This is the expected
  default path across local, CI, and hosted deployments.
- (b) **Additive new binding form.** If a real consumer ever needs
  direct API-backed resolution, add a new binding shape — for
  example `{ secret_ref: "NAME" }` — alongside the unchanged
  `{ secret_env }`. The old shape keeps its env-var meaning;
  the new shape carries explicit non-env semantics. Any such
  addition requires its own planning issue with a named consumer.
- (c) **Dispatcher-body replacement of `resolveSecretBinding`.**
  If the same handle names ever legitimately need multi-provider
  resolution (and a real caller proves it), replace the function
  body with a dispatcher that reads explicit per-run provider
  configuration. One file, one schema unchanged, still
  `{ secret_env }` meaning env-var name — but the env lookup
  becomes one branch of the dispatcher.

This issue does **not** pick among (a), (b), or (c) for any future
state. It commits only to keeping them additive-compatible with the
shipped issue 09 surface. (a) remains the default and recommended
path indefinitely.

## Dependencies

- Blocks: the canonical-op follow-on issue (first live allowlist
  entry, first real `auth_basic` activation). That issue consumes
  this brief's normative rule and adds the resolver helper plus the
  first allowlist field.
- Unblocked by: issue 09's `C-ready` state. No further issue 09
  change is required.

## Detailed Checklist

### Planning closure

- [ ] Ratify "no framework-owned secret-store backend" as the durable
      posture in this brief.
- [ ] Record the five-point normative rule under `## Decision` as the
      single resolution contract this issue produces.
- [ ] Confirm additive compatibility with issue 09 by pointing at the
      existing `{ secret_env }` shape in
      `.claude/schemas/browser-pack.schema.yaml` and
      `.claude/hooks/infrastructure/pack-manifest-shared.ts` and
      showing no contract change is required.
- [ ] Record the three reserved additive paths (render-into-env,
      new binding form, dispatcher-body replacement) without
      activating any of them.
- [ ] Update `issues/00-browser-platform-tracker.md` to cross-link
      this decision once synthesis is approved.
- [ ] Advance the issue root to `I-draft-design-secret-store` only
      after user approval of this synthesized brief.

### Operator-facing documentation

- [ ] Draft `.claude/docs/secret-env-operator-setup.md` with sections:
      purpose, scope statement ("framework owns no store"),
      per-platform env hygiene patterns (direnv, dotenv, 1Password
      CLI `op run`, OS keychains, WSL/macOS/Linux/Windows), CI
      patterns (GitHub Actions `secrets:`, env-injection discipline),
      hosted patterns (GCP SM, AWS SM/Parameter Store, Vault,
      Kubernetes Downward API — all as render-into-env recipes),
      anti-patterns (shell history, committed dotenvs, framework
      files), and a pointer to `redactSecretBindings` so operators
      can verify logs stay clean.
- [ ] Cross-link the new doc from
      `.claude/docs/browser-pack-authoring.md` "Credential Surface"
      section and from
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
      "Credential handling" section.
- [ ] Cross-link the new doc from `.claude/docs/reference-index.md`.

### Implementation brief seed (for the canonical-op follow-on to
activate)

- [ ] Specify `resolveSecretBinding(value, envLookup,
      declaredInputs)` in `pack-manifest-shared.ts`:
  - [ ] Pure function; no module-level state.
  - [ ] `envLookup: (name: string) => string | undefined` — injected
        so tests do not mutate `process.env`.
  - [ ] Returns the resolved string for a valid present env var.
  - [ ] Raises typed errors on missing env, empty env, invalid
        `{ input: ... }` indirection, and unknown declared inputs.
  - [ ] Never logs, persists, or caches the resolved value.
- [ ] Specify the single call site in
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
      where the resolver replaces the current
      "does not resolve `{ secret_env }`" language.
- [ ] Specify the reserved `missing_secret_env` error code and the
      `{ pack_id, op_index, op, field }` context fields it carries.
- [ ] Specify a `secret_refs: ["NAME", ...]` NDJSON field added to
      `pack.start` (names only, never values) so operators can audit
      which env vars a run consumed without the framework owning a
      store.
- [ ] Specify regression coverage:
  - [ ] Validator still accepts the shape and rejects live use when
        allowlist is empty (existing issue 09 behavior unchanged).
  - [ ] Resolver returns the correct string for a present env var.
  - [ ] Resolver raises `missing_secret_env` with context on
        missing/empty env.
  - [ ] Resolver raises the existing "unknown input reference" error
        for bad `{ secret_env: { input: "..." } }` indirection.
  - [ ] Redactor still emits `{ secret_env: "<redacted>" }` for both
        binding forms.
  - [ ] NDJSON emits `secret_refs` names only; no resolved values
        appear in any log stream.
- [ ] Note explicitly (in the seeded implementation brief): no
      schema change, no new binding form, no new pack input type,
      no blueprint shorthand, no pluggable resolver interface, no
      provider selection configuration, no cloud-manager integration.

### Preservation constraints

- [ ] `{ secret_env }` binding shape in
      `.claude/schemas/browser-pack.schema.yaml` stays byte-identical
      through this issue and the canonical-op follow-on.
- [ ] `SECRET_ENV_NAME_PATTERN`, `isPackSecretEnvReference`, and
      `redactSecretBindings` in `pack-manifest-shared.ts` stay
      byte-identical through this issue.
- [ ] The empty-allowlist contract in `secret-field-registry.ts`
      stays empty in this issue; the first live entry is the
      canonical-op follow-on's job, not this one's.
- [ ] Existing test coverage (`test-secret-env-redactor.ts`,
      `test-secret-field-registry.ts`, `test-browser-pack-schema.ts`)
      keeps passing unchanged.

## Acceptance Criteria

- [ ] "One secret-store direction is selected or explicitly rejected"
      → **no framework-owned secret-store backend**, recorded in this
      brief under `## Decision`.
- [ ] "The chosen direction preserves additive compatibility with
      issue 09's reserved `{ secret_env }` contract" → confirmed by
      reusing the shipped shape unchanged and by naming three
      additive expansion paths that can be chosen later with real
      consumer evidence.
- [ ] "Operator setup and failure posture are explicit" → covered by
      the new operator-setup doc and by the five-point normative
      rule under `## Decision` (including `missing_secret_env`).
- [ ] "Downstream implementation work is scoped clearly enough for
      an implementation brief" → satisfied by the implementation
      brief seed above.

## Done Means

Planning is done when the framework has an explicit, durable answer
for the secret-store question — "no framework-owned backend; env-var
lookup at op-dispatch time via a pure-function resolver; three
additive paths reserved for any real future non-env consumer" — and
the canonical-op follow-on can consume this brief to activate the
first allowlist entry without reopening issue 09.

## Addendum Log

- Seeded during issue 09 implementation as the required secret-store
  follow-on.
- 2026-04-23: Claude's independent planning position written.
- 2026-04-23: Codex's independent planning position written.
- 2026-04-23: Both owned rebuttal addendums written against the
  peer's independent position.
- 2026-04-23: User-requested deep-debate round — Claude's counter-
  rebuttal and Codex's reply written.
- 2026-04-23: Planning synthesis judged both positions plus both
  rebuttal rounds. Decision: "no framework-owned secret-store
  backend; env-var lookup via a pure-function resolver at
  op-dispatch time; three additive paths reserved for future
  non-env consumers." Carries Codex's execution-time-only,
  no-caching, no-persisted-resolved-values, and typed-failure-
  surface invariants as first-class constraints. Issue root
  advances to `P-synth-design-secret-store` pending user approval.
