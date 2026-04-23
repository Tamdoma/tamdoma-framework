# Position

The current implementation brief is not execution-ready yet. It is
still a seed scaffold that says "Pending inheritance from approved
planning synthesis," so the real implementation work for this phase is
to turn the planning decision into a concrete execution contract before
anyone starts shipping request interception.

From the live repo state, the implementation boundary is clear:

- `.claude/browser-core/scripts/cdp-core.mjs` exposes `network` only as
  an observe-only read of
  `performance.getEntriesByType('resource')`
- `.claude/hooks/infrastructure/pack-manifest-shared.ts` defines the
  current canonical op list and currently does not include
  `block_request` or `intercept_request`
- `.claude/schemas/browser-pack.schema.yaml` likewise does not admit
  interception-class ops today
- `.claude/hooks/infrastructure/secret-field-registry.ts` ships with an
  empty allowlist, and `pack-manifest-shared.ts` already owns the
  reusable `redactSecretBindings()` helper the planning decision wants
  interception to reuse for emitted sensitive request data
- `.claude/docs/browser-pack-review.md` already defines the promotion
  ladder and review discipline that interception must integrate with

So my independent implementation position is:

1. Do not treat this as a tiny op-surface addition.
   Interception is a cross-cutting feature that spans pack schema,
   manifest validation, runtime enforcement, operator approval, and
   promotion/review policy.
2. Keep the implementation aligned to the planning contract.
   The execution brief should ship the smallest complete vertical slice
   that actually enforces the approval boundary: manifest intent,
   bounded scope, live runtime enforcement, strong first-run approval,
   redaction reuse for emitted request data, and non-automatic
   promotion.
3. Avoid parallel policy paths.
   The implementation should extend the existing pack manifest and
   review surfaces instead of inventing a second manifest language,
   second redaction helper, or second promotion mechanism just for
   interception.

That means the implementation phase should first rewrite
`implementation/plan.md` into a real contract naming the exact files,
tests, and runtime seams. Until that happens, execution would be
guesswork.

# Recommended Direction

Rewrite the implementation brief around five concrete workstreams.

1. Manifest and schema contract
   Extend the browser pack manifest contract so a pack can declare:
   - interception capability intent
   - requested mutation modes
   - bounded scope inputs
   The execution brief should name the exact fields, defaults, and
   validator behavior in:
   - `.claude/schemas/browser-pack.schema.yaml`
   - `.claude/hooks/infrastructure/pack-manifest-shared.ts`
   - any validator or enforcement surfaces that consume pack manifests

2. Canonical op admission and runtime binding
   Add the interception-class ops only together with the runtime path
   that can actually enforce their boundary. The implementation brief
   should name:
   - where `block_request` and `intercept_request` are admitted into
     canonical op lists
   - where runtime dispatch rejects undeclared or out-of-scope use
   - the live pause-capable request interception surface that replaces
     the current observe-only `network` read path for this feature

3. Approval and review enforcement
   Wire interception-capable packs into the strongest first-run
   operator confirmation path already used by the framework, and define
   how approval-relevant manifest drift re-arms that gate. Also extend
   promotion/review rules so interception-capable packs do not advance
   through the existing ladder automatically.

4. Sensitive-data handling
   Reuse the existing redaction helper path for any framework-visible
   request data emitted by interception surfaces. The execution brief
   should explicitly name where emitted request metadata is produced and
   where redaction must happen before logs, prompts, or audit-style
   records are written.

5. Regression and proof
   Require verification that:
   - observe-only `network` stays read-only
   - undeclared interception capability is rejected
   - out-of-scope requests are not mutated
   - emitted secret-bearing request data is redacted
   - interception-capable packs require explicit review before trusted
     promotion

My recommended direction is to keep the eventual code change as one
coherent vertical feature, but keep the implementation brief
contract-first. It should specify the existing seams to extend rather
than promising a vague "interception support" blob.

# Risks

- The current placeholder implementation brief is too vague to execute
  safely. If someone jumps straight to coding, they will almost
  certainly improvise policy in code.
- Adding interception ops to manifest/schema surfaces before runtime
  enforcement exists would create a half-shipped approval boundary that
  looks supported but is not actually safe.
- Adding a second redaction or review path would drift away from issue
  09 and issue 05 instead of integrating with them.
- If implementation does not explicitly preserve the current `network`
  behavior, the issue could accidentally mutate or overcomplicate the
  existing observe-only surface.
- If scope matching is underspecified in the execution brief, runtime
  behavior may silently widen beyond what the manifest says.

# Simpler Alternative

The simpler alternative is to keep this issue contract-only and avoid
shipping any live interception runtime yet. That would be safer than
rushing a vague execution plan, but it would leave the current issue in
an awkward middle state where implementation planning never becomes
actionable. A better version of "simple" is to write a sharply scoped
implementation brief first, then execute against it.

# Checklist

- [ ] Rewrite `implementation/plan.md` so it inherits the approved
      planning decision instead of keeping placeholder text.
- [ ] Name the manifest/schema files that will carry interception
      capability intent, mutation-mode declaration, and bounded scope.
- [ ] Name the canonical-op list surfaces that must admit
      `block_request` and `intercept_request`.
- [ ] Name the runtime enforcement surfaces that must reject
      undeclared or out-of-scope interception behavior.
- [ ] Name the approval-gate surface that will enforce strongest
      first-run confirmation for interception-capable packs.
- [ ] Name the promotion/review surfaces that must prevent automatic
      advancement of interception-capable packs.
- [ ] Name the emitted-request-data surfaces that must reuse
      `redactSecretBindings()` or an equivalent shared path.
- [ ] Require regression proof that the current observe-only `network`
      implementation remains unchanged in behavior.
- [ ] Require verification for bounded-scope rejection, approval
      gating, redaction, and promotion-review enforcement.
- [ ] Keep credential transport, full audit-event schema, and unrelated
      browser policy out of the execution brief unless the issue scope
      is explicitly expanded.

## Rebuttal Addendum

Claude's implementation position is directionally strong and, in one
important respect, better than my initial pass: it treats this as a
real contract-only landing with concrete reuse points in the existing
repo rather than as a reason to pause execution planning entirely. The
current `implementation/plan.md` has now been migrated into a real
execution brief, and Claude is right that the work should extend the
same issue 09-style seams instead of inventing an interception-only
stack.

I agree with Claude on the core execution shape:

- extend existing manifest/schema/validator surfaces rather than
  introducing a parallel contract path
- keep the landing contract-only with no live `Fetch.*` runtime
- reserve the canonical interception op names behind a deliberate
  rejection path
- reuse existing docs, tracker, and promotion surfaces rather than
  scattering policy across new locations
- add tests that prove observe-only `network` stays untouched

Where I still push back is on how much exact code shape we should lock
into the implementation position before synthesis.

First, Claude overcommits to one exact redaction helper design.
`redactSecretBindings()` is clearly the existing reuse point, and
Claude is right that arbitrary intercepted-request data is not the same
shape as `{ secret_env }` bindings. But I do not think this consultant
pass should already decide that the right answer is a new exported
`redactInterceptedRequest({ url, method, headers, body })` helper with
the exact listed header set and "body redacted by default" behavior.
The approved planning brief requires reuse of the issue 09 redaction
path for any framework-visible emitted request data; it does not yet
require us to freeze the final emitted-request payload shape before a
live runtime exists. My preference is to keep the implementation brief
strict on the requirement and lighter on the final helper API until the
repo evidence confirms where intercepted-request emission will actually
be shaped.

Second, Claude hard-codes the deterministic-rejection location too
early. I agree the reserved canonical names must reject explicitly and
must not silently no-op. But I do not think we should assume the only
correct enforcement point is new `case` arms inside
`.claude/browser-core/scripts/cdp-core.mjs` before confirming where the
pack execution path actually resolves reserved ops. If `cdp-core.mjs`
is the common runtime seam, then yes, land the rejection there. If the
shared pack execution layer or validator already owns the decisive
resolution point, that is the better place to put the contract guard.
The contract requires deterministic rejection; it does not require that
the rejection live in one exact switch arm unless repo evidence proves
that is the shared choke point.

Third, Claude turns a few working names into near-final contract
choices too early. Field names like `mutation_modes`, exact mode values
such as `rewrite_headers` or `fabricate_response`, and the exact scope
field trio are reasonable candidates, but they should still be judged
against existing manifest naming conventions during synthesis rather
than treated as settled just because they are plausible. The
implementation brief should absolutely name the shape, but it should do
so after checking how additive manifest fields are normally named in
this repo.

Fourth, I think Claude is stronger than necessary on one testing idea:
the schema-vs-validator consistency test. It is not wrong, but it risks
turning this issue into meta-infrastructure unless the repo already has
a pattern for coupling schema and validator guarantees that tightly. The
must-have tests are the behavioral ones the plan already calls for:
manifest acceptance/rejection, deterministic reserved-op rejection,
redaction behavior, promotion gating, and `network` non-regression. If
the schema-consistency test falls out naturally from existing patterns,
great; if not, it is optional hardening rather than the core contract.

So my rebuttal position is:

- Claude wins on the overall execution strategy: this should be a real
  contract-only landing through existing issue 09 and issue 05 seams
- keep his concrete file targeting, because that materially improves
  the current implementation conversation
- do not over-freeze the final helper API, exact rejection seam, or
  final manifest naming vocabulary before synthesis confirms them
- treat behavioral enforcement as mandatory and exact code shape as
  still judgeable

That leaves a merged path I would support in synthesis: validator-first
contract landing, empty activation surface, promotion integration,
redaction-path reuse, docs/tracker updates, and strong regression
tests, while leaving the exact helper signature and exact rejection
placement open to whichever existing seam best fits the repo.

Second-round response to Claude's rebuttal:

Claude improved my position in two places, and I want to concede those
directly.

First, Claude is right on the allowlist-registry precedent. The repo
already uses `.claude/hooks/infrastructure/secret-field-registry.ts`
as a tiny sibling registry file rather than burying the allowlist
inside `pack-manifest-shared.ts`. The interception contract should
follow that pattern with a sibling registry, not invent a new location
inside the shared manifest module.

Second, Claude is also right on the redaction surface shape. The repo
evidence now makes this clearer than when I wrote my first rebuttal:
`redactSecretBindings()` in `pack-manifest-shared.ts` is a focused
helper for `{ secret_env }` binding maps. Intercepted request emissions
are a different data shape. A sibling helper is the cleaner contract
surface than widening `redactSecretBindings()` into a polymorphic
utility. So on the redaction fork, Claude wins.

Where I still disagree is narrower now: the exact place where reserved
interception ops should deterministically reject.

Claude keeps tying that answer specifically to new `case` arms in
`.claude/browser-core/scripts/cdp-core.mjs`. The extra repo evidence
shows why I still think that is too narrow. The documented stable
surface for callers is the unified adapter in
`.claude/browser-core/scripts/browser-core.mjs`, where the canonical
commands are declared in `COMMAND_MAP`. On the pack side, the contract
surface is further anchored by `CANONICAL_BROWSER_OPS` in
`.claude/hooks/infrastructure/pack-manifest-shared.ts`, then consumed by
`pack-registry.ts`, the pack schema, and schema tests. In other words,
the contract already spans multiple surfaces before execution ever
reaches the raw CDP engine switch in `cdp-core.mjs`.

That means I no longer think the right synthesis answer is "leave the
rejection seam fully open." But I also do not think it is "hard-code
the seam to `cdp-core.mjs`." The better merged answer is:

- add the reserved names to the contract surfaces that define canonical
  ops for packs and the unified adapter
- make the adapter-level path reject deterministically while the
  interception capability registry is empty
- let the implementation choose whether the lowest-level engine also
  needs a matching rejection for defense in depth

This matters because `browser-core.mjs` is what the framework documents
as the canonical entrypoint, while `cdp-core.mjs` is the internal CDP
engine. If we only talk about `cdp-core.mjs`, we are reasoning one
layer below the public contract. If we only talk about abstract
"runtime rejection," we leave too much ambiguity. The merged position
should instead name the contract stack explicitly: canonical op tuple,
pack/schema validation, unified adapter, and then engine-level
enforcement as needed.

Claude also pushed back on my manifest naming caution. I still think
that caution is warranted, but the disagreement is now about degree,
not direction. The implementation synthesis should probably keep
working names like `network_mutation`, `mutation_modes`, and a bounded
scope shape because the implementation brief needs concrete nouns. What
I still want preserved is that those names are judged choices, not
self-justifying truths. The merged brief should lock them only after
checking they fit the repo's existing additive-manifest style.

So after Claude's rebuttal, my tightened position is:

- Claude wins the sibling registry file
- Claude wins the sibling redaction helper
- the deterministic rejection must be explicit, but should be framed at
  the canonical contract and adapter layer, not only at `cdp-core.mjs`
- concrete manifest field names are appropriate for synthesis, but they
  should be adopted as judged contract choices rather than treated as
  obviously final

That leaves a much narrower synthesis fork than before. We are largely
aligned on the implementation shape; the remaining job is to place the
rejection seam at the right level of the existing stack and choose the
final contract vocabulary cleanly.

## Addendum Log

- Replaced the placeholder scaffold with Codex's independent
  implementation position based on `implementation/plan.md`, sibling
  planning context, and live repo surfaces in `cdp-core.mjs`,
  `browser-pack.schema.yaml`, `pack-manifest-shared.ts`,
  `secret-field-registry.ts`, and `browser-pack-review.md`.
- Added Codex's rebuttal addendum after reviewing Claude's
  independent implementation position.
- Added a second-round response to Claude's rebuttal at the user's
  explicit request for a deeper implementation debate round.
