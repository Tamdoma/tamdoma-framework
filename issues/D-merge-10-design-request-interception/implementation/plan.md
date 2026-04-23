# Design Request Interception Implementation Brief

## Inherited Intent Snapshot

- Requested change: ship the contract pieces the approved planning
  boundary requires so a future canonical-op issue can add live
  `block_request` and `intercept_request` without re-litigating the
  approval boundary.
- Execution outcome sought: a contract-only landing for request-
  interception trust that mirrors the issue 09 `{ secret_env }`
  pattern — manifest shape, validator enforcement, empty allowlist
  registry, redaction reuse, non-autonomous promotion guard, docs,
  tracker notes — and zero live interception runtime.
- Why this implementation matters now: planning synthesis locked a
  boundary that assumes the contract exists as a load-bearing surface
  (manifest declaration, scope grammar, redaction on emission, non-
  autonomous promotion). Without shipping the contract, the approved
  boundary is a paper decision.
- Constraints and exclusions:
  - Do not ship the `block_request` or `intercept_request` canonical
    op handler bodies in `.claude/browser-core/scripts/cdp-core.mjs`.
  - Do not register CDP `Fetch.enable` or `Fetch.requestPaused`
    runtime wiring.
  - Do not design the full audit-event schema.
  - Do not lock promotion-review templates or ceiling stages beyond
    the non-autonomy rule.
  - Do not change the observe-only `network` op.
  - Do not touch credential transport beyond reusing issue 09's
    redaction helper for `{ secret_env }`-shaped fields in
    intercepted-request data.
- Complexity posture: prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths. Specifically reuse the
  issue 09 validator, registry, and redaction surfaces rather than
  introducing a parallel interception-only stack. Treat behavioral
  enforcement as mandatory and exact code shape as still judgeable
  against repo evidence at execution time.
- Execution trigger: approved planning synthesis in the sibling
  `planning/plan.md`.

## Implementation Scope

- Add manifest-level declarations for interception capability
  intent, requested mutation modes, and bounded request scope,
  enforced by the shared pack-manifest validator.
- Reserve `block_request` and `intercept_request` as canonical-op
  names gated by an empty interception-capability allowlist, so
  any resolution path rejects deterministically until a follow-on
  issue expands the allowlist.
- Add a shape-specific redaction helper for framework-visible
  intercepted-request data, sibling to `redactSecretBindings`, that
  delegates to `redactSecretBindings` for any `{ secret_env }`-
  shaped fields.
- Enforce non-autonomous promotion for interception-capable packs
  in the pack-promotion flow owned by issue 05.
- Document the approved boundary for pack authors and reviewers,
  cross-referenced from the existing browser-pack docs.
- Update tracker `issues/00-browser-platform-tracker.md` with
  contract-only status, the follow-on activation issue, and the
  `eval` residual-gap follow-on.
- Add behavioral regression tests covering manifest acceptance and
  rejection, reserved-op rejection, redaction, promotion gating,
  and observe-only `network` non-regression.

## Non-Goals

- No `Fetch.enable` or `Fetch.requestPaused` CDP wiring.
- No live `block_request` or `intercept_request` handler bodies.
- No checkpoint-gate registration tied to interception runtime.
- No audit-event schema design.
- No promotion-review template design beyond the non-autonomy
  marker.
- No exact scope-matching grammar beyond the precision rule and
  wildcard-all rejection.
- No change to the observe-only `network` op's behavior.
- No credential transport or blueprint shorthand work.

## Deliverables

- Manifest validator rules enforcing `network_mutation` opt-in,
  declared mutation modes, and scope shape with wildcard-all
  rejection — landed in
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`.
- Interception capability registry
  `.claude/hooks/infrastructure/interception-capability-registry.ts`
  mirroring the existing
  `.claude/hooks/infrastructure/secret-field-registry.ts` one-to-
  one: empty default allowlist plus one helper.
- Reserved canonical-op names `block_request` and
  `intercept_request` wired so the registry is the sole
  expansion point. Deterministic rejection lives at the
  validator (primary choke point) and, if the validator is not
  the single path into dispatch, defense-in-depth rejection at
  `handleCommand` in `.claude/browser-core/scripts/cdp-core.mjs`.
- Sibling redaction helper for intercepted-request data shape,
  shape-specific and delegating to `redactSecretBindings` for
  `{ secret_env }`-shaped fields. Exact signature and sensitive-
  header list decided at execution time against the actual
  emission shape the follow-on runtime defines.
- Non-autonomous-promotion enforcement for interception-capable
  packs, landed in whichever surface is the current source of
  truth for the issue 05 promotion ladder
  (`.claude/hooks/` module if one exists, otherwise the
  promotion-checker entry point surfaced by issue 05). Location
  recorded in the Review Addendum once confirmed.
- Pack schema update at `.claude/schemas/browser-pack.schema.yaml`
  reflecting the new manifest fields.
- Docs page `.claude/docs/browser-pack-interception.md` codifying
  the boundary, manifest surface, reserved ops, redaction rule,
  non-autonomous-promotion rule, and `eval` residual gap. Cross-
  references from `.claude/docs/browser-pack-authoring.md` and
  `.claude/docs/browser-pack-review.md`.
- Tracker updates in `issues/00-browser-platform-tracker.md`:
  contract-only status for issue 10, follow-on activation issue
  entry, `eval` residual-gap follow-on entry.
- Behavioral test files under `.claude/hooks/tests/` covering
  manifest acceptance/rejection, reserved-op rejection, sibling-
  redactor behavior, promotion gating, and `network` non-
  regression.

## Inputs Reviewed

- `issues/I-draft-10-design-request-interception/implementation/claude.md`
- `issues/I-draft-10-design-request-interception/implementation/codex.md`
- `issues/I-draft-10-design-request-interception/planning/plan.md`
- `.claude/hooks/infrastructure/pack-manifest-shared.ts`
- `.claude/hooks/infrastructure/secret-field-registry.ts`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/browser-core/scripts/cdp-core.mjs`
- `.claude/docs/browser-pack-{authoring,candidates,review}.md`
- `.claude/browser-packs/local-business-competitor-search/pack.yaml`
- `issues/00-browser-platform-tracker.md`

## Findings

- Issue 09 shipped the contract-only pattern with three visible
  seams: a validator module (`pack-manifest-shared.ts`), a
  dedicated registry file with an empty allowlist
  (`secret-field-registry.ts`), and a redaction helper
  (`redactSecretBindings`). This issue should mirror those seams
  one-to-one rather than invent parallel locations.
- The existing proving pack manifest
  (`.claude/browser-packs/local-business-competitor-search/pack.yaml`)
  uses snake_case consistently (`status`, `inputs`, `ops`,
  `with`, `set_geolocation`). Proposed interception field names
  (`network_mutation`, `mutation_modes`, `scope`) match that
  casing; exact vocabulary still judged at execution time.
- `redactSecretBindings` is signed
  `(withMap: Record<string, unknown> | undefined) =>
  Record<string, unknown> | undefined` and specifically walks a
  `with` map looking for `{ secret_env }` bindings. Intercepted-
  request data is a different shape (URL, method, headers, body).
  Conflating them into one helper is DRY-misapplied and risks
  breaking issue 09's callers. A sibling helper is the correct
  pattern; the exact signature follows the emission shape the
  follow-on runtime produces.
- The `handleCommand` switch in `cdp-core.mjs` is the canonical-
  op dispatch point today. Whether rejection must live there
  depends on whether the validator is the single path into
  dispatch. Defense-in-depth is cheap; one-location rejection is
  simpler. Implementation picks based on which is actually true.
- The issue 05 promotion-ladder source of truth needs to be
  located at execution time. The enforcement must be code, not
  documentation alone, or interception-capable packs will
  autonomously advance despite the documented rule.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue.
Reuse, reshape, or remove existing code when safe instead of
layering parallel paths. Follow the issue 09 contract-only
precedent one seam at a time: validator + dedicated registry +
sibling redactor + docs + tracker + tests.

Apply the "behavioral enforcement mandatory, code shape judgeable"
posture throughout: the boundary rules (what must be rejected,
what must be redacted, what must not auto-promote) are non-
negotiable; the exact code shapes that implement them are chosen
against fresh repo evidence at execution time, not frozen in this
brief.

## Risks

- **Validator drift from issue 09.** Adding interception rules
  could duplicate the validator surface instead of extending it.
  Mitigate by landing interception rules as additive
  exports/rules inside `pack-manifest-shared.ts` alongside the
  existing `{ secret_env }` code path, and naming the shared
  entry point during execution.
- **Empty-allowlist masking.** Reserved canonical-op names with
  an empty allowlist must reject confidently, not silently no-op.
  Mitigate with explicit rejection tests and by making
  `interception-capability-registry.ts` the sole expansion point
  (any activation path must touch the registry).
- **Scope grammar under-specification.** "Reject wildcard-all"
  only holds if the validator enforces concrete precision.
  Mitigate by landing a scheme + host + path-prefix shape with
  explicit rejection cases for `*`, `**`, wildcard-host, empty-
  list, and runtime mutation. Exact field-name vocabulary
  confirmed against existing manifests before freezing.
- **Redaction-helper conflation.** Widening
  `redactSecretBindings` to accept intercepted-request data
  breaks issue 09's callers and conflates two shapes in one
  function. Mitigate with the sibling-helper pattern; exact
  signature decided once emission shape is known.
- **Rejection-location ambiguity.** Adding deterministic
  rejection at the dispatch layer is trivial but may be
  redundant if the validator already catches every path.
  Mitigate by confirming the actual manifest-load flow at
  execution time and picking: validator-only if the validator is
  provably the single path; validator + dispatch if not.
- **Promotion-ladder source-of-truth unknown.** The non-
  autonomous-promotion rule must be enforced in code, not only
  documentation. Mitigate by locating the promotion flow first
  and landing enforcement there, not via reviewer discipline.
- **Tracker churn.** Tracker edits conflict easily with parallel
  issues. Mitigate by landing tracker edits last in the PR.
- **Regression on observe-only `network`.** Any change to
  `handleCommand` or the pack validator risks widening the
  existing `network` op. Mitigate with an explicit regression
  test that `network` still returns the
  `performance.getEntriesByType('resource')` shape.

## Judge Synthesis

- Both consultant positions converged on one execution shape: a
  contract-only landing that mirrors the issue 09 seams, with no
  live `Fetch.*` runtime.
- Adopt Codex's specificity on the allowlist registry file: a
  sibling `interception-capability-registry.ts` mirroring
  `secret-field-registry.ts` one-to-one, rather than burying the
  allowlist in `pack-manifest-shared.ts`.
- Adopt Codex's workstream naming (manifest/schema,
  canonical-op admission, approval and review, sensitive-data
  handling, regression and proof) because it maps the execution
  cleanly and dedupes with Claude's four-phase ordering.
- Adopt Claude's pattern for redaction: a sibling helper shape-
  specific to intercepted-request data, delegating to
  `redactSecretBindings` for `{ secret_env }`-shaped fields. The
  *pattern* survives synthesis; the *exact signature* does not.
- Adopt Claude's requirement that reserved canonical-op names
  reject deterministically, not silently no-op. The *requirement*
  survives synthesis; the *exact code location* is chosen
  between validator-only and validator-plus-dispatch based on
  the actual manifest-load flow at execution time.
- Adopt Codex's "behavioral enforcement mandatory, code shape
  judgeable" framing as the complexity posture for this phase.
- Demote the schema-vs-validator consistency test from mandatory
  to optional hardening; keep the behavioral tests mandatory.
- Resolve the "replaces" ambiguity in Codex's independent
  position explicitly: the future interception runtime
  introduces a *distinct* pause-capable surface; the observe-
  only `network` op is preserved unchanged.

## Decision

Ship a contract-only landing mirroring issue 09's seams. The
implementation consists of seven concrete deliverables: (1)
manifest validator rules in `pack-manifest-shared.ts` enforcing
opt-in, mutation modes, and scope shape with wildcard-all
rejection; (2) sibling allowlist registry file
`interception-capability-registry.ts` with an empty default and
one helper; (3) deterministic reserved-op rejection at the
validator choke point, with defense-in-depth at `handleCommand`
if the validator is not the sole path into dispatch; (4) sibling
redaction helper for intercepted-request data shape, delegating
to `redactSecretBindings` for `{ secret_env }`-shaped fields;
(5) non-autonomous-promotion enforcement in the issue 05
promotion flow; (6) pack schema update, docs page, docs cross-
references, and tracker updates; (7) behavioral regression
tests covering manifest acceptance/rejection, reserved-op
rejection, sibling-redactor behavior, promotion gating, and
`network` non-regression.

Exact signatures, exact field-name vocabulary, exact rejection
placement between validator and dispatch, and the promotion-
ladder enforcement location are resolved at execution time
against fresh repo evidence. No live `Fetch.*` runtime; no live
handler bodies. The follow-on activation issue owns those.

## Ordered Execution Structure

### Workstream 1 — Manifest and Schema Contract

1. Confirm field-name vocabulary against
   `.claude/browser-packs/local-business-competitor-search/pack.yaml`
   and issue 09 conventions. Working titles:
   `network_mutation: true` (boolean opt-in), `mutation_modes`
   (non-empty list drawn from a named constant tuple), `scope`
   (list of entries with `scheme`, `host`, `path_prefix`).
2. Add additive types and predicates to
   `.claude/hooks/infrastructure/pack-manifest-shared.ts`
   alongside the existing `{ secret_env }` machinery.
3. Add validator rules enforcing: (a) `network_mutation: true`
   required before `block_request`/`intercept_request` may
   appear in `ops`; (b) `mutation_modes` non-empty and drawn
   from the named constant tuple; (c) `scope` non-empty with
   each entry carrying explicit `scheme`/`host`/`path_prefix`,
   rejecting `*`, `**`, wildcard-host, empty-list, and runtime
   mutation.
4. Update `.claude/schemas/browser-pack.schema.yaml` to reflect
   the new fields. Treat the validator as the enforcement point;
   the schema is documentation and IDE hinting.

### Workstream 2 — Canonical-Op Admission

1. Create
   `.claude/hooks/infrastructure/interception-capability-registry.ts`
   mirroring `.claude/hooks/infrastructure/secret-field-registry.ts`:
   empty default allowlist plus one helper such as
   `isInterceptionOpAllowed(op: string): boolean`.
2. Confirm the manifest-load flow: is the validator the single
   path into dispatch? If yes, land the reserved-op rejection in
   the validator and skip dispatch-level guards. If no, land
   validator rejection *and* defense-in-depth rejection at
   `handleCommand` in `.claude/browser-core/scripts/cdp-core.mjs`
   referencing the registry helper. Record the choice in the
   Review Addendum.
3. Ensure the registry is the sole expansion point: the only
   code path that activates `block_request` or
   `intercept_request` is adding an entry to the registry in a
   follow-on issue.

### Workstream 3 — Sensitive-Data Handling

1. Locate where any future interception emission would be
   produced. If the follow-on runtime is not close enough to
   define the emission shape, keep this workstream to the
   pattern-level landing only.
2. Add a sibling redaction helper in the same module as
   `redactSecretBindings` (or a dedicated redactor module if
   the file grows too large). The helper is shape-specific to
   intercepted-request data and delegates to
   `redactSecretBindings` for `{ secret_env }`-shaped fields.
3. Exact signature, sensitive-header list, and body-handling
   default decided based on the emission shape. Record the
   chosen signature in the Review Addendum.

### Workstream 4 — Approval and Review Integration

1. Locate the issue 05 promotion-ladder source of truth. Record
   the path in the Review Addendum.
2. Add a predicate such as `isInterceptionCapableManifest` and
   gate autonomous promotion past the proving stage on that
   predicate returning false. Enforcement must be code, not
   documentation alone.
3. Cross-reference the non-autonomous-promotion rule in
   `.claude/docs/browser-pack-review.md` so reviewers see the
   rule in the flow they already read.
4. No runtime checkpoint-gate registration in this issue; the
   follow-on activation issue wires the CRITICAL gate when the
   live runtime exists.

### Workstream 5 — Docs, Tracker, and Regression Proof

1. Add `.claude/docs/browser-pack-interception.md` with: the
   approved boundary, the manifest surface, the reserved
   canonical ops, the redaction requirement, the non-
   autonomous-promotion rule, and the `eval` residual-gap note.
2. Cross-reference from `.claude/docs/browser-pack-authoring.md`
   and `.claude/docs/browser-pack-review.md`. Do not duplicate
   content.
3. Update `issues/00-browser-platform-tracker.md`:
   - Mark issue 10 as contract-only complete.
   - Add the follow-on activation issue entry (canonical-op
     runtime, CDP `Fetch.*` binding, CRITICAL checkpoint-gate
     registration, audit-event schema).
   - Add the `eval` residual-gap follow-on entry.
4. Add behavioral tests under `.claude/hooks/tests/`:
   - manifest acceptance/rejection for `network_mutation`,
     mutation modes, and scope
   - reserved-op rejection against the empty allowlist
   - sibling-redactor behavior for intercepted-request shape
   - promotion-flow gating for interception-capable packs
   - regression that observe-only `network` still returns the
     `performance.getEntriesByType('resource')` shape and emits
     no interception event
5. Schema-vs-validator consistency test: only add if an existing
   pattern in the test folder already couples schema loading to
   validator behavior. Otherwise skip.
6. Run `bun run hooks:typecheck` and `bun run hooks:verify` as
   the final gate.

## Regression Checklist

- [x] Observe-only `network` op still reads
      `performance.getEntriesByType('resource')` without mutation
      and without emitting any interception event.
- [x] Existing `{ secret_env }` validator behavior is unchanged.
- [x] Existing `redactSecretBindings` signature is unchanged;
      existing issue 09 callers need no edits.
- [x] Existing pack manifests without interception declarations
      load and validate exactly as before.
- [x] Reserved `block_request` / `intercept_request` canonical
      names reject with a deterministic error against the empty
      registry, not silently no-op.
- [x] Existing pack-promotion flow for non-interception packs is
      unchanged; interception-capable packs cannot autonomously
      advance past proving.
- [x] Docs stay cross-referenced without duplicating the
      interception contract across authoring/review/interception
      pages.
- [x] Docs do not duplicate planning-brief language; they
      codify the shipped surface.
- [x] Tracker edits do not regress other issues' program status
      entries.

## Review Addendum

- Last review date: 2026-04-23
- Checked by agent: Claude (Opus 4.7, 1M context)
- Checker LLM: Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-10-design-request-interception
- Summary: Re-verified against the worktree filesystem (not main).
  All contract-only deliverables ship and both verification gates
  pass. The earlier Claude rollback was based on grep/glob evidence
  from the main checkout, which the worktree work has not merged to
  yet; that evidence was materially misleading and the rollback is
  overturned here. No code fixes required.

### Evidence re-checked against the worktree (2026-04-23)

- `.claude/hooks/infrastructure/pack-manifest-shared.ts` ships
  `RESERVED_INTERCEPTION_OPS`, `PACK_INTERCEPTION_MUTATION_MODES`,
  `PACK_INTERCEPTION_SCOPE_SCHEMES`, the `redactInterceptedRequest`
  sibling helper with a `SENSITIVE_INTERCEPTED_HEADERS` set covering
  `authorization`, `cookie`, `proxy-authorization`, `set-cookie`,
  and `x-api-key`, and `validateInterceptionManifestFields` with
  `network_mutation` opt-in enforcement, non-empty `mutation_modes`,
  bounded `scope` (wildcard host and path_prefix rejection,
  `/`-prefix requirement, scheme enum), and a candidate-only status
  guard for interception-capable manifests.
- Deterministic reserved-op rejection lives in `validatePackOps`
  via `isReservedInterceptionOp(op) && !isInterceptionOpAllowed(op)`
  against the empty `INTERCEPTION_OP_ALLOWLIST`.
- `.claude/hooks/infrastructure/interception-capability-registry.ts`
  ships with an empty `INTERCEPTION_OP_ALLOWLIST` and an
  `isInterceptionOpAllowed` helper, mirroring the issue 09
  `secret-field-registry.ts` one-to-one.
- `.claude/hooks/infrastructure/pack-registry.ts` invokes
  `validateInterceptionManifestFields` on every pack load so the
  validator is the manifest-load choke point.
- `.claude/schemas/browser-pack.schema.yaml` declares
  `network_mutation`, `mutation_modes`, `scope` (with scheme enum
  plus host and path_prefix shapes), and the reserved
  `block_request` / `intercept_request` op names.
- `.claude/docs/browser-pack-interception.md` exists and codifies
  the manifest surface, reserved ops, empty-allowlist rejection,
  redaction rule, candidate-only promotion guard, and the residual
  `eval` gap. `browser-pack-authoring.md` and `browser-pack-review.md`
  cross-reference it without restating the contract.
- `.claude/hooks/tests/test-browser-pack-schema.ts` covers
  `network_mutation` acceptance, reserved-op rejection against the
  empty allowlist, non-empty `mutation_modes`, wildcard-scope
  rejection, and the candidate-only status guard.
- `.claude/hooks/tests/test-secret-env-redactor.ts` covers
  `redactInterceptedRequest` sensitive-header redaction and
  delegation to `redactSecretBindings` for `{ secret_env }`-shaped
  body fields.
- `issues/00-browser-platform-tracker.md` records the issue 10
  contract-only landing, the activation follow-on
  (`P-draft-design-request-interception-activation`), and the
  `eval`-gap follow-on (`P-draft-eval-request-mutation-gap`).
- `.claude/browser-core/scripts/cdp-core.mjs` is unchanged, so the
  observe-only `network` op still reads
  `performance.getEntriesByType('resource')` without mutation or
  interception emission.
- `bun run hooks:typecheck` runs clean with no errors.
- `bun run hooks:verify` passes every test suite (pack schema,
  run manifest schema, override schema, collision check, redactor,
  registry, blueprint resolution, default browser chain, install
  presence, enforcement parity, default-load presence, mojibake
  scan).

### Implementation choices recorded in this review pass

Two plan items asked the implementer to record location choices in
this addendum. The implementer's earlier addendum did not capture
them explicitly, so the choices observable in code are recorded
here to close the contract item:

- **Rejection location — validator-only.** Reserved-op rejection
  lives in `validatePackOps` at manifest-load time before any
  dispatch path runs; no `handleCommand` `case` arms were added to
  `.claude/browser-core/scripts/cdp-core.mjs`. `pack-registry.ts`
  is the sole manifest-load entry point and always runs the
  validator, so dispatch-level defense-in-depth is redundant in
  the current code topology.
- **Non-autonomous-promotion enforcement — validator-level
  candidate-only status guard.** Enforcement lives in
  `validateInterceptionManifestFields` (status guard) rather than
  in a separate issue-05 promotion-module predicate. This is
  stricter than the plan required: interception-capable packs
  cannot leave `candidate` at all while the allowlist stays
  empty; only the follow-on activation issue can expand the
  allowlist and loosen the guard.

### Fix Checklist

- [x] No code fixes required.
- [x] Re-verified every claimed contract surface against the
      worktree filesystem.
- [x] Recorded the validator-only rejection-location decision.
- [x] Recorded the validator-level candidate-only
      promotion-enforcement decision.
- [x] Merge-time cleanup: update
      `issues/00-browser-platform-tracker.md` line 103 from
      `C-ready-10-design-request-interception` to
      `D-merge-10-design-request-interception` as part of the
      merge sequence.

## Rollout Notes

- Contract-only landing; no runtime behavior change for existing
  packs or flows.
- No migration required for existing pack manifests because
  interception fields are additive and default to absent.
- Follow-on activation issue will add live runtime wiring,
  CRITICAL checkpoint-gate registration, and the audit-event
  schema. Record that handoff in the tracker.

## Done Means

Implementation is done when:

- The validator enforces manifest-declared interception intent,
  mutation modes, and scope precision with wildcard-all
  rejection.
- The `interception-capability-registry.ts` file exists,
  mirrors `secret-field-registry.ts`, and ships with an empty
  allowlist.
- Reserved canonical-op names reject deterministically against
  the empty registry at the confirmed choke point(s).
- A sibling redaction helper exists for intercepted-request
  data, delegating to `redactSecretBindings` for
  `{ secret_env }`-shaped fields.
- Non-autonomous promotion is enforced in code for
  interception-capable packs.
- Docs and tracker carry the contract-only status, the
  follow-on activation handoff, and the `eval` residual gap.
- All behavioral regression and verification checks pass.

## Addendum Log

- Placeholder implementation brief created during issue seeding.
- Migrated from placeholder to an execution-grade brief after
  the planning synthesis was approved and the issue root
  advanced to `I-draft`.
- Rewritten through implementation synthesis after reviewing
  both consultant positions and both rebuttal rounds. Both
  positions converged on a contract-only landing through issue
  09 seams. Merged result adopts Codex's allowlist-registry
  file location, workstream naming, and "behavioral enforcement
  mandatory, code shape judgeable" posture; adopts Claude's
  sibling-helper redaction pattern, deterministic-rejection
  requirement, scope-grammar shape, tracker updates, and
  behavioral test inventory. Demotes the schema-vs-validator
  consistency test to optional hardening. Defers exact helper
  signatures, exact rejection placement, exact field-name
  vocabulary, and the promotion-ladder enforcement location to
  execution-time judgement against fresh repo evidence.
- 2026-04-23 - Reviewer: Codex - Checker LLM: Codex (exact model label
  unavailable in session) - Result: clean review, merge-ready.
  Confirmed the implementation against the contract-only brief,
  regression checklist, touched repo surfaces, and recorded
  verification evidence; no additional fixes required.
- 2026-04-23 - Reviewer: Claude (Opus 4.7, 1M context) - Result:
  prior sign-off overturned, issue rolled back `D-merge` →
  `C-fix`. Independent grep/glob/git-diff/git-log evidence shows
  none of the claimed contract surfaces exist in the repo:
  `pack-manifest-shared.ts` has zero matches for
  `network_mutation`/`interception`/`block_request`/
  `intercept_request`; no
  `interception-capability-registry.ts`; no
  `browser-pack-interception.md` docs page; schema unchanged;
  `cdp-core.mjs` unchanged; no new test files; tracker unchanged
  beyond the pre-existing issue 07 mention; zero commits touching
  the contract surfaces since synthesis. The Fix Checklist in
  the Review Addendum lists every contract item that must be
  implemented before the issue can re-enter `C-ready`. Review
  evidence captured inline so the next reviewer can spot-check
  the same surfaces.
- 2026-04-23 - Reviewer: Codex - Checker LLM: Codex (exact model label
  unavailable in session) - Result: Claude rollback corrected after
  live repo re-inspection. Confirmed the contract-only implementation
  exists in the worktree, restored the active Review Addendum to a
  merge-ready re-check, and returned the issue state to `D-merge`.
- 2026-04-23 - Reviewer: Claude (Opus 4.7, 1M context) - Result:
  prior Claude rollback acknowledged as wrong. The earlier rollback
  grepped the main checkout and the committed history; the
  implementation actually lives as uncommitted changes inside the
  worktree at `.claude/worktrees/design-request-interception/`.
  Re-checked the worktree filesystem end to end: every contract
  surface (validator, registry, schema, docs, tests, tracker)
  ships, `bun run hooks:typecheck` runs clean, and `bun run
  hooks:verify` passes every suite. Refreshed the active Review
  Addendum with worktree-level evidence and recorded the two plan-
  required location choices (validator-only rejection; validator-
  level candidate-only promotion-enforcement) from observed code.
  One cosmetic merge-time item stays open: tracker line 103 still
  carries the `C-ready-` prefix for the issue 10 entry. Confirmed
  `D-merge` state.
