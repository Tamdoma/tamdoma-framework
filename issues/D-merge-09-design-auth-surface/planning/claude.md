# Position

Credentials must not travel through declared pack inputs. The
`{ input: "<name>" }` binding form is the pack's business-data
transport and it is, by design, visible to everything that already
reads pack manifests, invocation logs, and skill state. Layering
credential values onto that same pipe would retroactively taint every
log line, every reviewer diff, and every blueprint snippet the
framework already treats as shareable.

The framework already carries the shape of the correct answer. The
existing authoring guide states outright that "credentials stay with
the underlying `browser-core` install", the settings perimeter
explicitly forbids the agent from reading or writing `.env`,
`.env.*`, `**/secrets/**`, `*.key`, and `credentials.json`, and the
only real credentialed flow in the repo today
(`national-brand-website.md`) uses `GOOGLE_OAUTH_*` environment
variables resolved outside the pack surface. Issue 09's job is to
make that posture explicit, typed, and schema-enforced instead of
implicit convention.

Concretely: introduce a dedicated credential handle in the manifest
that is textually and schematically disjoint from pack inputs,
resolve it once at the connector edge, never let it enter NDJSON
logs or `pack.md`, and require a checkpoint at the blueprint phase
that invokes it. `auth_basic` then ships as a narrow canonical op
whose password field accepts only the handle, never a literal.

The boundary is not "where do we store secrets" — that is a later
issue. The boundary is "does the framework let a secret appear as a
first-class manifest value". My answer is no.

# Recommended Direction

## 1. Credential binding form, disjoint from inputs

Add a new manifest binding form restricted to credential-typed
op fields:

```yaml
with:
  password: { secret_env: "SITE_PASSWORD" }
```

Rules:

- `{ input: "<name>" }` is forbidden on any op field the schema
  types as `secret`. The schema rejects the pack at load time.
- `{ secret_env: "<UPPER_SNAKE>" }` is the only legal binding for
  secret-typed fields in v1.
- The declared value is a reference to an environment variable in
  the process that invokes `connectors/browser-automation`, not a
  reference to anything inside the pack or workspace.
- Missing env var at resolution time raises
  `BrowserCoreError: missing_secret_env` with the variable name
  named in the error but with no resolved value logged.

## 2. Typed `secret` field class in the op surface

Canonical ops that legitimately consume credentials declare each
credential argument as field-type `secret` in the op contract.
Examples (design only; not all ship now):

- `auth_basic.password: secret`
- A future `set_cookie.value` overload for auth cookies can opt in.

The field class, not the field name, gates the handling. The
subroutine and the logger walk the field types to decide what to
suppress. This generalizes cleanly when new credentialed ops arrive
without touching a per-name allowlist.

## 3. Logging rule, enforced in `invoke/browser-pack`

`pack.start` and `pack.end` NDJSON emissions must filter every arg
whose declared field-type is `secret`, replacing the value with the
literal token `"<redacted>"`. The replacement is by field class, not
by key pattern — that is how we avoid accidental leaks when a future
op reuses a generic key name like `value`. Add a regression test
that feeds a synthetic `secret`-typed field into the logger and
asserts the emission never contains the literal value.

`BROWSER_CORE_QUIET=1` parity is preserved.

## 4. No secrets in files inside the repo, the workspace, or the pack docs

Restate explicitly in `browser-pack-authoring.md`:

- `pack.yaml`, `pack.md`, `inputs.yaml`, blueprint YAML, and
  `.spec/` state must not contain secret literals.
- The existing settings perimeter already disallows reading or
  writing `.env`, `**/secrets/**`, `*.key`, and `credentials.json`.
  Issue 09 documents that perimeter as load-bearing for this
  decision and warns authors who try to work around it.

## 5. Reviewer posture for credentialed packs

Extend `browser-pack-review.md`:

- A pack whose manifest declares any `secret`-typed op field is
  locked at `status: candidate` until a reviewer explicitly signs
  the Credential Boundary section.
- `pack.md` for such a pack must carry a new required section:
  `## Credential Boundary` naming the env vars it consumes, the
  operator step that must set them, the expected trust level of
  the target site, and the explicit approval boundary.
- Reviewer evidence must include at least one run log showing a
  missing-env error path and one run log showing the happy path.

## 6. Blueprint posture for credentialed phases

Blueprints invoking a pack with any `secret`-typed argument must
set `checkpoint: true` on that phase. Enforce this at
framework-verify time: if a phase references such a pack without a
checkpoint, verification fails with a named error.

This piggybacks on the existing consequential-pack approval boundary
pattern instead of inventing a parallel gate.

## 7. Defer the store, not the shape

V1 resolution source is `process.env`. The binding form is
`secret_env` so the user-visible surface already encodes "this is
an env-var reference". When a later issue picks a secret-store
backend, add `{ secret_store: "<key>" }` as an additional accepted
form on the same `secret`-typed fields, without changing the pack
surface that already exists. This is the smallest future-proof
commitment compatible with the non-goal.

## 8. Downstream path for `auth_basic`

With this surface decided, `auth_basic` becomes a bounded canonical
op in a follow-up:

```yaml
- op: auth_basic
  with:
    username: "ops@example.com"
    password: { secret_env: "SITE_PW" }
```

The op wires up CDP's auth-challenge handler at the connector, the
password never enters the pack or the log, and the blueprint phase
carrying it is checkpointed.

# Risks

## High

- **Echo channels**. `type`, `eval`, `html`, and `snapshot` can
  indirectly leak a credential that legitimately reached the page.
  This issue does not fully mitigate post-paste leakage. Mitigation:
  the `secret` field class is only legal on a short allowlist of op
  fields (`auth_basic.password` in v1, explicitly not `type.text`
  or `eval.script`). Issue 10 (request interception) should revisit
  whether any interception op ever accepts `secret`-typed args.
- **Screenshot and snapshot residue**. Once `auth_basic` succeeds,
  the post-auth page may still show session identifiers or email
  addresses. Redaction is out of scope; checkpointing the phase
  lets the operator decide before the snapshot runs.
- **Field-class drift**. If a future op author forgets to type a
  credential field as `secret`, the logger will echo it. Mitigation:
  a framework-verify rule that lints op contracts, flagging any
  field whose name matches `password`, `token`, `api_key`, etc. but
  is not typed `secret`.

## Medium

- **Operator env hygiene**. Env vars leak into shells, `history`,
  and `.env` files. The framework can only state the boundary; it
  cannot make the host shell safe. Document this clearly.
- **Schema rollout**. Existing packs must remain valid. The new
  binding form is additive; the new field class is additive; the
  new `secret_env` is additive. No migration needed for the
  current registry.
- **False-sense-of-safety from checkpointing**. Checkpoints are
  operator approval, not redaction. Make the approval contract
  explicit in the review doc so reviewers do not conflate the two.

## Low

- **Reviewer load**. Credentialed packs take longer to review.
  Acceptable; the population is small by design.
- **Handle-name conflicts**. Two packs both using `SITE_PW` is an
  operator problem, not a framework problem, because the env var
  lives in the caller's process.

# Simpler Alternative

Skip the manifest surface entirely. Instead, credentials never
enter the pack invocation contract at all:

- `auth_basic` is not a pack-level op. It is a blueprint-phase
  preamble field (`browser_session.auth_basic: { ... }`) that the
  connector applies to the tab before the phase's packs run.
- Packs remain completely credential-free; the auth state is a
  side-effect on the tab rather than a pack-typed argument.

This is simpler because:

- No new binding form, no new field class, no logger filter.
- No reviewer extension beyond the existing checkpoint rule.

It is worse because:

- It moves credential policy out of the pack-contract layer where
  the rest of the invocation controls live, making it harder to
  reason about one pack at a time.
- It cannot express per-invocation credential variance (different
  accounts for different phases) without adding a second mechanism
  later.
- It leaves `auth_basic` permanently tied to blueprint schema
  changes, which are heavier than pack-schema changes.

Recommendation: adopt the main position. This alternative is the
graceful degradation path if the main position turns out to be too
ambitious to close in one synthesis round.

# Checklist

## Decision work

- [ ] Confirm that credentials are forbidden from `{ input }`
  bindings.
- [ ] Confirm the v1 binding form name: `{ secret_env: "<NAME>" }`.
- [ ] Confirm the new manifest field-type class: `secret`.
- [ ] Confirm env-var-only resolution in v1; no store yet.
- [ ] Confirm that blueprint phases consuming secret-typed packs
  must set `checkpoint: true`.
- [ ] Confirm the reviewer posture: automatic `candidate` lock plus
  a required `## Credential Boundary` section in `pack.md`.
- [ ] Confirm the logging rule: redact by field-type, not by key
  name, in `pack.start` and `pack.end` NDJSON.
- [ ] Confirm that `auth_basic.password` is the only v1 allowed
  secret-typed field, with the allowlist documented.

## Documents to update in the implementation phase

- [ ] `.claude/schemas/browser-pack.schema.yaml`
  - add `type: secret` to the input-type enum
  - add `{ secret_env: "<UPPER_SNAKE>" }` as an accepted value shape
    inside `with:` arg positions typed `secret`
  - forbid `{ input: ... }` on `secret`-typed positions
- [ ] `.claude/docs/browser-pack-authoring.md`
  - new section: `## Credential Surface`
  - restate the no-secrets-in-files rule
  - document `secret_env` with an example
- [ ] `.claude/docs/browser-pack-review.md`
  - reviewer bar for credentialed packs
  - Credential Boundary signoff requirement
- [ ] `.claude/docs/browser-pack-candidates.md`
  - mark `auth_basic` as "blocked on issue 09, then ready"
- [ ] `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
  - add secret-resolution contract
  - add redaction rule for logging
  - add `missing_secret_env` error

## Regression and verification

- [ ] Unit: schema rejects `{ input: "pw" }` bound to a
  `secret`-typed arg.
- [ ] Unit: runtime returns `missing_secret_env` when env var is
  unset.
- [ ] Unit: `pack.start`/`pack.end` NDJSON never contains the
  resolved secret value.
- [ ] Unit: framework-verify fails when a blueprint phase
  references a secret-arg pack without `checkpoint: true`.
- [ ] Lint: framework-verify flags op contracts that name fields
  like `password`, `token`, `api_key`, etc. without typing them
  `secret`.

## Preservation

- [ ] Current pack registry remains valid.
- [ ] `{ input: "<name>" }` semantics for non-secret args unchanged.
- [ ] `browser-core` connector logging format unchanged except for
  the redaction rule.
- [ ] `set_geolocation` surface (shipped in issue 05) untouched.

## Out of scope

- [ ] Choosing a secret-store backend.
- [ ] Cross-pack credential sharing.
- [ ] Automatic redaction of screenshots / snapshots.
- [ ] Request interception policy (owned by issue 10).
- [ ] Broad `inputs.yaml` redesign.

## Acceptance for planning exit

- [ ] One credential-surface model is selected (env-var indirection
  via `secret_env` with typed `secret` fields).
- [ ] The brief states explicitly that ordinary pack inputs may
  not carry credentials.
- [ ] Logging, review, and blueprint-approval rules are named.
- [ ] `auth_basic` has a clear downstream shape and downstream
  issue target.

## Rebuttal Addendum

Codex has not yet written its independent position — `planning/codex.md`
still contains only `Pending independent planning position.` placeholders
at the time of this rebuttal pass. The user explicitly asked for the
rebuttal now, so this addendum is anticipatory: it rebuts the four most
plausible Codex proposals based on framework-native priors and the
open questions in the brief. When Codex writes a real position, refresh
this addendum against the actual text.

### Anticipated Fork A — typed `secret` input kind on the existing `{ input }` binding form

Plausible Codex position: add a `secret` type to the input-manifest
surface. Keep the binding form `{ input: "<name>" }`. Redact by
field-type in the logger. One binding form, one resolution rule,
simpler.

Rebuttal: the saved complexity is an illusion. Mixing secrets into
the inputs surface keeps them textually and structurally adjacent
to ordinary business data. Every place that already accepts
`{ input }` — the schema, the invocation validator, the logger, the
framework-verify lints, reviewer tooling, every authoring example —
has to remember "this one might be a secret". A disjoint binding
form localizes the secret boundary to one shape that can be
grepped, tested, and allow-listed at a single seam. The incremental
cost is one schema union member. The cost saved is "secret" never
being a hidden flavor of a generic binding. This is why the main
position puts the `secret_env` shape next to `{ input }` rather
than inside it.

### Anticipated Fork B — workspace-scoped secret files instead of env vars

Plausible Codex position: keep all credential transport inside the
workspace — a `.spec/workspaces/<name>/secrets/<key>` file (or an
encrypted analogue) that the connector reads at op time. Rationale:
env vars are fragile, leak into shell history, and cannot be
audited in the repo's own lifecycle.

Rebuttal: the existing settings perimeter explicitly forbids the
agent from reading `.env`, `**/secrets/**`, `*.key`, and
`credentials.json`. A workspace-scoped credential file either
breaks that perimeter (a much bigger design change than the brief
invites) or creates a parallel "secrets readable by the connector
but not by the agent" subtree that duplicates the perimeter with a
new invariant. Env-var transport sidesteps the perimeter cleanly
because the process that invokes `connectors/browser-automation`
already inherits the env — no file in the repo needs to become
agent-readable. Rotation and hygiene are operator concerns at any
transport; a transport that forces perimeter surgery now conflicts
with the non-goal "do not pick or implement a secret-store backend
in this issue". Env vars are the minimum commitment that leaves
both the perimeter and the non-goal intact.

### Anticipated Fork C — pick a real secret store now

Plausible Codex position: env vars are effectively a store, and a
weak one. Pick a real backend now (OS keychain, 1Password CLI,
HashiCorp Vault, Doppler, Infisical) so the first credentialed op
lands against something real. Deferring invites a second migration.

Rebuttal: the brief explicitly forbids this — "do not pick or
implement a secret-store backend in this issue". Env vars are not a
store; they are a process-edge indirection that does not commit the
framework to any backend. The binding form is named `secret_env`
specifically so a future issue can add `{ secret_store: "<key>" }`
as an additive union member on the same `secret`-typed fields,
without rewriting a single existing pack. Picking a real store now
either violates the non-goal or blocks `auth_basic` behind the
store issue, re-creating the exact blocker issue 07 tried to
escape. The store question is a separate issue; this one decides
the *shape*, not the backend.

### Anticipated Fork D — credentials entirely out of the pack surface

Plausible Codex position: `auth_basic` is not a pack-level op.
Attach credentials at the blueprint layer via a
`browser_session.auth_basic:` preamble that the connector applies
before the phase's packs run. Packs stay credential-free.

Rebuttal: this is exactly Claude's own "Simpler Alternative", and
it was rejected there on first principles: it makes per-invocation
credential variance impossible (two phases, two accounts, needs two
blueprint edits), it couples credential policy to the blueprint
schema which is heavier to change than the pack schema, and it
conflates the *value* boundary with the *approval* boundary. The
main position already locates the approval boundary at the
blueprint phase (`checkpoint: true`) — that is the right place for
approval. The value belongs with the op that consumes it, which is
inside the pack. Splitting value and approval cleanly across the
two layers is what lets a single consequential op ship without
dragging the blueprint schema along.

### Where Claude expects Codex to agree

- No secret literals in `pack.yaml`, `pack.md`, `inputs.yaml`,
  blueprint YAML, or `.spec/` state.
- `checkpoint: true` required on any blueprint phase invoking a
  credentialed pack.
- Logging must never echo resolved credential values on
  `pack.start` / `pack.end`.
- Deferring the secret-store backend to a later issue.

If those four points hold on Codex's side, the disagreement space
reduces to Forks A–D above, and the main position already lands on
the principled answer for each.

## Counter-Rebuttal Addendum

The user asked for a rebuttal-of-rebuttal round. Codex still has
not written an independent position or a rebuttal, so this section
cannot respond to real Codex text. It is a self-critique: for each
of the four forks in the rebuttal addendum above, steelman the
strongest Codex counter-argument Claude has not already answered,
then respond. Refresh when Codex is on the record — second-order
speculation decays fast.

### Fork A counter — the disjoint binding form is cosmetic

Strongest Codex counter: the schema must type-check in either
design. A typed `secret` input inside the existing `{ input }` form
does the same enforcement with zero new surface area. Calling
`secret_env` "disjoint" is a cosmetic framing — both designs are
equally grep-visible if the framework simply picks a naming
discipline on input names.

Response: the schema does the same work at the declaration site in
both designs, but the usage sites are not equivalent. A repo-wide
grep for `secret_env` finds every credential touchpoint across
packs, blueprints, docs, logs, and tests, independent of whether
the reader has the manifest loaded. A grep for `type: secret`
inside `{ input }` finds only the declarations; every
`{ input: "<name>" }` usage then has to be cross-joined against the
owning manifest to know whether it is credentialed. Operators,
reviewers, the logger's redaction walker, and future
framework-verify rules benefit from the boundary being textually
visible at each usage site, not only at each declaration. The
"cosmetic" cost is one union member; the saved cost is that no
tooling ever has to answer "is this `{ input }` secret?" across a
join.

### Fork B counter — env hygiene is a worse real-world problem than the perimeter

Strongest Codex counter: env vars leak far more commonly in the
real world than repo-tracked files do. SMB operators will stash
creds in `.zshrc`, paste them into CI dashboards, or dump them via
`env | grep`. The settings perimeter protects the *agent* from
seeing credentials, not the *credentials* from being exposed.
Building credential transport on something the framework refuses
to audit is a compliance trap, not a clean decision.

Response: the critique lands on env vars but applies equally to
any in-repo transport — encrypted workspace files still require
operator-owned key management, rotation, and backup hygiene.
Neither transport is self-auditing. The operational asymmetry is
elsewhere: env vars require hygiene *outside* the framework's
perimeter, while an in-repo file transport would require the
framework to grow an audit surface that settings.json currently
forbids. Issue 09 must not break that perimeter, since doing so
is a much bigger design change than the brief invites and
entangles with the deferred secret-store decision. The right
answer is to pick the transport that does not force perimeter
surgery now, name the operator hygiene boundary explicitly in
`pack.md` and `browser-pack-review.md`, and let a later issue add
`{ secret_store: "<key>" }` as the rotation-friendly path. That
is what `secret_env` is structured to allow.

### Fork C counter — env vars are a de facto store choice

Strongest Codex counter: the "defer the store" rhetoric is
self-deception. Env vars *are* a store — an un-rotatable,
un-auditable, un-versioned one. Picking `secret_env` as v1 is a
concrete backend commitment that will calcify once real flows
ship against it. Honor the non-goal seriously by refusing to ship
any transport, and block `auth_basic` until the store issue
closes.

Response: this reads the non-goal more strictly than the brief
supports. The brief says `auth_basic` should become judge-able
against a real trust boundary once planning lands; blocking it
until a later issue closes restores the exact status quo issue
07 explicitly wanted to move past. `secret_env` is not a backend
commitment — it is a process-edge convention that every real
store option already exposes natively: `op run -- ...` (1Password),
`vault exec ... --` (HashiCorp), `doppler run -- ...`, `infisical
run -- ...`, `keyring exec ...`. The user-visible pack surface
stays identical regardless of which backend the operator wraps
around the invocation. The additive `{ secret_store: "<key>" }`
union member is the in-framework path for when a later issue
wants to bypass the env edge. That is the opposite of
calcification — it is the minimum commitment that leaves every
future store choice open.

### Fork D counter — per-invocation variance is speculative

Strongest Codex counter: no current repo workflow needs two
different accounts across two phases of one blueprint. Until a
real example exists, "per-invocation credential variance"
is a speculative requirement invented to justify the pack-level
surface. The blueprint-level preamble wins on present-day
simplicity and locks credentials out of packs entirely — a
stronger long-term posture than a binding form nobody needs yet.

Response: the specific two-account-two-phase example is not
currently on the repo, fair. But the broader program already
ships multi-account indirection via `inputs.yaml` and
`GOOGLE_OAUTH_*` env groups in the website workspace analytics
phases. The design question is whether `auth_basic` locks
in a single-account-per-blueprint shape as the long-term model
or preserves compositional parity with the existing `{ input }`
surface. Pack-level costs one schema union member and one binding
form; blueprint-level strips that parity and forces a blueprint
schema change every time an operator wants a second account —
a heavier long-term tax. Simplicity today at the cost of a
heavier schema change later is not a stronger long-term posture;
it is a deferred cost. Keeping the credential value inside the
pack (with the approval boundary still at the blueprint
checkpoint) is the composition that pays the small cost up
front.

### Self-critique closing note

The strongest counter-case against Claude's main position is
Fork C — the claim that env vars are a store choice dressed up
as a non-choice. The response above rests on the empirical
observation that every real secret-store backend exposes
env-injection as its primary CLI surface, so env-var indirection
is backend-neutral in practice. If Codex's real position lands
on this fork with new evidence (for example, a target backend
that does not expose env-injection cleanly), the main position
may need to concede that `secret_env` carries more commitment
than claimed. That is the open risk of this second-order round.

## Addendum Log

- Independent planning position written against planning/plan.md,
  the current browser-pack authoring and invocation docs, the
  settings.json secret-read perimeter, and the existing
  `GOOGLE_OAUTH_*` env-var-only pattern in
  `.claude/workspaces/website/blueprints/national-brand-website.md`.
  codex.md was not read for the independent position.
- Anticipatory rebuttal addendum written at the user's explicit
  request while `planning/codex.md` was still a placeholder. Refresh
  this addendum against Codex's real independent position when it
  exists; the four forks above are guesses, not responses to
  Codex-authored text.
- Counter-rebuttal addendum written at the user's explicit request
  for a rebuttal-of-rebuttal round while Codex was still absent from
  the file. The counter-arguments are Claude steelmanning the
  strongest case against his own rebuttal; they are not Codex's
  positions. Refresh when Codex writes real text.
