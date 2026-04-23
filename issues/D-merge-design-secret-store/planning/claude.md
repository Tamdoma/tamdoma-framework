# Position

The framework should **not** own a secret-store abstraction. Issue 09
already shipped the only credential surface the framework needs: the
reserved `{ secret_env: "NAME" }` / `{ secret_env: { input: "<name>" } }`
binding shape, the `SECRET_ENV_NAME_PATTERN` validator, the empty
`SECRET_FIELD_ALLOWLIST`, and `redactSecretBindings`. The schema already
promises exactly one thing: the value is the name of an environment
variable present at invocation time. The right follow-on posture is to
keep that promise literal — resolve `{ secret_env }` with
`process.env[name]` at pack-invocation time, full stop — and explicitly
reject building a pluggable resolver, a built-in encrypted file store,
or any keychain / cloud-secret-manager integration inside the
framework.

Operator-owned secret transport (dotenv, direnv, 1Password CLI, OS
keychain wrappers, CI injected env, cloud workload identity) is already
a mature ecosystem. Framework-owned store machinery would duplicate it,
split operator trust across two stores, and couple the framework to a
decision that changes per environment. With zero live allowlist entries
and zero current credentialed ops, no piece of evidence in the repo
justifies that complexity. The first real credentialed consumer
(`auth_basic` in the canonical-op follow-on) needs exactly three lines
of resolver code in `invoke/browser-pack`, not a plugin surface.

This direction is additive-compatible with issue 09 because `{ secret_env }`
already means "env-var name" in the shipped schema, authoring docs, and
validator messages. Choosing "no framework store" does not reopen the
issue 09 contract — it ratifies it.

# Recommended Direction

**Decision:** the framework commits to a single resolution rule and
owns no secret-store backend.

**The rule (scoped to future activation, not this issue):**

When the pack-invocation subroutine eventually resolves a
`{ secret_env }` argument whose op-field is on the allowlist:

1. If the binding is `{ secret_env: "NAME" }`, resolve `process.env["NAME"]`.
2. If the binding is `{ secret_env: { input: "key_name" } }`, resolve
   the caller input `key_name` to a string `NAME`, validate it with
   `SECRET_ENV_NAME_PATTERN`, then resolve `process.env[NAME]`.
3. If resolution is missing or empty, raise
   `BrowserCoreError: missing_secret_env` with the referenced env-var
   name (never the value) and the `{ pack_id, op_index, op, field }`
   context already used elsewhere. That error code is reserved by
   issue 09's design but not shipped yet; it lands with the first live
   allowlist entry.
4. Pass the resolved string straight into the canonical op's argument
   slot. Do not cache, persist, or log it.

**Scope this planning issue actually closes:**

- Chooses "no framework-owned store" as the durable posture.
- Locks the resolver contract at "env-var lookup only" so the
  canonical-op follow-on can implement it without reopening backend
  choice.
- Adds an operator-facing setup doc describing per-platform env
  hygiene patterns (dotenv, direnv, 1Password CLI, OS keychains,
  cloud-workload identity) as *recommendations*, not framework code.
- Pins the single "resolver seam" inside `invoke/browser-pack` so that
  any future rethink is a localized edit, not a framework-wide
  refactor.

**Implementation brief skeleton to seed after approval:**

- Target file: `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
  — document the resolver rule in the `## Credential handling` section,
  replacing the current "does not resolve `{ secret_env }`" language
  with the activation path. Tie activation to the first allowlist
  entry, not to this issue.
- Target file: `.claude/hooks/infrastructure/pack-manifest-shared.ts`
  — add a pure resolver helper `resolveSecretBinding(value, envLookup,
  inputs)` with an injectable `envLookup` (`(name: string) =>
  string | undefined`) so tests do not mutate `process.env`. Leaves the
  existing validator and redactor untouched.
- New doc: `.claude/docs/secret-env-operator-setup.md` — operator
  guidance only. Lists portability patterns across local, CI, and
  hosted environments. Explicitly states the framework does not own a
  store.
- No schema change. No new binding form. No new pack input type. No
  blueprint shorthand.

# Risks

- **Operator misuse on Windows shells.** Persistent `setx` or paste-
  into-shell-history leaks are a real risk on Windows. Mitigation: the
  operator-setup doc must call out platform-specific risks and point at
  at least one safe tool per platform (direnv on WSL/macOS/Linux,
  1Password CLI on all three, GCP/AWS secret managers for CI).
- **No audit trail of which secret was used when a pack ran.**
  Mitigation: keep `redactSecretBindings` as-is, and let NDJSON
  emitters include a flat `secret_refs: ["SITE_PASSWORD"]` field (names
  only, never values) so operators can correlate which env var was
  consumed without the framework owning a store.
- **Hosted deployments that forbid process env for secrets.** Some
  hosts require cloud-native secret managers that deliver secrets via
  API, not env. Mitigation: those hosts already ship "render-into-env"
  primitives (GCP Secret Manager → env, AWS Parameter Store → env,
  Kubernetes Downward API); the operator drives that shim, not the
  framework. If a future consumer truly needs an API-delivered secret,
  that is a new issue with a concrete consumer in hand — not a
  pre-built plugin surface.
- **Future pressure to add a plugin interface.** Once a second
  credentialed op lands, someone will propose a `SecretResolver`
  interface. Mitigation: defer that until a *second* backend has an
  actual caller. One concrete backend (env) with one injectable seam
  is strictly simpler than one abstract interface with one
  implementation.
- **Implicit disagreement with issue 09 doc phrasing.** Issue 09's
  authoring doc already says "keep secrets out of framework files" but
  illustrates `auth_basic` without naming the resolver. This issue
  makes the resolver explicit. Mitigation: the authoring doc update is
  a one-line cross-reference to the new operator-setup doc; no
  contract change.

# Simpler Alternative

Even thinner: close this planning issue as **"decided: framework owns
no secret store, ever."** Skip the `resolveSecretBinding` helper
entirely and let the canonical-op follow-on write the three-line lookup
inline in `invoke/browser-pack`. Publish the operator-setup doc and
nothing else. The test injection seam can be reintroduced later if and
when activation requires it.

Trade-off: the inline version is marginally harder to test without
mutating `process.env`. The helper-plus-injectable-lookup version costs
one tiny pure function now and buys clean tests forever. I prefer the
helper version because the cost is trivial and the test-isolation
benefit is real, but the alternative is a legitimate "do less" choice.

A second, louder alternative — ship a pluggable `SecretResolver`
interface with env as the default strategy — I reject. It adds a
framework surface before a second backend consumer exists. YAGNI.

# Checklist

## Planning closure

- [ ] Ratify "no framework-owned secret store" as the durable posture
      in `planning/plan.md`.
- [ ] Record the resolver contract ("env-var lookup only at pack-
      invocation time, missing-env raises `missing_secret_env`") as the
      single normative rule this issue produces.
- [ ] Confirm additive compatibility with issue 09 by pointing at the
      existing `{ secret_env }` shape in
      `.claude/schemas/browser-pack.schema.yaml` and
      `.claude/hooks/infrastructure/pack-manifest-shared.ts` and
      showing no contract change is required.
- [ ] Update `issues/00-browser-platform-tracker.md` note on issue 09
      to reference the secret-store decision outcome once synthesis
      lands.

## Operator-facing documentation

- [ ] Draft `.claude/docs/secret-env-operator-setup.md` with sections:
      purpose, scope statement ("framework owns no store"), per-
      platform env hygiene patterns, CI patterns, hosted patterns,
      anti-patterns (shell history, committed dotenvs, framework files),
      and a pointer to `redactSecretBindings` so operators can verify
      logs stay clean.
- [ ] Cross-link the new doc from
      `.claude/docs/browser-pack-authoring.md` "Credential Surface"
      section and from
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
      "Credential handling" section.
- [ ] Cross-link the new doc from `.claude/docs/reference-index.md`.

## Implementation brief seed (for later follow-on activation)

- [ ] Specify `resolveSecretBinding(value, envLookup, declaredInputs)`
      in `pack-manifest-shared.ts` — pure, injectable env lookup,
      raises typed errors on missing env and on invalid
      `{ input: ... }` indirections.
- [ ] Specify the single call site in
      `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
      where the resolver replaces the current "does not resolve"
      language.
- [ ] Specify the reserved `missing_secret_env` error code and the
      `{ pack_id, op_index, op, field }` context fields it carries.
- [ ] Specify the `secret_refs: ["NAME", ...]` NDJSON field added to
      `pack.start` (names only, never values) so operators can audit
      without a store.
- [ ] Note explicitly: no schema change, no new binding form, no new
      pack input type, no blueprint shorthand, no pluggable resolver
      interface, no cloud-manager integration.

## Acceptance criteria mapping

- [ ] "One secret-store direction is selected" → **no framework-owned
      store**, recorded in `plan.md`.
- [ ] "Preserves additive compatibility with issue 09" → confirmed by
      reusing the existing `{ secret_env }` shape unchanged.
- [ ] "Operator setup and failure posture are explicit" → covered by
      the new operator-setup doc and the `missing_secret_env`
      specification.
- [ ] "Downstream implementation work is scoped clearly enough" →
      satisfied by the implementation brief seed above.

## Non-goals to preserve in synthesis

- [ ] Do not implement a backend in this issue.
- [ ] Do not ship `auth_basic` in this issue.
- [ ] Do not add a blueprint shorthand or a new pack input type.
- [ ] Do not introduce a `SecretResolver` interface or plugin
      registry.
- [ ] Do not ship per-workspace secret scoping, rotation primitives,
      or audit stores.

## Rebuttal Addendum

Codex and I agree on the load-bearing constraints: issue 09's
`{ secret_env }` shape stays the only repo-visible credential handle,
no pack-specific store, no blueprint shorthand, no new input type,
allowlisting stays orthogonal to storage, and resolution must happen
at execution time with typed failure context. Those are genuine
convergences and synthesis can lock them in as the shared floor.

Where I push back on Codex's independent position:

**1. The "handle, not env-var name" reframe is not additive
compatibility with issue 09.** Codex proposes that the bound string
becomes "a stable secret handle identifier" — env-var name today,
generic handle tomorrow — so that future non-env backends can resolve
the same name without changing pack syntax. Issue 09's shipped
surface does not say that. It says the opposite, explicitly:

- Schema description
  (`.claude/schemas/browser-pack.schema.yaml` lines 103-104):
  `"{ secret_env: "<UPPER_SNAKE>" } or { secret_env: { input: "<name>" } }`
  for the reserved credential-binding form."`
- Validator message
  (`pack-manifest-shared.ts` lines 284-287): `'{ secret_env } binding
  must be { secret_env: "<UPPER_SNAKE>" } or { secret_env: { input:
  "<name>" } }'`.
- Authoring doc
  (`.claude/docs/browser-pack-authoring.md` line 152): "The reserved
  binding form carries only an env-var name or an input that resolves
  to an env-var name later."

The field is literally named `secret_env`. The UPPER_SNAKE pattern
matches POSIX env-var convention. The authoring doc promises "env-var
name," not "handle." Codex's own risk list acknowledges that the name
becomes "slightly misleading once a non-env backend is supported" —
that mismatch is not a footnote, it is the semantic drift we committed
to avoid. Silently mutating the meaning of a shipped contract from
"env-var name" to "opaque handle in the framework's resolver namespace"
is a breaking reinterpretation, not an additive layer.

**2. Codex's "one runtime resolver boundary with provider choice"
introduces a framework surface before any consumer exists.** The first
live allowlisted field (presumably `auth_basic.password`, per
`.claude/docs/browser-pack-candidates.md` lines 47-58) needs exactly
one thing at execution time: a string. With env-only semantics that is
`process.env[name]`, three lines. With a provider boundary, the
framework must additionally answer: where does provider configuration
live? How is the active provider selected per run? How do tests
isolate provider state? How does the provider surface roundtrip
through CI, workstation, and hosted environments without leaking? Each
of those questions is a new framework concern solving a problem that
no current consumer reports having. The complexity posture in
`plan.md` says: "Prefer the lowest net complexity change that
satisfies the issue. Reuse or reshape the issue 09 contract instead of
creating competing credential lanes." A provider boundary is a
competing credential lane — it adds a framework-owned configuration
surface parallel to the operator's existing secret-transport tooling.

**3. Codex's own Simpler Alternative is the correct answer.** Codex
writes: "Keep the framework env-only and require any external secret
manager to sync values into environment variables before execution.
That is the lowest-complexity path and it matches today's runtime
behavior… It should only win if we explicitly decide the framework
should not own a secret-resolution boundary at all." I explicitly
decide that. Every non-env secret manager worth naming already ships
a render-into-env primitive — `direnv`, `dotenv`, `op run`
(1Password), `gcloud secrets versions access`, `aws ssm get-parameter`,
`aws secretsmanager get-secret-value`, Kubernetes Downward API, GitHub
Actions secrets, Vault Agent's env template. The framework does not
need to own a provider boundary to be "backend-agnostic"; it is
backend-agnostic by refusing to know about backends at all and trusting
whichever tool the operator already uses to land the secret in the
process environment. Codex frames that as a tolerable fallback; it is
in fact the correct ceiling.

**4. The portability argument does not favor Codex's reframe.** The
claim is: "The repo keeps the same handle names across local, CI, and
hosted environments; only provider wiring changes per environment."
That is already true with env-var semantics. `SITE_PASSWORD` is
`SITE_PASSWORD` everywhere. What changes per environment is *how the
env-var gets populated*, and that is already solved by the tooling
listed above. Codex's version makes the framework's provider wiring
another thing the operator must set up per environment, on top of the
tool they already use. That is worse portability, not better.

**5. The places Codex is right strengthen my position, not theirs.**
Resolution must happen at execution time (I agree — the resolver runs
inside `invoke/browser-pack` immediately before the canonical op
dispatch, not at authoring, parsing, registry load, or logging). The
resolved value must live only in memory during the op call (I agree —
no caching, no pre-resolution, no resolved values in NDJSON). Typed
failure surfaces with `{ pack_id, op_index, op, field }` context (I
agree — this is the `missing_secret_env` code I specified). Those are
already in my Recommended Direction, and synthesis should preserve
them.

**Where I would concede to sharpen the merged plan:**

- Tighten my Recommended Direction to say *explicitly* that the
  resolver runs at op-dispatch time only, and that the operator-setup
  doc enumerates at least one safe rendering tool per platform and per
  hosted backend (covering Codex's legitimate leak-surface concern).
- Adopt Codex's "never cache, never persist, never log resolved
  values" language as a first-class invariant in
  `planning/plan.md` rather than leaving it implicit in the resolver
  description.
- Adopt Codex's "first implementation slice is intentionally narrow"
  framing for the seed brief, restricted to: resolver helper, call
  site edit, `missing_secret_env` error, tests, and the first
  allowlist entry (which the canonical-op follow-on activates, not
  this issue).

**Net:** keep issue 09's shipped semantics literal (`secret_env` is an
env-var name), reject the provider boundary, accept the execution-time
and leak-surface invariants Codex correctly flagged, and ratify "no
framework-owned secret store, ever" as the durable posture.

## Counter-Rebuttal Addendum

The user explicitly requested a second debate round, so this addendum
answers Codex's rebuttal addendum directly. Codex's counter pushes on
three points: (1) env-only "does not fully satisfy the planning
brief's stated outcome" of a backend-agnostic credential-handle model
that can supersede raw env-var binding, (2) env-only leaves the
framework "blind to the actual resolution boundary it is asking
operators to depend on," and (3) one runtime seam is the minimum safe
abstraction to avoid "painting us into an env-only corner" while still
rejecting the store machinery we both oppose. Taking each in turn.

**1. "Env-only rejects the brief's outcome" reads one sentence of the
brief without the paragraph around it.** The brief's Decision Outcome
Sought (`planning/plan.md` lines 8-10) says: "a backend-agnostic
credential-handle model that preserves issue 09 compatibility while
allowing future ops to resolve secrets without embedding credentials
in framework files." The operative phrase is "without embedding
credentials in framework files." `{ secret_env: "SITE_PASSWORD" }`
already satisfies that: the framework file contains a name, never a
value. "Backend-agnostic" in that sentence modifies the *handle*, not
the *resolver* — and the handle is backend-agnostic today because
`SITE_PASSWORD` is a name that works regardless of which backend
materialized the value. An operator using GCP Secret Manager, Vault,
1Password, AWS SM, or a plain shell `export` all end up with the same
`SITE_PASSWORD` env var; the framework reads it the same way in every
case. The brief's constraint section (`planning/plan.md` lines 13-19)
reinforces this: "do not reopen the issue 09 validator contract
unless additive compatibility truly fails" and "prefer the lowest net
complexity change … Reuse or reshape the issue 09 contract instead of
creating competing credential lanes." Env-only honors both. Codex's
reframe quietly reopens the issue 09 contract by redefining what the
bound string means.

**2. "Framework blind to the resolution boundary" is the correct
design, not a defect.** The Unix process environment *is* the
resolution boundary. Every professional secret tool already treats it
that way: `op run --env-file=.env`, `direnv`, `gcloud secrets versions
access`, `aws secretsmanager get-secret-value`, `vault agent`
templates, Kubernetes env blocks, GitHub Actions `secrets:`, systemd
`EnvironmentFile=`, and dotenv loaders all converge on "put the value
in `process.env`, then invoke the process." Codex frames operator
reliance on those flows as leaving the framework blind to a boundary
it secretly owns. It isn't — it's leaving the framework correctly
scoped to "read the name out of the place the OS already provides for
this." Owning a "resolution boundary" inside the framework adds a
*second* boundary parallel to the one that already exists universally,
which is precisely the "competing credential lane" the brief warns
against.

**3. "One runtime seam" is the same phrase I use, but the two seams
are different objects.** My position already has a seam:
`resolveSecretBinding(value, envLookup, declaredInputs)` — one pure
function in `pack-manifest-shared.ts` with an injectable env lookup
for test isolation. Codex's seam is *provider-selected*, which
requires at minimum: (a) provider-selection configuration located
somewhere in the run environment, (b) a provider abstraction even if
only one implementation exists, (c) a distinct "provider not
configured" failure mode separate from "handle missing," (d)
documented provider-activation semantics per run. My seam is a
function body. Codex's seam is a configuration surface. When a second
backend ever has a real caller (not "might someday"), my seam's edit
is: change the function body. One file. Localized. Codex's framing
implies we need the provider boundary *now* to avoid painting into a
corner *later* — but a single-function seam cannot paint anything into
a corner, because it can be replaced by a multi-provider body without
touching any other file. "Painting into a corner" applies to schema
and manifest surfaces, which neither of us is proposing to change.

**4. On "additive vs. contract rewrite or permanent external shims."**
Codex claims env-only forces "a contract rewrite or permanent external
shims" when a non-env backend arrives. It forces neither. Three
additive paths exist if that future ever materializes:

- (a) Keep env-only and let operators render-into-env. Always
  available because every hosted manager ships the primitive. Zero
  framework change.
- (b) Add a new binding form like `{ secret_ref: "NAME" }` *additively*
  beside `{ secret_env }`. The old shape keeps its env-var meaning;
  the new shape carries explicit non-env semantics. Honest naming on
  both sides.
- (c) Replace the body of `resolveSecretBinding` with a dispatcher.
  Still one schema, still `{ secret_env }` meaning env-var name,
  dispatcher chooses non-env only for backends that prove a real
  caller.

Codex's preferred path — redefining `{ secret_env }` from "env-var
name" to "opaque handle for the configured provider" — is itself the
contract rewrite Codex claims to avoid. It just happens now, quietly,
instead of later, explicitly. And calling the render-into-env flows
"permanent external shims" is a loaded reframing of "the universal
secret-transport mechanism every professional tool already ships."

**5. The honest scope call.** The brief's Decision Framing and
non-goals put "prefer lowest net complexity" above "design for
hypothetical future backends." There is no credentialed op live
today. The first one (`auth_basic`) is still in
`.claude/docs/browser-pack-candidates.md` lines 47-58 as "design
unblocked," not "authored." The realistic universe of second backends
we can name — GCP SM, AWS SM, Vault, 1Password — all already render
into env with one command each. A framework-owned provider boundary
exists to solve a problem none of those backends actually present.
YAGNI applies, and the brief says so in plain language.

**What I still concede:** every invariant Codex raised about
execution-time-only resolution, no caching, no persisted resolved
values, and typed failure surfaces should be carried into synthesis
verbatim. Those are real hardening wins regardless of which side's
resolver shape is chosen. If synthesis chooses my side, it should
still adopt those invariants word-for-word.

**Bottom line after two rounds:** the remaining fork is narrow. Both
sides agree on the handle shape, the execution-time invariants, the
rejection of plugin registries and pack-level stores, and the narrow
first implementation slice. The fork is: does `{ secret_env }` mean
"env-var name, literally" (my position, aligned with issue 09's
shipped language) or "handle for the currently configured provider,
of which env is the first" (Codex's position)? That is a judge-able
question, not a user-choice fork — synthesis can resolve it against
the shipped issue 09 surface, the complexity posture, and the absence
of any second-backend consumer.

## Addendum Log

- Placeholder file created for Claude's planning position.
- Substantive independent planning position written against
  `planning/plan.md` and the issue 09 surface shipped in
  `.claude/schemas/browser-pack.schema.yaml`,
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`,
  `.claude/hooks/infrastructure/secret-field-registry.ts`,
  `.claude/skills/_shared/subroutines/invoke/browser-pack.md`, and
  `.claude/docs/browser-pack-authoring.md`. Did not read
  `planning/codex.md`.
- 2026-04-23: Rebuttal addendum written against Codex's independent
  position only. Targets Codex's "handle, not env-var name" reframe and
  the provider-boundary proposal; accepts the execution-time-only and
  no-leak-into-artifacts invariants. Did not read Codex's rebuttal
  addendum.
- 2026-04-23: Counter-rebuttal addendum written in response to
  explicit user request for a second debate round. Targets Codex's
  rebuttal addendum directly — its "brief-outcome," "framework blind
  to resolution boundary," and "painting into an env-only corner"
  claims. Concedes the execution-time and no-leak invariants
  unchanged.
