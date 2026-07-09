# Position

This leaf is a contract-publication task whose only real hazards are drift and duplication — and since the Lens series leaf 01s merged, the drift surface has shrunk to a single value. The serving preconditions are settled and published upstream: `partners.mockup_host` carries the lowercased, portless partner hostname; Cloudflare delivers the request to the Mockups Worker with that hostname preserved; the object exists in R2 at `<partner-id>/<client-slug>/<path>`; and any prior host-cache miss has aged out of the Worker's 30-second in-isolate cache — with domain allowlist rows and review links explicitly named as non-preconditions (`tamdoma-lens/docs/operations.md`, Framework Mockup Push Contract, cross-repo grounding confirmed this pass). Only the 404-class strings remain pending the Lens series leaf 02p.

What the guide lacks is not knowledge but a *home* for it — the entire serving story is still one clause inside the upload-mirroring paragraph (`integrations/lens/README.md:129`, confirmed live this pass), and `ensure-domain` is still documented without naming what registration gates (`integrations/lens/README.md:120`, confirmed live this pass). The incident's diagnostic dead-ends (domain registration? review link? serving toggle?) map one-to-one to sentences the subsection must contain.

# Recommended Direction

Ship the subsection now with exactly one pending-confirmation marker — the frozen 404-class strings, naming Lens series leaf 02p as their source. The earlier hold-vs-ship tension is now mostly dissolved: the preconditions and propagation bound are settled fact, and publishing a four-fact contract with one visibly-pending table beats an empty guide during the very window the incident is live.

Structure it as the brief recommends, with these emphases:

- Four preconditions stated positively, worded to match the settled upstream contract in `tamdoma-lens/docs/operations.md` — cross-referenced, not restated verbatim, so the guide names the operator-checkable form of each fact (promoted host via `refresh-mockup-host` reporting `promoted: true` per `integrations/lens/README.md:119`; DNS-only CNAME routing; upload verified by the mirror's own re-list check per `integrations/lens/README.md:129`) rather than duplicating service-internal prose.
- The decoupling sentence carries equal weight to the subsection itself: `README.md:120` is where the misread was born, so the pointer line on the `ensure-domain` bullet ("registration gates review-link start URLs and widget origins, not static serving") is the highest-leverage single sentence in the leaf.
- The 30-second propagation bound stated as a fault threshold — "longer than 30s after preconditions hold is a fault, not propagation" — and anchored to the promoted state, not to upload completion.
- A three-row 404 table (class → meaning → operator action) whose class strings are quoted as the Worker's contract and marked pending leaf 02p; the *connector's* reporting of those classes is delegated to sibling leaf 02 (halt vocabulary). That split keeps this guide aligned with the two-tier liveness contract the connector already publishes — a root 404 proves reachability, never Worker identity; only a served known-content path proves identity (`.claude/skills/dev-lens-connector/SKILL.md:129`, `publish.md` Step 5) — and prevents the guide and the halt inventory from developing the duplication-drift the parent incident's self-contradiction came from (parent seed, brief Decision Framing).

# Risks

- 404-class wording drift: if Lens leaf 02p lands different class strings, a merged guide with stale strings is worse than none. Mitigation: the single pending-confirmation marker names its source leaf, and the check pass before merge resolves or re-verifies it. This is now the *only* cross-repo pending value — the preconditions no longer carry this risk.
- Duplication creep in two directions: restating upload-side rules already in the same README (key shape, caps, mirror semantics), or restating `tamdoma-lens/docs/operations.md` service internals. The subsection must reference both, stating only the operator-facing checkable form of each precondition.
- Over-promising immediacy: "serves immediately" is only true after promotion; anchoring the 30s bound to upload completion instead of the promoted state would make every pre-promotion publish read as a fault.
- Table sourcing ambiguity: quoting the `X-Lens-Mockups-Miss` header values before they are frozen could read as settled contract. The pending marker must sit on the class strings themselves, not just in a footnote.

# Simpler Alternative

Amend the existing serving sentence in place (one paragraph, no subsection, no table). Cheaper, but it buries the 404 semantics — the incident's costliest gap — in prose, and the acceptance line "diagnosable from the guide's 404-class table" is precisely what a table satisfies. Weaker now than when the preconditions were pending: with four settled facts plus a bound plus a table, the content has outgrown a single paragraph. Reject.

# Checklist

- [ ] Subsection drafted with: four settled preconditions (operator-checkable form, matching `tamdoma-lens/docs/operations.md` wording without restating it), decoupling sentence, 30s bound as fault threshold anchored to the promoted state, three-row 404 table (class → meaning → operator action).
- [ ] Pointer line on the `ensure-domain` bullet (`integrations/lens/README.md:120`) naming what registration gates.
- [ ] Exactly one pending-confirmation marker: the 404-class strings, naming Lens series leaf 02p; resolved if that leaf has landed by execution.
- [ ] No restatement of upload-side rules, key shapes, lifecycle steps, or lens-repo service internals — references only.
- [ ] Guide-wide grep for other serving claims; align or remove contradictions with the new subsection.
- [ ] Render check; vocabulary consistency (`mockup_host`, `client_slug`, mirror, prune, promoted).

## Rebuttal Addendum

Codex's independent position and mine converge on every structural decision: one "Serving contract" subsection under Publishing Mockups plus one `ensure-domain` pointer, four positively-stated preconditions, the explicit non-precondition sentence, the 30s bound as a fault threshold, and a diagnostic table whose class strings stay visibly pending. No fork requires synthesis to choose between us on shape. Three points of response:

- **Codex's strongest contribution is evidence I under-weighted: the pending status is not cosmetic.** The checked-out Worker returns the identical `Not found` body at all three miss points, so today there are *no* differentiated classes to quote (`tamdoma-lens/workers/mockups/src/index.ts:158-165`, confirmed this pass), and the Lens `differentiate-serving-404s` leaf sits at `P-synth` (`tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`, confirmed this pass). My position framed the pending marker as "quoting the Worker's contract before it freezes"; Codex is more precise — the guide would be quoting a contract that does not exist yet even in code. The table must therefore lead with the *stable meanings and operator actions* (host/routing miss, path-shape miss, object miss — these three miss points are structural in the serve chain and will survive any string choice) and treat the class/header strings as the pending cell, not the whole table. I adopt that framing; it also answers Codex's own risk that a "pending-only" table fails acceptance.
- **One refinement to Codex's merge-time item:** its checklist re-checks "the Lens Worker/docs state" before merge. That check should be a fresh read of the Lens series lifecycle state and the merged Worker source at merge time, not a reliance on today's `P-synth` snapshot — the sibling series is actively moving (its leaf 01s merged mid-planning here) and a stale snapshot in either direction (assuming pending when frozen, or frozen when still pending) recreates the drift class this issue exists to remove.
- **Codex's non-precondition nuance is worth keeping verbatim:** the prose must not make domain registration and review links sound obsolete — they gate review/widget flows (`integrations/lens/README.md:120-121`). My decoupling sentence stated what registration does *not* gate; Codex's version also states what it *does* gate, which is the form that actually kills the incident's misread without seeding a new one.

Codex's simpler alternative (ship preconditions now, table later) matches my rejection reasoning and its own — no disagreement to resolve there.

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate):**

- **I accept Codex's immediacy tightening, and it lands on the brief, not just on me.** Codex objects to "verified uploads serve immediately otherwise" unless scoped to *all four* preconditions. It is right, and stronger than my own round-1 self-correction: I anchored the bound to the promoted state, but the settled contract makes serving conditional on four independent facts — promotion alone does not clear a lingering host-cache miss or a routing gap (`tamdoma-lens/docs/operations.md`, Framework Mockup Push Contract: "Serving from the advertised mockup base URL requires four independent facts"). The phrase Codex targets is the brief's own wording (`planning/plan.md:58`), so synthesis must repair it there, not only in consultant prose: state the bound as "once all four preconditions hold, any residual delay is bounded by the 30s host cache; longer is a fault."
- **I accept Codex's reframing of the pending constraint** — "exactly one unresolved cross-repo value" (the frozen 404 class/header strings) rather than "exactly one pending marker," with per-cell pending markers permitted for readability. One condition carries over from my round 1: every pending cell must name its source (`differentiate-serving-404s` in the Lens `mockup-serving-contract` series) so merge-time resolution is mechanical, not archaeological.
- **No forks remain.** Both independent positions and both rebuttals now converge on structure, scope, pending handling, the decoupling sentence's both-directions form, and the immediacy scoping. Synthesis has two concrete repairs to fold into the brief (the `plan.md:58` immediacy wording; the meanings-first table framing) and no decision requiring the operator.

## Addendum Log

- 2026-07-08: Initial independent planning position written from the materialized brief and live-surface grounding pass.
- 2026-07-09: Position strengthened after the brief's 2026-07-09 addendum: preconditions settled by Lens leaf 01s D-merge (confirmed against `tamdoma-lens/docs/operations.md`); pending markers reduced from two to one (404-class strings, leaf 02p); ship-now recommendation reaffirmed with the hold argument now largely moot.
- 2026-07-09: Rebuttal addendum written against Codex's independent position; adopted its meanings-first table framing (grounded in the Worker's three undifferentiated miss points) and its both-directions decoupling sentence; refined its merge-time re-check to require fresh state reads.
- 2026-07-09: Round-2 rebuttal written against Codex's rebuttal addendum at operator request; accepted the four-fact immediacy scoping (flagging `planning/plan.md:58` for synthesis repair) and the "one unresolved cross-repo value" reframing with source-named pending cells; declared no remaining forks.
