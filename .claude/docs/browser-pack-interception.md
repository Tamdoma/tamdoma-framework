# Browser Pack Interception

Issue 10 ships the trust contract for future request interception. It
does not ship a live interception runtime.

## What Ships Now

- Manifest declaration:
  - `network_mutation: true`
  - `mutation_modes: [block|intercept]`
  - `scope:` list of `{ scheme, host, path_prefix }`
- Reserved manifest op names:
  - `block_request`
  - `intercept_request`
- Empty interception allowlist:
  any manifest that actually declares one of the reserved ops still
  fails validation until the follow-on activation issue expands the
  allowlist.
- Redaction support:
  framework-visible intercepted-request data must flow through the
  sibling intercepted-request redactor, which also delegates
  `{ secret_env }`-shaped fields to the existing secret-binding redactor.
- Promotion guard:
  interception-capable manifests stay at `status: candidate` in this
  contract-only phase.

## Bounded Scope Rules

`scope:` is required whenever interception intent is declared. Each
entry must provide:

- `scheme`: `http` or `https`
- `host`: concrete host, no wildcards
- `path_prefix`: concrete leading path beginning with `/`, no wildcards

This keeps the contract compatible with a later runtime while rejecting
"match everything" declarations now.

## What Does Not Ship

- No `Fetch.enable`
- No `Fetch.requestPaused`
- No live `block_request` handler
- No live `intercept_request` handler
- No audit-event schema
- No checkpoint registration

That work belongs to the follow-on activation issue.

## Residual Eval Gap

This issue does not close the broader `eval` ability to influence page
behavior. The new contract defines the explicit request-mutation path,
but `eval` still needs its own follow-on review for any remaining
request-affecting gap.

## Where To Look

- Authoring: [Browser Pack Authoring](browser-pack-authoring.md)
- Review: [Browser Pack Review](browser-pack-review.md)
- Contract schema: [browser-pack.schema.yaml](../schemas/browser-pack.schema.yaml)
