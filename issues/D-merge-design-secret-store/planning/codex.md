# Position
The framework should own one narrow runtime secret-resolution boundary,
but it should not introduce a new pack-level secret-store surface. The
existing issue 09 binding shape should remain the only author-facing
credential handle:

- `{ secret_env: "<UPPER_SNAKE>" }`
- `{ secret_env: { input: "<name>" } }`

Repo evidence points toward keeping that surface stable. The shared pack
validator already recognizes and redacts `{ secret_env }` while
rejecting all live usage until allowlisted fields exist, and the pack
invocation contract explicitly says runtime secret resolution does not
exist yet. The authoring guide also explicitly rejects a pack-specific
secret store.

Because of that, the clean follow-on design is: treat the `secret_env`
payload as a stable secret handle identifier in repo-owned files, then
resolve that handle at runtime through one explicitly configured secret
provider for the current environment. The environment-variable provider
should be the compatibility baseline because the current contract,
examples, and naming already match upper-snake env-var handles. Future
non-env backends should plug in behind the same resolver boundary
without changing pack syntax, blueprint syntax, or ordinary input
typing.

This keeps secrets out of framework files, preserves additive
compatibility with issue 09, and prevents the framework from growing
parallel credential lanes.

# Recommended Direction
Adopt a framework-owned runtime resolver contract with a single
author-facing handle shape and an explicit provider choice outside pack
files.

The design decision should be:

- Keep issue 09's `{ secret_env }` contract exactly as the repo-visible
  binding form.
- Define the bound string as a repo-safe secret handle, not as embedded
  secret material.
- Add one runtime resolver seam that takes the handle and returns the
  concrete secret value immediately before the allowlisted op field is
  executed.
- Require the run environment to select one provider configuration
  explicitly; do not design an implicit multi-provider fallback chain.
- Keep provider configuration out of `pack.yaml`, blueprints, ordinary
  pack `inputs[]`, and other committed framework artifacts.

Compatibility and portability should work like this:

- In env-backed mode, handle `SITE_PASSWORD` resolves from env var
  `SITE_PASSWORD`.
- In a later non-env backend, the same handle name resolves from the
  configured store's record for `SITE_PASSWORD`.
- The repo keeps the same handle names across local, CI, and hosted
  environments; only provider wiring changes per environment.

The first implementation issue should stay narrow. It should ship the
resolver seam, the env-backed provider, typed failure surfaces, and the
first live allowlisted credential field. It should not ship a backend
marketplace or new manifest syntax.

# Risks
- The name `secret_env` becomes slightly misleading once a non-env
  backend is supported. That naming mismatch is tolerable if we keep the
  semantics stable and avoid reopening the manifest contract.
- Explicit provider setup adds operator work. That is still preferable
  to hidden fallback behavior because it makes failures deterministic and
  portable.
- If a later backend is allowed to invent its own handle format, the
  design loses portability and pack manifests become backend-coupled.
- If resolution happens too early in authoring or logging layers instead
  of at execution time, secret material could leak into artifacts that
  should only ever contain handles or redacted placeholders.

# Simpler Alternative
Keep the framework env-only and require any external secret manager to
sync values into environment variables before execution.

That is the lowest-complexity path and it matches today's runtime
behavior, but it does not actually give the framework a backend-agnostic
secret-store model. It should only win if we explicitly decide the
framework should not own a secret-resolution boundary at all.

# Checklist
- [ ] Lock the planning decision: the framework owns one runtime secret
      resolver boundary, not a pack-level store surface.
- [ ] Preserve issue 09 additive compatibility by keeping `{ secret_env
      }` as the only repo-visible credential-handle shape.
- [ ] Define the bound value as a stable handle identifier that is safe
      to store in manifests, docs, and other framework files.
- [ ] Keep secret material out of `pack.yaml`, blueprints, ordinary pack
      `inputs[]`, and logs.
- [ ] Require one explicit provider configuration per run or environment
      instead of designing implicit provider fallback.
- [ ] Define env-backed compatibility mode: handle `FOO` resolves from
      env var `FOO`.
- [ ] Define the future backend rule: non-env stores must resolve the
      same handle names without changing pack syntax.
- [ ] Keep allowlisting independent from storage: a field must still be
      explicitly allowlisted by op and field name before live `{ secret_env
      }` usage is permitted.
- [ ] Specify the later implementation failure surface with typed
      context:
      missing provider configuration, unresolved handle, and provider
      access failure.
- [ ] Require resolved secret values to exist only in memory at
      execution time and remain redacted in any emitted op-argument or
      pack logs.
- [ ] Scope the first implementation slice narrowly:
      resolver seam, env-backed provider, first live allowlisted field,
      and regression tests around validation, resolution, and redaction.
- [ ] Reject out-of-scope expansion in this issue:
      no backend implementation marketplace, no pack-specific secret
      store, no redesign of ordinary inputs, and no bundling of an
      unrelated auth op.

## Rebuttal Addendum

Claude is right about several guardrails that should survive synthesis:
we should not add a pack-level secret-store surface, we should not add a
plugin registry or fallback chain, and the first live implementation
should stay narrow and env-compatible. Where I disagree is the proposed
finality of "env-var lookup only" as the durable framework posture.

That narrower conclusion does not fully satisfy the planning brief's
stated outcome. The brief asks for a backend-agnostic credential-handle
model that can supersede raw env-var binding while preserving issue 09
compatibility. Locking `{ secret_env }` to `process.env` forever turns
this issue into an explicit rejection of that outcome, not a design for
it. It also leaves future hosted or managed environments dependent on
out-of-framework shims that must materialize env vars anyway, which
keeps the framework blind to the actual resolution boundary it is asking
operators to depend on.

The key disagreement is about where the minimum safe abstraction lives.
Claude treats any resolver seam as premature abstraction. I think one
explicit runtime seam is the lowest-complexity way to preserve issue 09
without painting us into an env-only corner. That seam does not require
a backend marketplace, a broad `SecretResolver` plugin interface, or a
second live provider now. It can be exactly one configured provider per
run, with env lookup as the initial compatibility mode and no implicit
fallback behavior.

So the merged path I would still argue for is:

- keep `{ secret_env }` unchanged as the only repo-visible handle shape;
- keep env lookup as the first shipped provider and first implementation
  target;
- reject pack-level store syntax, plugin registries, and hidden
  multi-provider behavior;
- but preserve one framework-owned runtime resolution boundary so a
  later non-env backend can stay additive instead of forcing a contract
  rewrite or permanent external shims.

In short: Claude is right to reject store machinery in this issue, but I
do not think we should use that caution to hard-code env vars as the
only allowable long-term backend.

On Claude's rebuttal specifically: I still do not think the current
`secret_env` wording forces us to freeze the long-term meaning to
"framework can only ever resolve from `process.env`." The shipped
surface definitely names env vars today, and env lookup should remain
the first concrete implementation. But the planning brief for this
follow-on issue explicitly asks whether a future store can coexist with
or migrate from `{ secret_env }`, and it asks for a backend-agnostic
credential-handle model. That means this issue is allowed to decide that
the repo-visible syntax stays the same while the runtime resolution
contract grows one level deeper later.

I agree with Claude that silently changing semantics would be wrong. The
way to avoid that is not to forbid a runtime seam forever; it is to make
the seam explicit in the synthesized plan. In other words:

- author-facing files still carry env-shaped names like
  `SITE_PASSWORD`;
- env lookup remains the normative first provider and the only provider
  this issue expects to activate first;
- but the plan can still state that those names are the stable repo-side
  handles a future provider must also honor if the framework later makes
  that choice in a separate issue.

That is not a plugin marketplace and not a competing credential lane. It
is one reserved expansion point written down early so we do not have to
re-interpret the issue 09 shape under deadline pressure later.

Claude's portability point also cuts both ways. Yes, operators can
render many secret managers into env vars already. But if we already
expect the framework to own execution-time resolution, typed
`missing_secret_env` failures, redaction, and allowlisted secret-typed
fields, then recording a single resolution boundary inside the framework
is not gratuitous extra machinery. It is the narrowest place to contain
future change if a real non-env consumer appears.

So my rebuttal of Claude's rebuttal is: keep Claude's tight scope, keep
the env-first activation path, keep the operator-owned setup story, but
do not let those good constraints collapse the planning answer from
"backend-agnostic handle model with one narrow runtime seam" into "env
vars are the only legitimate backend forever."

## Addendum Log

- 2026-04-23: Independent planning position written from the planning
  brief, browser platform tracker, browser-pack authoring/review docs,
  the pack invocation contract, and the current `{ secret_env }`
  validator/runtime surfaces.
- 2026-04-23: Rebuttal addendum written after reviewing Claude's
  independent planning position.
- 2026-04-23: Additional deep-debate addendum written against Claude's
  rebuttal at the user's explicit request.
