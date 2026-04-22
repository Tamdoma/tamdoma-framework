# Position

The current pack contract has one caller-data lane: declared `inputs[]`
plus literal `{ input: "<name>" }` substitution inside `ops[].with`.
That lane is intentionally simple and broadly visible. It is described in
the authoring guide, surfaced in example invocations, validated by the
schema, and wrapped by invocation logging. If credentials are allowed to
travel through that same lane, the framework would implicitly expand the
secret boundary to pack manifests, blueprint examples, review docs,
workspace overrides, and log surfaces without any explicit contract that
says those places are safe for secrets.

The rest of the repo already points the other way. The integration layer
declares credential env-var names in config and resolves the real values
at runtime. Connector principles say secrets live in environment
variables only and must never be logged or stored in artifacts. The
framework's path-safety rules already treat `.env*`, `secrets/`, and
credential-shaped paths as sensitive. That is a strong signal that pack
credentials should not be modeled as ordinary inputs.

My planning position is: keep pack `inputs[]` strictly for ordinary
business data, and add a separate credential-reference surface for
credential-consuming ops. The cleanest low-complexity version is a
top-level manifest credential inventory with runtime env-var indirection
in v1. Packs would declare named credential handles once, then op fields
that are explicitly marked credential-bearing would reference those
handles. That keeps the credential boundary visible, reviewable, and
disjoint from the general-purpose caller input lane.

# Recommended Direction

Adopt this model:

1. Ordinary pack inputs may not carry credentials.
2. Add an optional top-level `credentials:` section to pack manifests.
3. Each credential entry declares a stable handle name and a v1 runtime
   source of `from_env: <ENV_VAR>`.
4. Credential-bearing op fields accept `{ credential: "<handle>" }`
   instead of `{ input: "<name>" }`.
5. Inline secret literals, workspace-file references, manifest defaults,
   and pack-doc examples containing real credential values are forbidden.

Illustrative shape:

```yaml
credentials:
  - name: site_username
    from_env: SITE_USERNAME
  - name: site_password
    from_env: SITE_PASSWORD

ops:
  - op: auth_basic
    with:
      username: { credential: "site_username" }
      password: { credential: "site_password" }
```

Why this direction fits the repo:

- It matches the existing integration pattern of env-var indirection at
  runtime instead of carrying raw secrets in committed config.
- It keeps the current `{ input: ... }` lane unchanged for non-secret
  business data.
- It gives reviewers one manifest surface to inspect for every
  credential-bearing dependency a pack has.
- It leaves future secret-store work open without forcing this issue to
  pick a backend now; a later issue can add another credential source
  shape without redefining pack inputs.

Approval and review posture should be strengthened, but not by treating
all authenticated automation as automatically consequential. This issue
should require credentialed packs to document a dedicated credential
boundary and pass extra review for source names, redaction behavior, and
operator expectations. The existing `checkpoint: true` approval model
should stay tied to consequential action unless a later issue decides to
broaden it on purpose.

# Risks

- The top-level `credentials:` inventory is a new manifest surface, so
  schema and validation code must learn one more concept instead of
  staying purely inputs-plus-ops.
- Env-var-only v1 is intentionally narrow. That is good for safety, but
  it means teams wanting a vault or OS keychain still need a later issue.
- Treating usernames and passwords as the same credential-handle class is
  conservative. It may feel slightly heavier for non-secret identifiers,
  but it avoids a leaky half-secret model in v1.
- Reviewers can still miss secondary leakage after auth succeeds
  (`snapshot`, `html`, `screenshot` of protected pages). This issue can
  document the boundary, but it does not eliminate all authenticated-data
  risk by itself.
- If a future canonical op forgets to mark one of its auth fields as
  credential-bearing, the framework could accidentally re-open the
  ordinary input lane. Verification must lock that down.

# Simpler Alternative

Use no top-level inventory at all and allow direct env-var references in
credential-bearing op args:

```yaml
with:
  username: { credential_env: "SITE_USERNAME" }
  password: { credential_env: "SITE_PASSWORD" }
```

This is simpler to implement, and I would still prefer it over allowing
credentials through ordinary pack inputs. I do not recommend it as the
main path because it spreads credential-source declarations across every
op callsite, makes reviewer audit harder, duplicates env-var names, and
gives the pack doc no single canonical inventory to describe.

# Checklist

- [ ] Lock the core boundary:
  ordinary `inputs[]` are for non-credential caller data only, and
  credential-bearing values are forbidden from the `{ input: "<name>" }`
  binding lane.
- [ ] Define the allowed credential source for v1:
  env-var indirection only (`from_env`) with no secret-store selection in
  this issue.
- [ ] Define the manifest shape:
  optional top-level `credentials:` inventory with stable handle names
  that credential-bearing ops can reference.
- [ ] Define the op binding shape:
  `{ credential: "<handle>" }` is legal only on fields that the op
  contract explicitly marks as credential-bearing.
- [ ] Define disallowed sources explicitly:
  manifest literals, `default:` values, workspace files, project overlay
  docs, and pack docs must not contain real credential values.
- [ ] Define resolution timing:
  credential handles resolve at invocation/runtime, not at manifest parse
  time, and missing env vars fail with typed context naming the handle and
  env var, never the secret value.
- [ ] Define logging and error posture:
  invocation logs, typed errors, and verification output must never echo
  resolved credential values.
- [ ] Define documentation requirements:
  credentialed packs add a dedicated credential-boundary section in
  `pack.md` naming handle purpose and source names without exposing
  values.
- [ ] Define reviewer expectations:
  verified credentialed packs require non-author review of the credential
  inventory, redaction behavior, and documented approval boundary.
- [ ] Define what does not change:
  non-credential inputs keep the current schema and `{ input: ... }`
  semantics; request interception, secret-store backends, and general
  browser override policy stay out of scope.
- [ ] Define the downstream gate for `auth_basic`:
  issue 09 must approve the credential surface before any
  credential-consuming op lands, and `auth_basic` should consume
  credential handles rather than ordinary pack inputs.

## Rebuttal Addendum

Claude's position is strongest on the main policy question, and I agree
with the core judgment: credentials must not travel through ordinary
pack inputs, env-var indirection is the right v1 source, and redaction
plus explicit reviewer posture need to be part of the contract instead
of hand-wavy convention.

The first place I disagree is the binding shape. Claude's
`{ secret_env: "<NAME>" }` form is workable, but I still think it puts
the source declaration too close to each op callsite. That creates three
practical problems:

1. It duplicates env-var names across ops instead of giving the pack one
   canonical inventory to review.
2. It makes `pack.md` documentation more scattered because the reviewer
   has to reconstruct the full credential footprint from every op usage.
3. It couples the user-facing manifest directly to one backend shape
   (`env`) instead of separating "this pack needs a credential handle"
   from "today that handle resolves from env".

That is why I still prefer a top-level `credentials:` inventory plus
`{ credential: "<handle>" }` references on credential-bearing fields.
Claude is right that the boundary should be typed and schema-enforced;
the mergeable version is to keep Claude's typed/redacted handling ideas
but hang them off named handles instead of inline env-var references.

The second place I disagree is the proposal to add `secret` to the pack
`inputs[]` type enum. If the planning decision is that ordinary pack
inputs must not carry credentials, then teaching `inputs[]` about a
`secret` type pulls the contract in the opposite direction. The safer
design is:

- keep `inputs[]` limited to business-data types
- add credential typing only to the credential surface and/or op-arg
  contract
- explicitly forbid `{ input: ... }` on credential-bearing op fields

The third disagreement is approval posture. Requiring `checkpoint: true`
for every phase that consumes any credential is broader than the current
issue needs and broadens the existing meaning of checkpoints from
"operator approval before consequential action" to "operator approval
before any authenticated automation". Those are not the same thing.
Authentication raises trust requirements, but many authenticated flows
are still observational. I think the better rule is:

- credentialed packs require stronger review and a required credential
  boundary section in `pack.md`
- consequential packs still require `checkpoint: true`
- if the team later decides authentication itself should always imply a
  checkpoint, that should be a deliberate follow-on policy choice rather
  than a hidden expansion inside issue 09

Where Claude's position materially improves mine is the logging and
verification framing. The final plan should keep these ideas:

- redaction should be driven by declared credential-bearing field class,
  not by string-matching field names at log time
- missing-credential failures should name the handle/source name but
  never the resolved value
- reviewer evidence should explicitly cover both missing-source and
  happy-path runs

So my rebuttal is not against the boundary itself. It is narrower:
choose a handle inventory rather than inline `secret_env`, do not
re-legitimize secret-bearing pack inputs by adding `secret` to
`inputs[]`, and do not automatically equate authenticated phases with
checkpointed consequential phases.

Claude's rebuttal addendum changes the shape of the disagreement in one
important way: it is explicitly anticipatory and says it was written
while `planning/codex.md` was still only placeholders. That means most
of its named forks are not actually rebuttals to my position. On the
substance:

1. I do not propose a `secret` kind on ordinary pack `inputs[]`. Claude
   anticipates that proposal and argues against it, but my actual
   position agrees with Claude that ordinary `inputs[]` must stay
   credential-free. So Anticipated Fork A is no longer a real fork.
2. I do not propose workspace secret files. I agree that changing the
   repo's file-perimeter or inventing a connector-readable secret tree is
   out of scope here. So Anticipated Fork B is not a live disagreement.
3. I do not propose picking a real secret-store backend now. I agree the
   issue should decide transport shape, not backend selection. So
   Anticipated Fork C is also not a live disagreement.
4. I explicitly rejected moving credentials entirely out of the pack
   surface into blueprint preamble state except as a simpler fallback I
   do not recommend. So Anticipated Fork D is not the main disagreement
   either.

That leaves two real live forks, plus one contract-cleanup point.

First live fork: inline env-var binding versus top-level credential
inventory. Claude calls the extra manifest layer unnecessary complexity.
I still think the inventory earns its keep because it separates three
concerns that Claude's inline `secret_env` form collapses together:

- credential identity: what credential this pack conceptually needs
- current resolution source: where v1 gets it from
- per-op consumption: which op field uses it

Those are not the same thing. Putting them all inline at the op site is
shorter, but it makes the manifest less legible as a contract. A reviewer
should be able to answer "what secrets does this pack depend on?" without
walking every op body. A `credentials:` inventory gives one canonical
answer, while still allowing op-local usage to stay typed and explicit.
That is not speculative architecture; it is the minimum structure needed
to keep pack review centered on the contract instead of on grep results.

Second live fork: whether every credentialed phase must force
`checkpoint: true`. Claude treats this as piggybacking on the existing
approval-boundary pattern. I think that over-extends the pattern. The
current docs describe checkpoints as explicit user approval boundaries,
not as a generic marker for any elevated trust requirement. Credential
handling absolutely needs stronger review, documentation, and logging
constraints, but not every authenticated action is consequential in the
same sense as "buy", "submit", or "mutate account state". If the plan
equates those two ideas now, it changes framework semantics under the
cover of an auth-surface issue. The safer planning choice is to keep
credential review and consequential-action approval as separate levers
unless the team explicitly decides to merge them in a later issue.

Contract-cleanup point: Claude's planning text is internally inconsistent
about where `secret` lives. The prose argues that ordinary inputs must
not become the secret lane, but the implementation checklist then says
`.claude/schemas/browser-pack.schema.yaml` should "add `type: secret` to
the input-type enum". That is exactly the category leak I am arguing
against. If the synthesis keeps Claude's field-class idea, it should
attach that class to credential-bearing op arguments or to a dedicated
credential inventory schema, not to ordinary pack `inputs[]`.

Where I think Claude's rebuttal genuinely strengthens the merged plan is
in clarifying what should now be treated as settled:

- env-var indirection is the right v1 source
- redaction must be driven by declared credential-bearing field typing,
  not key-name heuristics
- missing-credential paths need explicit verification evidence
- no secret literals belong in manifests, docs, blueprint YAML, or
  workspace state

So after the rebuttal-of-the-rebuttal, I think the merged planning space
is narrower than before. The real decision is not "should secrets travel
through ordinary inputs" anymore; both sides say no. The real decision is
whether v1 uses an inline `secret_env` binding or a top-level credential
inventory with env-backed handles, and whether credential use itself
forces `checkpoint: true` or only tighter review.

## Addendum Log

- 2026-04-22 - Replaced placeholder with Codex's independent planning
  position after reviewing the planning brief, pack authoring/invocation
  docs, pack schema, pack registry, connector credential principles, and
  the existing integration env-var credential pattern.
- 2026-04-22 - Added Codex's planning rebuttal addendum after reviewing
  Claude's independent planning position.
- 2026-04-22 - Added a deeper rebuttal-of-the-rebuttal pass after
  reviewing Claude's anticipatory rebuttal addendum.
