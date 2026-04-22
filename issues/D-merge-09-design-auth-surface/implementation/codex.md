# Position

The implementation brief is aiming at the right problem, but in its
current shape it mixes three different layers of work:

1. the credential-transport contract for packs
2. the first real consumer of that contract (`auth_basic`)
3. a convenience blueprint shorthand (`browser_session.auth_basic`)

The repo is not currently structured to absorb all three in one small
issue. The live pack validator spine is centralized in
`.claude/hooks/infrastructure/pack-manifest-shared.ts` and reused by
`pack-registry.ts`, `recipe-validator.ts`, and
`run-manifest-validator.ts`. That is the right place to add credential
binding metadata and rejection rules. By contrast, the blueprint parser
in `.claude/hooks/infrastructure/phase-actor.ts` has no
`browser_session` concept today, and the browser-core op surface does not
include `auth_basic` at all. Adding those pieces now would turn issue 09
from "credential transport design landed in code" into "credential
transport plus a new canonical op-adjacent workflow plus a new blueprint
surface".

My implementation position is therefore narrower and more executable:
issue 09 should land the contract spine, validation rules, docs, and
follow-on issue seeding needed to support secret-bearing pack args, but
it should not add blueprint shorthand and it should not pretend
`auth_basic` already exists. The first positive-path secret-bearing op
should land in the follow-on canonical-op issue that actually introduces
`auth_basic`. That keeps this issue inside its non-goals while still
turning the approved planning decision into real framework structure.

There is also one internal contradiction in the approved brief that
implementation should correct rather than encode: the planning decision
says ordinary pack inputs must not become the credential lane, but the
implementation brief repeatedly says to add `secret` to the pack
`inputs[]` type enum. In this repo, `inputs[]` is exactly the ordinary
caller-data lane. If we teach that lane a `secret` type, then
`override-validator.ts`, `recipe-validator.ts`, and every caller that
already thinks in terms of ordinary inputs now has to reason about
secrets there too. That is the opposite of the planning intent. Secret
typing belongs on dedicated op-argument metadata or a dedicated binding
reference shape, not on ordinary caller inputs.

# Recommended Direction

Implement issue 09 as a contract-and-guardrails slice with one source of
truth in `pack-manifest-shared.ts`, and defer the first real consumer to
the `auth_basic` follow-on issue.

Recommended execution shape:

1. Add shared credential-binding primitives in
   `.claude/hooks/infrastructure/pack-manifest-shared.ts`.
   This file already owns canonical pack validation helpers, so it should
   also own:
   - secret-binding reference types
   - helper predicates for `{ secret_env: "<NAME>" }`
   - any allowlist metadata for which op-field paths may ever consume a
     secret binding
   - validation helpers reused by pack, recipe, and run validators
2. Update `.claude/schemas/browser-pack.schema.yaml` and
   `.claude/hooks/tests/test-browser-pack-schema.ts` to document and lock
   the new binding shape, but keep ordinary `inputs[]` as business-data
   only. The schema should describe secret binding as an op-arg value
   shape, not as a new ordinary input type.
3. Extend `pack-registry.ts`, `recipe-validator.ts`, and
   `run-manifest-validator.ts` to reject secret binding on disallowed
   op-field paths and to reject `{ input: ... }` where secret binding is
   required. All of those validators already flow through
   `validatePackOps()`, so that is the minimal place to enforce the new
   contract.
4. Update the docs that define authoring and review posture:
   `.claude/docs/browser-pack-authoring.md`,
   `.claude/docs/browser-pack-review.md`, and
   `.claude/docs/browser-pack-candidates.md`.
   These can and should land now because they express the approved policy
   without requiring a shipping `auth_basic` op.
5. Seed the immediate follow-on issue(s) explicitly:
   - one for the first secret-bearing canonical op (`auth_basic`)
   - one for the later secret-store backend shape if the team still wants
     that separated
6. Update `issues/00-browser-platform-tracker.md` to show that issue 09
   landed the credential contract and that the next concrete runtime step
   is the canonical-op follow-on.

What should not be implemented in issue 09:

- No `browser_session.auth_basic` blueprint shorthand.
  Evidence: `blueprint.schema.yaml` and `phase-actor.ts` currently know
  only the existing phase fields; adding a nested `browser_session`
  branch is a new blueprint capability, not a small extension of pack
  validation.
- No `auth_basic.password` runtime path in `browser-core` yet.
  Evidence: `connectors/browser-automation.md` and the current canonical
  op surface contain no `auth_basic` operation.
- No `missing_secret_env` runtime error path unless a real secret-bearing
  op ships in the same issue. Otherwise we create dead code with no
  reachable production path.

If the team insists on shipping a positive-path runtime behavior in issue
09, then the issue should be reframed honestly as including the first
credentialed canonical op surface. The current brief says the opposite,
so my recommendation is to keep issue 09 narrower and executable.

# Risks

- **Contract drift if `secret` is added to ordinary `inputs[]`.**
  That would reopen the exact lane planning was trying to close, and it
  would ripple through `override-validator.ts`, `recipe-validator.ts`,
  and caller-input semantics in ways the brief says are out of scope.
- **Hidden scope expansion via blueprint shorthand.**
  Adding `browser_session.auth_basic` means touching blueprint schema,
  phase parsing, verify rules, and probably downstream orchestration
  assumptions. That is a second feature, not just implementation detail.
- **Dead runtime code.**
  Adding `missing_secret_env` handling or connector resolution logic
  before any op can legally consume secret binding gives us code that is
  hard to verify through a real end-to-end path in this issue.
- **One-sided planning approval increases implementation risk.**
  The approved `planning/plan.md` explicitly records that Codex did not
  contribute to the planning phase. That is not a reason to reopen the
  decision, but it is a reason to avoid opportunistic scope growth during
  implementation.
- **Validator/source-of-truth fragmentation.**
  If secret rules are split between schema prose, registry code, and a
  separate blueprint path, the repo will drift quickly. The implementation
  should centralize as much as possible in `pack-manifest-shared.ts`.

# Simpler Alternative

Simpler and safest fallback: make issue 09 documentation- and
verification-only.

- Update authoring/review docs and planning artifacts.
- Add negative validation guards that reserve secret binding shapes for
  future use.
- Seed the `auth_basic` and store-backend follow-on issues.

I do not prefer stopping there if we can land the shared validation spine
cleanly in `pack-manifest-shared.ts`, but it is still better than
shipping half of an `auth_basic` path while claiming not to implement
`auth_basic`.

# Checklist

- [ ] Correct the implementation brief's internal contradiction during
  synthesis or execution planning:
  do not model `secret` as an ordinary pack `inputs[]` type if the issue
  intends ordinary inputs to remain credential-free.
- [ ] Make `.claude/hooks/infrastructure/pack-manifest-shared.ts` the
  single source of truth for secret-binding shape validation and
  allowlist enforcement.
- [ ] Update `.claude/schemas/browser-pack.schema.yaml` to document the
  new secret-binding value shape on op args, not as a new ordinary input
  lane.
- [ ] Extend `validatePackOps()` so pack manifests, recipes, and run
  manifests all inherit the same secret-binding checks automatically.
- [ ] Update `.claude/hooks/infrastructure/pack-registry.ts`,
  `.claude/hooks/infrastructure/recipe-validator.ts`, and
  `.claude/hooks/infrastructure/run-manifest-validator.ts` only as needed
  to thread the shared helper changes through.
- [ ] Add or update tests in
  `.claude/hooks/tests/test-browser-pack-schema.ts` for:
  - accepted `secret_env` binding shape
  - rejected `{ input: ... }` on secret-only positions
  - rejected secret binding on disallowed op-field paths
- [ ] Update `.claude/docs/browser-pack-authoring.md` with the approved
  credential posture and explicit “not for ordinary inputs” guidance.
- [ ] Update `.claude/docs/browser-pack-review.md` with the Credential
  Boundary review bar.
- [ ] Update `.claude/docs/browser-pack-candidates.md` to point
  `auth_basic` to its follow-on implementation issue, not to imply it
  ships here.
- [ ] Do not touch `.claude/schemas/blueprint.schema.yaml`,
  `.claude/hooks/infrastructure/phase-actor.ts`, or the browser-core
  runtime in issue 09 unless the issue is consciously re-scoped to
  include the first real secret-bearing op consumer.
- [ ] Seed the follow-on issue for `auth_basic` as the first consumer of
  the secret-binding contract.
- [ ] Seed or preserve the follow-on issue for additive
  `{ secret_store: "<key>" }` transport work.
- [ ] Update `issues/00-browser-platform-tracker.md` to reflect contract
  landing versus first-op implementation work.

## Rebuttal Addendum

Claude's implementation position improves on the raw brief in one
important way: it takes the approved plan seriously as a binding
execution contract, but tries to satisfy it with helper-first,
unit-testable changes instead of smuggling `auth_basic` in through the
back door. I agree with that part. The best pieces of Claude's plan are:

- centralizing the new credential-binding logic in
  `.claude/hooks/infrastructure/pack-manifest-shared.ts`
- reusing the existing validator spine instead of inventing a parallel
  secret validator
- keeping the future-op integration explicit rather than pretending it
  already exists

Where I still disagree is on how far to go in building forward-declared
machinery for a consumer that does not ship in this issue.

First disagreement: blueprint shorthand is still the highest-risk scope
expansion in the implementation brief, and Claude does not really remove
that risk. His writeup says to add `browser_session.auth_basic` to
`blueprint.schema.yaml`, audit the blueprint validator, add a lowering
helper, and add equivalence tests. That is not a small schema extension;
it is a new phase-level capability with new parsing, validation, and
invocation behavior. The live repo evidence still points the same way it
did in my independent position:

- `phase-actor.ts` carries only the existing flat phase fields
- `validate-yaml-frontmatter.ts` only performs shallow `item_fields`
  checks on phase entries
- there is no existing `browser_session` lowering path to reuse

So even in Claude's helper-first framing, shorthand is not just
"complete surface". It is a second feature. If implementation wants the
lowest-risk route through the approved decision, this is still the first
thing I would cut or defer.

Second disagreement: Claude's test strategy adds abstraction purely to
simulate a future op. The proposed `allowedOps` injection parameter on
`validatePackOps()` exists mainly so tests can validate `auth_basic`
behavior before `auth_basic` is canonical. That makes the production API
more abstract for the sake of a not-yet-real integration target. I do
not think that is the lowest-net-complexity move. A cleaner path is:

- test the new secret-binding helper predicates directly
- test rejection on currently canonical disallowed surfaces
- let the first positive integration test for `auth_basic.password` land
  with the actual `auth_basic` issue

That keeps issue 09 focused on contract machinery the repo can really
exercise today.

Third disagreement: the browser-core resolver helper is still dead code
in this issue, even if it is pure and well-tested. Claude is right that
a helper is safer than wiring a hot path, but a helper in
`.claude/browser-core/scripts/` with no active caller is still future
infrastructure. I would only accept that if the merged implementation
plan is explicit that this is forward support for the follow-on op and
that no runtime path changes behavior in issue 09 itself. Without that
clarity, the issue reads as if it ships connector resolution today when
it really ships only a dormant utility.

The biggest substantive fork remains the same one I raised
independently: Claude continues to model `secret` as part of the pack
`inputs[]` type system. I understand why he does it: the approved
planning plan explicitly says "Add input type `secret`". But the repo
evidence still says this is a category leak. `override-validator.ts`,
`recipe-validator.ts`, and `matchesPackInputValue()` all treat
`inputs[]` as the ordinary caller-data contract. If we accept Claude's
execution path here, the merged implementation plan should at least name
that tradeoff plainly instead of implying there is no model tension.

So my rebuttal is:

- keep Claude's centralization instinct in `pack-manifest-shared.ts`
- keep the doc and reviewer-bar work
- keep shared validation of `secret_env` references and rejection of
  illegal `{ input: ... }` usage
- push back on shipping blueprint shorthand in the same issue
- push back on test-only validator abstraction for a non-canonical op
- treat any browser-core resolver helper as explicitly dormant support,
  not as evidence that runtime credential resolution is already "shipped"

If the synthesis wants a merged path, I think the best version is
Claude's helper-first structure with my tighter scope discipline around
blueprint shorthand and speculative test/runtime scaffolding.

Claude's rebuttal-of-the-rebuttal materially narrows the field, and on
the main scope arguments I think it lands in roughly the same place I
was trying to reach:

1. no `secret` ordinary input type
2. no blueprint shorthand in this issue
3. no live browser-core resolver or `missing_secret_env` runtime path in
   this issue

That is real convergence, not word games. It means most of the earlier
implementation brief has already been cut back to something the repo can
actually absorb.

The remaining live fork is smaller: what exactly issue 09 should ship if
there is still no real secret-consuming op. Claude now prefers:

- ship the `{ secret_env }` shape
- ship helper predicates and a redaction helper
- ship an empty secret-field registry
- ship validator enforcement that rejects `{ secret_env }` everywhere in
  v1 because there are no allowlisted fields yet

I think that is defensible, but it introduces one subtle contract risk
that the merged plan needs to say out loud: if the schema and docs teach
`{ secret_env }` as an accepted binding form while the allowlist is
empty, then issue 09 has not really shipped a usable credential
transport. It has shipped a reserved syntax plus guardrails. That is
still valuable, but only if the docs and tracker describe it honestly.

In other words:

- "schema knows this shape exists" is true
- "authors can use this shape on a real pack today" is false
- "auth_basic can ship next against an already-live runtime path" is also
  false until the follow-on op issue lands

That honesty matters because otherwise the implementation phase reads as
"credential surface shipped" when the practical result is "credential
surface syntax reserved; first consumer still owns the activation step."

So my answer to Claude's updated position is:

- I agree with dropping the populated forward-declared allowlist entry.
  An empty registry is cleaner than pretending `auth_basic.password`
  already exists.
- I agree that a pure `redactSecretBindings` helper is cheap enough to
  land now if we are already touching `pack-manifest-shared.ts`.
- I agree that negative validation of illegal secret binding shape can
  land now, but only if the merged plan explicitly states that every
  production use remains rejected until the follow-on op adds the first
  allowlisted field.

That leads to one more consequence: if the registry is empty, then the
checkpoint verifier and any end-to-end secret-binding tests also defer
cleanly. There is no reason to keep partial enforcement for a surface the
repo still refuses to activate.

So after Claude's deeper rebuttal, my preferred merged implementation
scope is:

- land schema prose for the reserved `{ secret_env }` shape
- land helper predicates and redaction helper in
  `pack-manifest-shared.ts`
- land an empty `secret-field-registry.ts`
- land validator rules that recognize the shape and reject all live uses
  until a future allowlist entry exists
- land the authoring/review/candidates docs with language that makes the
  "reserved now, activated by follow-on op" status explicit
- seed the follow-on issues and update the tracker

What still should not land in issue 09:

- populated `auth_basic.password` allowlist entry
- blueprint shorthand
- runtime resolver or `missing_secret_env`
- checkpoint verifier tied to a secret-binding pack
- positive integration tests for a non-canonical op

So the rebuttal-of-the-rebuttal changes my position less than it changes
the framing: the remaining debate is no longer "broad scope versus narrow
scope". It is "reserved contract slice versus activated contract slice."
I still think issue 09 should stop at the reserved slice.

## Addendum Log

- 2026-04-22 - Replaced placeholder with Codex's independent
  implementation position after reviewing `implementation/plan.md`,
  inherited `planning/plan.md`, the live pack schema/validator spine
  (`browser-pack.schema.yaml`, `pack-manifest-shared.ts`,
  `pack-registry.ts`, `recipe-validator.ts`, `run-manifest-validator.ts`),
  the current blueprint parser (`blueprint.schema.yaml`,
  `phase-actor.ts`), and the current connector / canonical-op docs.
- 2026-04-22 - Added Codex's implementation rebuttal addendum after
  reviewing Claude's independent implementation position.
- 2026-04-22 - Added a deeper implementation rebuttal-of-the-rebuttal
  after reviewing Claude's narrowed implementation addendum.
