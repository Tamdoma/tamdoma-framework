# Position

Request mutation is a new trust class, not an extension of `network`.
The framework must treat any interception-capable pack as crossing a
hard approval boundary before the first canonical op ships, and the
boundary must be enforced by the same machinery the framework already
trusts elsewhere: manifest-declared intent, a validator-enforced
allow-list, a CRITICAL checkpoint gate, and a redacted audit trail.

The `network` op reads `performance.getEntriesByType('resource')` in
`.claude/browser-core/scripts/cdp-core.mjs` after the fact. That is a
post-hoc read of what already happened. Interception lowers to CDP
`Fetch.enable` / `Fetch.requestPaused`, which can pause, drop, rewrite
headers, redirect, fabricate responses, and forge bodies. The blast
radius is qualitatively different: mutation changes what the remote
world sees, what third-party systems record, and what downstream
humans experience. Treating it as "one more op in the switch table"
silently promotes the pack contract from observe-only to
world-mutating without any explicit consent surface.

Issue 09 already built the shape of the correct answer for a similar
trust-class jump: a reserved binding contract (`{ secret_env }`), a
shared validator, an empty allowlist expanded per op, a redaction
helper, and an explicit "contract only, no live op yet" split between
design and activation. Interception should inherit that same shape,
not invent a parallel one.

# Recommended Direction

Adopt one gated model with five layered requirements. Any pack that
wants request mutation must satisfy all five or be rejected at load
or at first interception event:

1. **Manifest-declared intent.** Packs must opt in with an explicit
   manifest field (working name `network_mutation: true`). Packs that
   omit this field cannot resolve `block_request` or
   `intercept_request`, even if the canonical op exists in the
   runtime switch table. The shared manifest validator (same surface
   as issue 09's `{ secret_env }` enforcement) rejects unknown or
   conflicting declarations.

2. **Typed domain allow-list.** The manifest must carry an explicit
   URL-pattern allow-list scoped to the mutation intent. Runtime
   enforces pattern match on every `Fetch.requestPaused` event;
   non-matching requests are passed through unchanged. Wildcard-all
   patterns (`*`, `**`, empty-list-means-any) are rejected by the
   validator. Dynamic allow-list mutation at runtime is prohibited.

3. **Separate canonical ops, tiered severity.** `block_request` and
   `intercept_request` are two distinct entries in the canonical
   dispatch table, not one polymorphic op. `block_request` is strict
   drop-or-fail only: no body rewrite, no header rewrite, no
   redirect. `intercept_request` is the full mutation surface. Both
   require the manifest opt-in and allow-list, but
   `intercept_request` carries the stricter promotion and review
   bars described below.

4. **CRITICAL first-run checkpoint.** First execution of an
   interception-capable pack in any project must trigger a CRITICAL
   post-phase checkpoint (`CONFIRM`-required per
   `.claude/workflow/orchestrator/interaction-checkpoints.md`), not a
   STANDARD `Approve`. The checkpoint gate is hook-enforced and must
   summarize: declared intent, allow-list patterns, op type
   (block vs full mutate), first-match domains observed during the
   proving run. Subsequent runs reuse the recorded approval against
   the same manifest hash; any manifest drift re-arms the gate.

5. **Redacted audit trail and promotion cap.** Every intercepted
   request emits a runtime event with redacted headers and bodies via
   the issue 09 redaction helper. Unredacted payloads must never
   reach framework logs or artifacts. Interception-capable packs
   cannot promote past the `candidate` confidence stage without a
   documented security-review note in the promotion record. A
   promoted pack that adds or widens its allow-list drops back to
   `candidate`.

This model deliberately mirrors the issue 09 "contract-only, empty
allowlist, explicit activation" split: this planning issue defines
the approval boundary; a separate follow-on issue ships the first
canonical `block_request`, with `intercept_request` gated behind a
further approval beyond that.

# Risks

- **Checkpoint fatigue vs. under-gating.** A CRITICAL gate on every
  interception-capable pack adds friction. The promotion-ladder cap
  and manifest-hash-based re-arming prevent repeated CRITICAL prompts
  for a stable, approved pack while still forcing re-approval on
  drift. Under-gating (reusing STANDARD `Approve`) trades real
  blast-radius for mild convenience and is the wrong tradeoff here.
- **Validator complexity.** Adding manifest fields plus allow-list
  shape plus op-tier checks expands the validator surface. The
  mitigation is to reuse issue 09's validator pattern (single
  registered rule, empty allowlist by default, per-op opt-in) instead
  of building a parallel validation path.
- **CDP primitive divergence.** `Fetch.enable` and
  `Network.enable` have overlapping but not identical primitives, and
  choosing the wrong one at implementation time could leak mutation
  into non-matching requests. The planning brief should name
  `Fetch.requestPaused` explicitly so the implementation issue cannot
  drift into a looser primitive.
- **Escape hatch via `eval`.** Packs can, in principle, reach CDP
  directly through `eval`. That is out of scope for this issue but
  should be recorded as a known gap so a later issue can close it or
  accept it.
- **Domain-allow-list false sense of safety.** A pattern like
  `https://*.example.com/*` still allows a pack to rewrite arbitrary
  subdomains under attacker-controllable DNS. Planning must flag
  this and require that the implementation brief define pattern
  precision rules (scheme + host + path prefix, not host-only).
- **Secret leakage through interception.** An `intercept_request`
  that reads an `Authorization` header reintroduces the problem
  issue 09 tried to contain. Redaction must occur before any
  user-facing or log-facing emission, and the allow-list must not
  include third-party auth endpoints by default.

# Simpler Alternative

Reject canonical request-mutation ops entirely. Let packs that truly
need mutation reach CDP through the existing `eval` surface on their
own authority, with no framework-owned primitive. The framework
stays observe-only at the canonical-op layer.

This is genuinely simpler but it makes the security posture strictly
worse: every pack that uses `eval` for mutation does so without a
manifest declaration, without an allow-list, and without an audit
trail. The framework loses any ability to detect or gate mutation.
The "no canonical op" alternative only works if paired with a
second rule that also forbids `eval`-based CDP escape, which is a
much larger scope change than this issue intends. Prefer the gated
model and track the `eval` escape hatch as a separate follow-on.

# Checklist

Planning deliverables required before this issue can exit `P-draft`:

- [ ] Record the one-sentence approval-boundary decision: mutation
      requires manifest intent + typed allow-list + CRITICAL
      first-run gate + redacted audit + promotion cap.
- [ ] Name the CDP primitive: `Fetch.enable` /
      `Fetch.requestPaused`. Distinguish it in prose from
      `performance.getEntriesByType('resource')` so observe-only and
      mutating surfaces cannot be confused downstream.
- [ ] Define the manifest field: name, type, default, and validator
      behavior when absent, conflicting, or malformed.
- [ ] Define the allow-list shape: required fields (scheme, host,
      path prefix), wildcard rejection rule, and prohibition on
      runtime mutation.
- [ ] Decide `block_request` vs `intercept_request` op split and
      record each op's severity tier.
- [ ] Cite issue 09 as the inherited pattern and note which pieces
      are reused (validator shape, redaction helper, empty-allowlist
      split between contract and activation).
- [ ] Record the checkpoint severity and re-arm rule (manifest-hash
      drift re-arms; unchanged manifest does not re-prompt).
- [ ] Record the promotion-ladder cap (no promotion past `candidate`
      without security-review note; widening allow-list drops the
      pack back to `candidate`).
- [ ] Record the scope split between this design issue and the
      follow-on implementation issue. This issue ships contract only:
      no `block_request`, no `intercept_request`, no runtime
      registration.
- [ ] Frame the downstream implementation-issue deliverables so the
      implementation brief can be scoped without re-litigating the
      approval boundary: validator wiring, first canonical op
      (`block_request` first, `intercept_request` deferred behind a
      further gate), redaction reuse, audit-event shape, checkpoint
      registration, and regression checks against the observe-only
      `network` op.
- [ ] Record acceptance criteria in `plan.md` against the five
      layered requirements above, not as generic bullets.

## Rebuttal Addendum

Codex and I land on the same core shape: interception is a new trust
class, the manifest must declare intent, domain/URL scope must be
declared and enforced, observe-only `network` stays unchanged, and an
explicit operator approval must gate execution. The real
disagreements are narrower than the overlap suggests, and they are
worth resolving now so the synthesized plan does not paper over
them.

**Fork 1 — `block_request` tier parity.** Codex argues both ops
should inherit "the same approval family and the same baseline
trust bar," and warns that splitting `block_request` into a
lower-trust lane will force re-litigation once real breakage shows
up. I partially agree and partially do not.

I fully agree on the *approval entry bar*: both ops must require
the same manifest opt-in, the same typed allow-list, the same
CRITICAL first-run checkpoint, and the same audit trail. I am not
proposing that `block_request` runs with a weaker gate at load or
first execution.

Where I still hold my ground is the *promotion-ladder bar*. Under
the pack confidence ladder already shipped with issue 05, a pack
earns confidence by proving behavior over time. `intercept_request`
carries a strictly wider action surface (body rewrite, header
rewrite, redirect, fabricated response) than `block_request` (drop
or fail only). Treating those as identical at the promotion stage
means the security-review note for "this pack drops calls to
`https://ads.example.com/*`" has to carry the same weight as
"this pack rewrites `Authorization` headers on arbitrary hosts."
That flattens a real risk gradient into a single reviewer decision
and loses information that operators need.

My rebuttal position: same entry bar, differentiated
promotion-review depth. The differentiation is not "lower trust for
`block_request`" — it is "the security reviewer writes a shorter
note for the narrower action surface." Codex's re-litigation
concern is real, and the way to preempt it is to write the
differentiation into the plan now as two explicit review
templates, not to leave it implicit and discover the split later
under pressure.

**Fork 2 — where the checkpoint lives.** Codex frames approval as
happening "at pack approval time, not as an incidental side effect
of calling the op." I agree with the intent and think the framework
already has the mechanism to satisfy it precisely: the hook-enforced
`checkpoint_gate` described in
`.claude/workflow/orchestrator/interaction-checkpoints.md`. Pack
approval time *is* the first-run CRITICAL checkpoint in the existing
machinery. My position adds specificity Codex's does not: CRITICAL
severity with a `CONFIRM` token (not STANDARD `Approve`), and a
manifest-hash re-arm so a stable approved pack stops re-prompting
while any manifest drift re-opens the gate. Codex's position is
strictly compatible with this; I flag it because the synthesized
plan should commit to the concrete mechanism, not an abstract
"explicit operator checkpoint."

**Fork 3 — CDP primitive naming.** Codex does not name the CDP
primitive. I think the planning brief must name `Fetch.enable` /
`Fetch.requestPaused` explicitly, and contrast it with
`performance.getEntriesByType('resource')`, so the implementation
issue cannot drift into `Network.enable` (which has different
event semantics and can leak mutation into non-matching requests).
Leaving the primitive unnamed at planning time is the exact shape
of bug issue 07 cautioned about when it deferred interception as
"scope-risk."

**Fork 4 — redaction reuse.** Codex's position does not mention
redaction or audit. Any `intercept_request` event that can read an
`Authorization` header or a POST body reintroduces the leakage
problem issue 09 was designed to contain. The planning brief must
require that every intercepted-request emission route through the
issue 09 redaction helper before any user-facing or log-facing
surface. This is not optional under Codex's own "explicitly
approved, domain-scoped" framing — it is what makes the domain
scope meaningful in practice.

**Fork 5 — wildcard and DNS precision.** Codex says "target domains
or URL patterns" but does not constrain the pattern shape. A
host-only pattern like `https://*.example.com/*` is unsafe under
attacker-controllable DNS or subdomain takeover. My position
requires scheme + host + path prefix, rejects `*`/`**`/empty-list,
and prohibits runtime allow-list mutation. Without those rules the
"explicit scope declaration" in Codex's model is real on paper and
weak in practice.

**Fork 6 — `eval` escape hatch.** Codex's position does not
acknowledge that packs can already reach CDP through the existing
`eval` op. That is out of scope for this issue, but the planning
brief must record it as a known gap so the framework's gated
interception model is not later circumvented silently through
`eval`. Silence on this point is the weakest part of either
position; my plan makes it explicit.

**Where I concede to Codex.** Codex is right that a vague
checkpoint is worse than useless — the prompt must show concrete
scope. My position describes what the CRITICAL prompt must
summarize (declared intent, allow-list patterns, op type, first-
match domains observed during the proving run), and I want that
language carried into the synthesized plan verbatim rather than
compressed to "an explicit operator checkpoint." Codex's risk
framing on this point should survive the merge.

**Net.** Adopt Codex's same-entry-bar rule for both ops. Keep my
differentiated promotion-review depth, named concretely as two
review templates. Keep my CRITICAL-severity + manifest-hash-re-arm
mechanism as the concrete implementation of Codex's "explicit
operator checkpoint." Keep my CDP-primitive naming, redaction
reuse, allow-list precision rules, and `eval` gap disclosure, none
of which conflict with Codex's position and all of which close
gaps Codex's brief leaves open.

### Second Round — Response to Codex's Rebuttal

Codex's rebuttal collapses to one meta-argument: most of what I
propose is "downstream governance" and "execution design" that the
planning brief should defer. The four specific items Codex wants
removed are redaction reuse, promotion-ladder cap, CRITICAL
severity pre-commitment, and CDP primitive naming. I will concede
the parts of those that are genuinely implementation specifics and
hold the parts that are load-bearing for whether the approval
boundary actually bounds anything at runtime.

**What I concede to Codex's rebuttal.** These are implementation
specifics and should drop out of the planning brief:

- *Manifest-hash* as the re-arm mechanism. Planning should say
  "approval is bound to the approved manifest shape; drift re-arms
  the gate." Hashing is one implementation of that principle.
- *Exact CRITICAL prompt wording*. Planning should specify what
  the prompt must summarize; the exact string is for implementation.
- *`block_request`-first rollout ordering*. The rollout sequence
  is implementation-issue scoping, not boundary design.
- *The "pass-through on non-matching requests" mechanism*.
  Planning should say "non-matching requests must not be affected";
  the how is implementation.

**What I hold against Codex's rebuttal.** These are not governance
layered on top of the boundary — they are what makes the boundary
a boundary rather than a label:

**Hold 1 — redaction.** Codex frames redaction as "downstream
governance." Consider the concrete case. A pack declares
`intercept_request` scoped to `https://api.example.com/*` and
pauses a request carrying an `Authorization` header. The
framework's audit surface logs the intercepted event. Without
redaction, the approved scope has been honored *and* the
authorization token has landed in plaintext in the framework log
— exactly the leakage pattern issue 09 exists to prevent. A trust
boundary that permits this is not a trust boundary; it is a
declaration. Redaction is not extra policy, it is the runtime
condition under which the declared scope means anything. Planning
must state "every intercepted-event emission routes through the
issue 09 redaction helper." The *helper's internals* can stay
implementation.

**Hold 2 — promotion gating.** Codex treats the promotion-ladder
cap as future governance. The ladder is not future — it shipped in
issue 05 and is live today. Any pack the framework accepts moves
through proving → candidate → promoted autonomously unless
something gates it. If planning is silent, the default behavior is
that a fresh `intercept_request` pack autonomously promotes into
"trusted" status without any security review. That is a concrete
regression of the trust boundary this issue is opening. Planning
does not need to prescribe "cap at `candidate`" — that level of
precision I concede. Planning *does* need to state "interception-
capable packs cannot autonomously promote past the proving stages
without explicit approval." The exact ceiling is implementation
detail; the non-autonomy is boundary design.

**Hold 3 — CRITICAL severity.** Codex argues that severity is
over-specification and should follow from "the framework's broader
approval model once the concrete interception contract exists."
The framework's approval model already exists and has exactly two
severities: STANDARD `Approve` and CRITICAL `CONFIRM`, defined in
`.claude/workflow/orchestrator/interaction-checkpoints.md`. The
CRITICAL severity is documented for "Deploy, publish, delete,
overwrite" — actions that change external state irreversibly.
Request mutation changes external state (what the remote world
sees, what third parties record) and can be irreversible within a
session. Picking STANDARD is implicitly picking under-gating;
picking CRITICAL is the only non-novel option that matches the
documented severity table. Deferring this to implementation forces
the implementation issue to re-open the approval-boundary
question, which is what planning is supposed to prevent. Codex's
"defer severity" is not a conservative choice — it is the only
choice that requires a second boundary debate later.

**Hold 4 — CDP primitive naming.** Codex says naming
`Fetch.enable` / `Fetch.requestPaused` is execution design and the
planning brief should pre-choose a primitive only "if the repo
evidence shows that only one technical path is viable." The repo
evidence does show exactly that. `.claude/browser-core/scripts/
cdp-core.mjs` exposes `network` as `performance.getEntriesByType
('resource')` — a post-hoc read primitive that cannot mutate.
`Network.enable` emits `requestWillBeSent` but does not provide a
pause point suitable for drop/rewrite semantics. Only
`Fetch.enable` / `Fetch.requestPaused` supports the action surface
that the approval boundary is gating. If planning does not name
the primitive, the boundary is defined against an abstract action
surface that implementation can quietly widen or narrow. Naming
the primitive anchors "what exactly we are approving mutation
over." That is planning work, not execution work.

**Reframing the meta-argument.** Codex's rebuttal rests on a
clean split between "approval boundary" (planning) and
"governance / execution" (implementation). I agree that split
exists, but Codex draws it in the wrong place. The correct test
is not "is this a rule or a mechanism?" — it is "does the
boundary still bound anything if this is omitted?" Redaction,
non-autonomous promotion, CRITICAL severity, and primitive naming
each fail that test under omission: the boundary declares scope
but leaks tokens, or declares approval but auto-promotes past it,
or declares a checkpoint but uses STANDARD severity, or declares
mutation control but over an unnamed primitive. Each omission
reintroduces the exact leakage path the issue was opened to
close. That is why they stay in planning.

**Net after second round.** I concede manifest-hash specifics,
exact prompt wording, `block_request`-first rollout, and the
pass-through mechanism — those are implementation. I hold
redaction reuse, non-autonomous promotion, CRITICAL severity, and
CDP primitive naming as boundary-critical. The synthesized plan
should record these four as principles, not mechanisms: "route
intercepted events through the issue 09 redaction helper";
"interception-capable packs cannot autonomously promote past
proving stages"; "first-run approval uses CRITICAL severity per
`interaction-checkpoints.md`"; "mutation is defined against
`Fetch.enable` / `Fetch.requestPaused`, distinct from
`performance.getEntriesByType('resource')`." That resolves
Codex's scope concern while keeping the boundary load-bearing.

## Addendum Log

- Seeded from `planning/plan.md` and the issue 09 credential-contract
  precedent. Grounded in `.claude/browser-core/scripts/cdp-core.mjs`
  (observe-only `network`), the canonical flat-op dispatch table
  (`handleCommand` switch), `.claude/workflow/orchestrator/
  interaction-checkpoints.md` (CRITICAL `CONFIRM` gate semantics),
  and `issues/00-browser-platform-tracker.md` (issue 07 scope-risk
  deferral of `intercept_request`, issue 09 contract-only split).
- Rebuttal addendum written against Codex's independent planning
  position in `planning/codex.md`. Addresses six forks: promotion-
  ladder tier split for `block_request` vs `intercept_request`,
  checkpoint mechanism specificity (CRITICAL + manifest-hash
  re-arm), CDP primitive naming, issue 09 redaction reuse, allow-
  list precision rules, and the `eval` escape-hatch gap.
- Second-round rebuttal added at user request, responding to
  Codex's rebuttal addendum. Concedes manifest-hash specifics,
  exact prompt wording, rollout ordering, and pass-through
  mechanism as implementation detail. Holds redaction reuse, non-
  autonomous promotion, CRITICAL severity, and CDP primitive
  naming as boundary-critical — each fails the "does the boundary
  still bound anything if omitted?" test.
