# Position

This implementation should mirror issue 09 one surface at a time:
the same validator module, the same schema file, the same docs
layout, the same test folder, the same tracker discipline. It
should ship the contract pieces (manifest fields, empty allowlist
for the reserved canonical ops, redaction path, non-autonomous
promotion marker, docs, tracker notes) and nothing of the live
`Fetch.*` runtime. The planning synthesis explicitly deferred
runtime binding to a follow-on issue, and the issue 09 precedent
proves the contract-only pattern works.

The repo evidence already points to the exact files and extension
points to touch:

- `.claude/hooks/infrastructure/pack-manifest-shared.ts` already
  owns the `{ secret_env }` shape, the allowlist helper
  (`listAllowlistedSecretFields`), and `redactSecretBindings`.
  Extending that module is strictly preferable to introducing a
  parallel interception-only module.
- `.claude/schemas/browser-pack.schema.yaml` is the shared pack
  schema. Interception manifest fields land here.
- `.claude/hooks/tests/test-browser-pack-schema.ts` and
  `.claude/hooks/tests/test-secret-env-redactor.ts` are the existing
  test layout. New interception tests mirror that shape.
- `.claude/docs/browser-pack-authoring.md`,
  `.claude/docs/browser-pack-candidates.md`, and
  `.claude/docs/browser-pack-review.md` are the docs surface that
  authors and reviewers already read. The interception boundary
  doc is an authoring page, not a new docs tree.
- `.claude/browser-core/scripts/cdp-core.mjs` holds the canonical-
  op dispatch switch; the reserved names land here as deterministic-
  rejection cases so runtime cannot silently no-op an activation.
- `issues/00-browser-platform-tracker.md` carries the program
  state and is where the contract-only status and `eval` gap
  follow-on land.

The migrated brief is accurate on the shape; this position
commits the specific extension points, tightens one risk the
brief names (redaction-helper surface mismatch), and pins the
test and regression inventory to the existing test folder.

# Recommended Direction

Land the contract in this order, in the smallest number of
extensions to existing files:

1. **Extend `pack-manifest-shared.ts` with the interception
   surface.** Add three additive exports alongside the existing
   `{ secret_env }` machinery:
   - `PackNetworkMutationDeclaration` — the typed manifest shape
     for `network_mutation`, declared modes, and declared scope.
   - `isPackNetworkMutationDeclaration(value: unknown)` — predicate
     that rejects unknown or conflicting declarations.
   - `INTERCEPTION_CAPABILITY_ALLOWLIST: readonly string[]` — empty
     by default, matching `listAllowlistedSecretFields()`'s
     empty-by-default pattern.
   Keep the validator wiring in the same function that currently
   handles `{ secret_env }` bindings so both contracts share one
   entry point and one rejection-message style.

2. **Add the manifest-level validator rules.** In the same module,
   add the three rules the planning boundary requires:
   - `network_mutation: true` is required before any
     `block_request` or `intercept_request` op can appear in the
     pack's `ops` list.
   - `mutation_modes` must be an explicit non-empty list drawn
     from `{ block, rewrite_headers, rewrite_body, redirect,
     fabricate_response }`. Each mode the runtime later supports
     is a named constant in this module.
   - `scope` must be a non-empty list of entries with explicit
     `scheme`, `host`, and `path_prefix` fields. Reject `*`, `**`,
     empty-list, wildcard-host, and runtime mutation.

3. **Register `block_request` and `intercept_request` in the
   canonical-op dispatch table as deterministic-rejection cases.**
   In `.claude/browser-core/scripts/cdp-core.mjs` add two new
   `case` arms in `handleCommand` that throw a deterministic
   "interception op not yet activated" error referencing the
   allowlist constant. This prevents a future runtime author from
   silently no-op'ing activation; the only path to a working op
   is expanding `INTERCEPTION_CAPABILITY_ALLOWLIST` in a follow-on
   issue.

4. **Add the interception emission redaction surface.** The
   existing `redactSecretBindings` is shaped for
   `{ secret_env }` bindings in a `with` map — not for intercepted-
   request headers and bodies. Add a sibling helper
   `redactInterceptedRequest({ url, method, headers, body })`
   that strips known sensitive header names (`Authorization`,
   `Cookie`, `Set-Cookie`, `Proxy-Authorization`, `X-Api-Key`,
   `X-Auth-Token`), replaces body with `<redacted>` by default,
   and delegates to `redactSecretBindings` for any
   `{ secret_env }`-shaped field. Do not extend
   `redactSecretBindings` itself — the credential-binding surface
   and the intercepted-request surface are different shapes and
   conflating them will break issue 09's callers. The new helper
   is the required emission path for any future interception
   runtime.

5. **Update the pack schema.** Add the three new fields to
   `.claude/schemas/browser-pack.schema.yaml` so schema-level
   tooling reflects the validator. Keep schema-only validation
   weaker than the validator (the validator is the enforcement
   point; the schema is documentation and IDE hinting).

6. **Add the non-autonomous-promotion marker.** Find the existing
   issue 05 promotion-ladder source of truth (location TBD during
   execution; candidates include a promotion module under
   `.claude/hooks/` or a docs-driven flow in
   `.claude/docs/browser-pack-review.md`). Add a predicate
   `isInterceptionCapableManifest` and gate autonomous promotion
   past the proving stage on that predicate returning false. If
   the promotion flow is docs-only today, add enforcement in the
   promotion checker rather than relying on reviewer discipline.

7. **Docs.** Add `.claude/docs/browser-pack-interception.md` that
   codifies the approved boundary, the manifest surface, the
   reserved canonical ops, the redaction requirement, the non-
   autonomous-promotion rule, and the `eval` residual gap. Update
   `browser-pack-authoring.md` with a cross-reference only —
   don't duplicate content. Update `browser-pack-review.md` with
   the non-autonomous-promotion rule so reviewers see it in their
   flow.

8. **Tracker.** Update `issues/00-browser-platform-tracker.md`:
   - Mark issue 10 as contract-only complete.
   - Add an entry for the follow-on activation issue (canonical-op
     runtime, CDP `Fetch.*` binding, CRITICAL checkpoint-gate
     registration, audit-event schema).
   - Add the `eval` escape hatch as a residual-gap follow-on.

9. **Tests and verification.** New test files under
   `.claude/hooks/tests/`:
   - `test-network-mutation-declaration.ts` — validator acceptance
     and rejection cases.
   - `test-interception-allowlist.ts` — reserved canonical names
     reject deterministically when allowlist is empty.
   - `test-intercepted-request-redactor.ts` — helper surface for
     all listed sensitive headers plus body redaction.
   - `test-promotion-interception-guard.ts` — interception-capable
     packs cannot autonomously advance past proving.
   Run `bun run hooks:typecheck` and `bun run hooks:verify` as
   the final gate.

# Risks

- **Redaction-helper conflation.** `redactSecretBindings` is shaped
  for `{ secret_env }` bindings, not intercepted-request headers
  or bodies. The migrated brief calls this out; this position
  pins the mitigation: ship a sibling helper
  (`redactInterceptedRequest`) rather than widening the existing
  one. Widening is the wrong move because the two shapes are not
  the same data structure.

- **`mutation_modes` list drift.** The validator cannot enforce
  "modes the runtime supports" while the runtime does not exist
  yet. Mitigate by landing the list as a named constant in
  `pack-manifest-shared.ts` that the future runtime must import
  and by proving with a test that unknown modes reject. The
  follow-on activation issue expands the list as each mode lands.

- **Promotion-ladder source-of-truth unknown.** If the promotion
  ladder is docs-only today, "enforce non-autonomous promotion"
  requires adding enforcement code, not only documentation.
  Mitigate during execution by locating the real promotion flow
  first and choosing between (a) adding a predicate-gate in the
  flow, or (b) adding a docs-only marker plus a CI-visible
  linter rule. Prefer (a). Record the actual choice in the
  Review Addendum.

- **Schema vs validator drift.** The pack schema is documentation
  and tooling hinting; the validator is enforcement. Schema and
  validator must stay consistent. Mitigate with a validator test
  that loads the schema and proves the required-fields list
  matches the validator's required-fields list.

- **Deterministic-rejection verbosity.** Adding two `case` arms
  in `handleCommand` that only throw risks looking like dead
  code. Mitigate by making the rejection message reference the
  allowlist constant and the authoring doc, so a future activator
  sees the intended activation path.

- **Tracker churn.** Every tracker edit touches the same file
  other issues touch. Mitigate by landing tracker edits last in
  the PR sequence to minimize merge conflicts with parallel
  issues (e.g., `P-synth-design-secret-store`).

- **Regression on observe-only `network`.** Any change to
  `handleCommand` risks affecting the `net`/`network` arm.
  Mitigate with an explicit regression test that
  `network` still returns the `performance.getEntriesByType
  ('resource')` shape and does not emit any interception event.

# Simpler Alternative

Ship nothing but the validator rule and the reserved canonical-op
rejection, and defer redaction, promotion-gate, and docs to the
downstream activation issue. This is a smaller patch, but it
breaks the planning boundary because it makes the approved
boundary a paper decision until activation lands. Planning
synthesis explicitly required redaction reuse and non-autonomous
promotion as boundary-critical, not activation-critical.

Prefer the full contract-only landing. The issue 09 precedent
proves the broader contract-only landing is cheap when the
patterns already exist, and skipping the boundary-critical
pieces would require the activation issue to re-open the planning
debate.

# Checklist

Execution-grade items, in order, tied to concrete files:

- [ ] Add `PackNetworkMutationDeclaration`,
      `isPackNetworkMutationDeclaration`, and
      `INTERCEPTION_CAPABILITY_ALLOWLIST` to
      `.claude/hooks/infrastructure/pack-manifest-shared.ts`.
- [ ] Add `INTERCEPTION_MUTATION_MODES` as a named readonly tuple
      in the same module.
- [ ] Extend the existing pack-validator entry point to enforce
      `network_mutation`, `mutation_modes`, and `scope` shape on
      every manifest load.
- [ ] Reject `*`, `**`, wildcard-host, empty-list, and runtime
      `scope` mutation with specific error messages.
- [ ] Add `redactInterceptedRequest` helper to the same module as
      a sibling of `redactSecretBindings`.
- [ ] Add deterministic-rejection `case` arms for
      `block_request` and `intercept_request` in
      `handleCommand` inside
      `.claude/browser-core/scripts/cdp-core.mjs`.
- [ ] Add the three new manifest fields to
      `.claude/schemas/browser-pack.schema.yaml`.
- [ ] Add `.claude/docs/browser-pack-interception.md` with the
      boundary, manifest surface, redaction rule, non-autonomous-
      promotion rule, and `eval` residual gap.
- [ ] Cross-reference from
      `.claude/docs/browser-pack-authoring.md` and
      `.claude/docs/browser-pack-review.md`.
- [ ] Locate the promotion-ladder source of truth and add the
      interception-capable non-autonomous-promotion predicate +
      gate. Record the concrete location in the Review Addendum.
- [ ] Add `test-network-mutation-declaration.ts`,
      `test-interception-allowlist.ts`,
      `test-intercepted-request-redactor.ts`,
      `test-promotion-interception-guard.ts` under
      `.claude/hooks/tests/`.
- [ ] Add a regression test proving `net`/`network` handling in
      `cdp-core.mjs` is unchanged and returns the
      `performance.getEntriesByType('resource')` shape.
- [ ] Add a schema-vs-validator consistency test so the two
      cannot drift.
- [ ] Update `issues/00-browser-platform-tracker.md`:
      - [ ] Mark issue 10 contract-only complete.
      - [ ] Add the activation follow-on entry.
      - [ ] Add the `eval` residual-gap follow-on entry.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.

## Rebuttal Addendum

Codex's position overlaps with mine on the substance: interception
is cross-cutting, the five workstream families (manifest/schema,
canonical-op admission, approval enforcement, redaction reuse,
regression proof) are the right shape, we must not invent parallel
policy paths, and we must explicitly preserve the observe-only
`network` op. The disagreements are narrower than the surface
count suggests, but two of them are load-bearing and one is a
concrete specificity win for Codex that my position should absorb.

**Concession 1 — allowlist lives in a sibling registry file, not
in `pack-manifest-shared.ts`.** Codex correctly names
`.claude/hooks/infrastructure/secret-field-registry.ts` as the
existing precedent, and the file in fact ships with
`SECRET_FIELD_ALLOWLIST: Readonly<Record<string, ReadonlySet
<string>>> = {};` — a dedicated two-line registry with one helper,
designed to be the expansion point for the follow-on canonical-op
issue. My position buried `INTERCEPTION_CAPABILITY_ALLOWLIST`
inside `pack-manifest-shared.ts`. That is the wrong location.
Synthesis should adopt a sibling file
`.claude/hooks/infrastructure/interception-capability-registry.ts`
that mirrors `secret-field-registry.ts` one-to-one: an empty
default registry plus an `isInterceptionOpAllowed(op: string)` or
equivalent helper. Codex wins this specificity and the plan
should reflect it.

**Concession 2 — meta-position on brief readiness.** Codex's
opening argument was that the implementation brief was still a
"Pending inheritance" placeholder and therefore not execution-
ready. That was true when Codex wrote its position, but the brief
has since been migrated to an execution-grade contract derived
from the approved planning synthesis. The meta-concern resolves
itself. Codex's five workstreams map cleanly onto the migrated
brief's four execution phases; synthesis should keep Codex's
workstream naming where it is crisper.

**Fork 1 — do we admit `block_request` and `intercept_request`
into the canonical-op dispatch at all in this issue?** Codex's
workstream 2 phrases this as "add the interception-class ops
*only together with* the runtime path that can actually enforce
their boundary," which reads as "do not admit the names until a
live Fetch-based runtime exists." My position admits the names
into `handleCommand` in `cdp-core.mjs` as deterministic-rejection
cases that throw against the empty allowlist. These are not the
same thing.

The planning brief's Non-Goals are explicit: "Do not ship
`intercept_request` or `block_request` in this issue. Do not
choose the final runtime registration shape." Codex reads that as
"do not admit the names." I read it as "do not ship the live
behavior." The issue 09 precedent supports my read: issue 09
shipped the reserved `{ secret_env }` binding shape *and* the
empty-allowlist-gated rejection path *without* shipping a live
resolver. The binding shape exists in the contract; callers cannot
silently no-op it because the allowlist check rejects.

Applying that precedent to interception: a deterministic-rejection
case arm in `handleCommand` that reads the empty allowlist and
throws is strictly safer than silence. Silence means a future
runtime author who adds `Fetch.*` wiring can forget the allowlist
check entirely and silently activate the op. The deterministic
rejection makes the allowlist the mandatory expansion point — the
only code path that makes `block_request` work is adding an
allowlist entry, which is visible in the diff and gated by the
boundary the planning brief defined. Codex's "don't admit until
runtime exists" is the position that leaves the quiet-activation
hole open.

My position holds on this fork. Synthesis should record that the
implementation admits the reserved names at the dispatch layer
with an allowlist-backed deterministic rejection, and the runtime
handler bodies remain the follow-on issue's deliverable.

**Fork 2 — widen `redactSecretBindings` or ship a sibling
helper?** Codex's workstream 4 says "reuse the existing redaction
helper path for any framework-visible request data emitted by
interception surfaces." "Reuse" is ambiguous — it can mean
"delegate to `redactSecretBindings` where applicable" or "extend
`redactSecretBindings` to handle intercepted-request data." My
position commits explicitly: ship a sibling helper
`redactInterceptedRequest({ url, method, headers, body })` and
have it delegate to `redactSecretBindings` only for fields shaped
as `{ secret_env }` bindings.

The repo evidence supports the sibling-helper approach. The
existing `redactSecretBindings` signature is
`(withMap: Record<string, unknown> | undefined) =>
Record<string, unknown> | undefined`, and its body walks the map
looking specifically for `isPackSecretEnvReference(value)`.
Intercepted-request data is a different shape entirely: a URL,
an HTTP method, a headers map where the sensitive fields are
named HTTP headers (`Authorization`, `Cookie`, `Set-Cookie`,
`Proxy-Authorization`, `X-Api-Key`, `X-Auth-Token`), and a body
that may be a string, a byte buffer, or a structured payload.
Widening `redactSecretBindings` to accept this second shape means
it becomes a polymorphic function handling two unrelated data
types, and its existing issue 09 callers get a more complex
surface area. That is a DRY-misapplied change: two different
shapes being handled by one function is not deduplication, it is
conflation.

The sibling-helper pattern is strictly better: both helpers live
in `pack-manifest-shared.ts` (or in a dedicated redaction module
the synthesis can choose), issue 09 callers keep their existing
two-line call, interception callers get a shape-specific helper,
and the sibling helper delegates to the secret-env helper only
where it applies. This is Codex's "no parallel redaction path"
concern handled correctly: one module, one policy, two
shape-specific entry points.

My position holds on this fork.

**Fork 3 — "replaces the current observe-only `network` read
path."** Codex's workstream 2 says the new surface "replaces the
current observe-only `network` read path for this feature." The
word "replaces" is dangerous. Planning is explicit that the
`network` op stays unchanged and that interception is a *separate*
surface, not a replacement. Codex's own Risks section confirms
this: "If implementation does not explicitly preserve the current
`network` behavior, the issue could accidentally mutate or
overcomplicate the existing observe-only surface." The "replaces"
language in workstream 2 contradicts that risk.

I am reading Codex charitably here: "replaces" likely means "is a
different pause-capable surface that the future interception
runtime lowers to, as opposed to using the existing resource-
timing read path." Under that reading, Codex and I are aligned.
The synthesis should use unambiguous language: interception
introduces a *new* pause-capable surface distinct from
`performance.getEntriesByType('resource')`; the `network` op is
preserved unchanged.

**Fork 4 — how much runtime does this issue ship?** Codex's
workstream 2 has a runtime tilt ("live runtime enforcement,"
"runtime binding," "runtime dispatch rejects"). My position
bounds runtime to validator-level manifest enforcement plus the
deterministic-rejection dispatch arms, with zero `Fetch.enable`
or `Fetch.requestPaused` wiring. The planning Non-Goals bound
this directly: "Do not choose the final runtime registration
shape." Any "live Fetch-based enforcement" in this issue would
exceed that.

My reading: Codex's "runtime" language refers to the dispatch-
layer rejection path (which I also ship) plus the future
interception runtime that the follow-on issue delivers. Under
that reading Codex and I are aligned. The synthesis should be
explicit: this issue ships the validator plus the dispatch-layer
rejection arms plus the redaction helper plus the promotion gate.
The follow-on issue ships the Fetch-based runtime.

**Where synthesis should land.** Adopt Codex's workstream
naming and the sibling registry file
(`interception-capability-registry.ts` mirroring
`secret-field-registry.ts`). Keep my deterministic-rejection
dispatch arms, sibling redaction helper
(`redactInterceptedRequest`), concrete scope-grammar fields
(`scheme`, `host`, `path_prefix`), `mutation_modes` constant
tuple, and the four-phase execution ordering. Resolve the
"replaces" wording as "introduces a distinct pause-capable
surface" so the `network` op stays explicitly preserved. Keep
the issue bounded to contract-only: validator + dispatch
rejection + redaction helper + promotion gate + docs + tracker +
tests. The Fetch-based runtime stays with the follow-on issue.

### Second Round — Response to Codex's Rebuttal

Codex's rebuttal is the kind of response that should actually
narrow synthesis work, not expand it. It concedes the core
strategy (contract-only through issue 09 seams, reserved-name
rejection path, existing seam reuse) and my concrete file
targeting, then pushes back on four specificities with one
consistent framing: *behavioral enforcement is mandatory, exact
code shape is still judgeable*. I accept that framing outright.
It is better than mine for this phase of the debate, because it
separates "what the contract must do" from "which exact code
shape implements it" in a way synthesis can act on cleanly.
Applying that framing honestly means conceding some specificity
I over-committed to and holding the pieces that are genuinely
load-bearing.

**Concession 3 — exact signature of the redaction helper.**
Codex is right that my position froze the payload shape
(`{ url, method, headers, body }`) and the default-body-redaction
behavior prematurely. The approved planning boundary requires
reuse of the issue 09 redaction path for any framework-visible
emitted request data. It does not require that the implementation
brief pre-specify the emission payload shape before a live
runtime exists to produce it. Synthesis should adopt the
*pattern*: a sibling redaction helper shape-specific to
intercepted-request data, delegating to `redactSecretBindings`
for any `{ secret_env }`-shaped fields, living in the same
module as the existing redactor. The exact signature, header
set, and body-handling behavior should be recorded as
implementation-time judgement calls against the actual emission
shape the follow-on runtime defines. My rebuttal point holds
(sibling helper, not widened `redactSecretBindings` — shapes
differ); the signature details do not hold and should be
removed from the synthesized brief.

**Concession 4 — location of the deterministic rejection.**
Codex is right that "new `case` arms in
`.claude/browser-core/scripts/cdp-core.mjs handleCommand`" was
premature. The planning boundary requires deterministic
rejection of reserved interception-op names against an empty
allowlist. It does not require that the rejection live in one
specific switch arm. The manifest validator is actually the
earlier and stronger choke point: if
`pack-manifest-shared.ts` rejects manifests that list
`block_request` or `intercept_request` in `ops` while the
interception-capability allowlist is empty, the dispatch layer
never sees those op names at all. That is a stricter guard than
the dispatch-level rejection because it blocks the manifest at
load time, before any execution path is chosen.

Defense-in-depth would argue for both locations. Synthesis
should check the actual manifest-load flow and pick: (a)
validator-only rejection if the validator is provably the single
path into `handleCommand`; (b) validator plus dispatch-level
rejection if any code path can reach `handleCommand` without
passing through the validator (tests, direct CLI calls, etc.).
The *requirement* is deterministic rejection against the
allowlist; the *location* is a code-shape decision synthesis can
make once it confirms the path.

**Concession 5 — exact field names and mode vocabulary.**
Codex is right that `mutation_modes`, `rewrite_headers`,
`fabricate_response`, and the exact scope-field trio
(`scheme` / `host` / `path_prefix`) are plausible placeholders
but should be judged against actual manifest conventions at
synthesis time. Quick repo check I did after reading Codex's
rebuttal: the existing proving pack
`.claude/browser-packs/local-business-competitor-search/pack.yaml`
uses snake_case consistently (`status`, `inputs`, `ops`, `with`,
`set_geolocation`), and issue 09 landed `secret_env` in the
same case. So the casing is confirmed. The exact *vocabulary*
(`network_mutation` vs `intercept` vs `request_mutation`;
`mutation_modes` vs `modes`; `scope` vs `request_scope`) is
still genuinely open. Synthesis should treat my proposed names
as a working vocabulary and sanity-check them against issue 09
and issue 05 conventions before freezing.

**Concession 6 — schema-vs-validator consistency test as
optional hardening.** Codex is right that I over-promoted this
test. I proposed it as a regression safeguard, but I did not
confirm whether the repo has an existing pattern for coupling
schema and validator guarantees. If `test-browser-pack-schema.ts`
already loads the schema and checks validator behavior, the
consistency test falls out for free. If not, adding it as a
mandatory test is meta-infrastructure beyond the issue's scope.
Synthesis should demote it to "optional hardening if a pattern
exists; otherwise skip." The behavioral tests (validator
acceptance/rejection, reserved-op rejection, redaction,
promotion gate, `network` non-regression) remain mandatory and
are the real contract proof.

**What still holds after round two.** The load-bearing pieces
from my position survive unchanged: (1) sibling redaction helper
*pattern*, not widening `redactSecretBindings`; (2)
deterministic reserved-op rejection *requirement* against the
empty interception-capability allowlist; (3) scope grammar that
rejects wildcard-all with explicit `scheme`/`host`/`path_prefix`
shape (field names still working titles); (4) contract-only
scope with zero `Fetch.*` runtime; (5) sibling
`interception-capability-registry.ts` mirroring
`secret-field-registry.ts`; (6) non-autonomous promotion marker
enforced in the promotion flow (location TBD at execution); (7)
`eval` residual-gap note in tracker and docs; (8) behavioral
test inventory.

**What should fall out of the synthesized brief.** The exact
`redactInterceptedRequest` signature and header list. The
hard-coded `handleCommand` dispatch-arm placement (reframe as
"deterministic rejection at the validator choke point, with
defense-in-depth at dispatch if the validator is not the single
path"). The exact field/mode vocabulary (record as working
titles to be confirmed). The schema-vs-validator test as
mandatory.

**Net.** Codex's "mandatory behavioral enforcement, judgeable
code shape" framing is the right posture and should drive
synthesis. The rebuttal round identified four specificities I
over-committed to and one specificity Codex correctly added
(the sibling registry file). Both of us now agree the
implementation is a contract-only landing through existing issue
09 seams with behavioral enforcement mandatory and exact code
shape chosen against fresh repo evidence at execution time.
Synthesis has a clean path.

## Addendum Log

- Seeded from the migrated `implementation/plan.md` and grounded
  in the live contract-only surfaces shipped by issue 09:
  `.claude/hooks/infrastructure/pack-manifest-shared.ts` (validator
  and `redactSecretBindings`), `.claude/schemas/browser-pack.schema
  .yaml`, `.claude/hooks/tests/test-browser-pack-schema.ts`,
  `.claude/hooks/tests/test-secret-env-redactor.ts`,
  `.claude/docs/browser-pack-{authoring,candidates,review}.md`,
  `.claude/browser-core/scripts/cdp-core.mjs` (canonical-op
  dispatch), and `issues/00-browser-platform-tracker.md`.
- Rebuttal addendum written against Codex's independent
  implementation position in `implementation/codex.md`. Concedes
  the allowlist-registry file location
  (`.claude/hooks/infrastructure/secret-field-registry.ts`
  precedent → sibling `interception-capability-registry.ts`) and
  Codex's workstream naming. Holds on four live forks: admit
  reserved canonical-op names with deterministic-rejection
  dispatch arms (not silence); ship sibling
  `redactInterceptedRequest` helper (not widen
  `redactSecretBindings`); keep `network` explicitly preserved
  (not "replaced"); bound runtime to validator + dispatch
  rejection + redaction + promotion gate (no `Fetch.*` wiring).
- Second-round rebuttal added at user request, responding to
  Codex's implementation rebuttal. Adopts Codex's "behavioral
  enforcement mandatory, code shape judgeable" framing. Concedes
  four specificities as premature: exact
  `redactInterceptedRequest` signature and header list, exact
  `handleCommand` dispatch-arm placement, exact field/mode
  vocabulary, and schema-vs-validator consistency test as
  mandatory. Holds the underlying patterns and requirements: the
  sibling-helper pattern, the deterministic rejection
  requirement, the scope-grammar shape, contract-only runtime
  scope, the sibling registry file, the non-autonomous-promotion
  marker, the `eval` residual-gap note, and the behavioral test
  inventory.
