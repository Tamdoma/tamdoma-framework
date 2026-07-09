# Planning Brief

Parent seed: `issues/open/lens-serving-contract.md`
Series: `issues/open/lens-serving-contract/`
Phase: `01-contract-surfaces`
Issue root: `issues/open/lens-serving-contract/01-contract-surfaces/01p-document-serving-contract/`

## User Intent Snapshot

Publish the Lens mockup serving contract (preconditions, propagation bound, 404 semantics) in `integrations/lens/README.md`.

- Requested change: extend the guide's Publishing Mockups section so the serving side of the mockups surface is a published, discoverable contract instead of a one-line promise.
- Outcome sought: a publish-lane operator (human or the connector's operator prompt) can read, before or during a failure, exactly what must be true for `https://<mockup_host>/<client_slug>/<path>` to serve, how long propagation can take, and what each Mockups Worker 404 means.
- Why this matters now: the production incident (parent seed) cost 45+ minutes of blind probing because serving had unpublished preconditions and an undifferentiated 404; the incident's acceptance explicitly requires the guide to document them.
- Constraints and exclusions: no connector prose or code changes (leaf 02); the serving preconditions and propagation bound are settled by the Lens series leaf `fix-serving-lookup` (D-merge) and published in `tamdoma-lens/docs/operations.md`; the frozen 404-class strings remain sourced from Lens leaf `differentiate-serving-404s` — mark pending-confirmation until that leaf merges.
- Decision trigger: operator approval of the synthesized planning brief advances this leaf to implementation planning.

## Observed Symptom

`integrations/lens/README.md` (Publishing Mockups) states: "Files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`; the slug derives server-side from the project row" — and nothing else about serving. No preconditions, no propagation bound, no failure semantics. During the incident the operator diagnosed against guesses (is domain registration required? a review link? a serving toggle?) because the guide gave no contract to check.

## Expected Behavior

The Publishing Mockups section carries a serving-contract subsection stating: (a) the settled preconditions — `partners.mockup_host` contains the lowercased, portless partner hostname; Cloudflare delivers the request to the Mockups Worker with that hostname preserved through the Lens SaaS/custom-hostname route; the requested object exists in R2 at `<partner-id>/<client-slug>/<path>`; and any prior host-cache miss has aged out of the Worker's 30-second in-isolate cache — with the explicit both-directions decoupling sentence: project domain registration and review links gate widget origins and review-link start URLs, **not** static serving, and remain required for review/widget flows; (b) the propagation bound — once all four preconditions hold, any residual serving delay is bounded by the 30-second host cache; longer is a fault, not propagation; (c) the 404 semantics — a meanings-first table (miss class → meaning → operator action) whose stable meanings are documented now while the exact class/header strings stay visibly pending Lens leaf `differentiate-serving-404s`.

## Scope Of The Leaf

- `integrations/lens/README.md` — Publishing Mockups section (new subsection + minimal touch-ups to the existing serving sentence); one pointer line on the `ensure-domain` command bullet naming what registration gates.

## Non-Goals

- No changes under `.claude/skills/dev-lens-connector/` (leaf 02 owns the halt vocabulary; doctor/publish prose stays untouched here).
- No changes to `integrations/lens/` code (`index.ts`, `commands/*`, `shared.ts`) — the upload/mirror behavior was correct in the incident.
- No lens-repo documentation (the Lens series writes `docs/operations.md` / `docs/api.md` there); this guide documents the *consumer-facing* contract and may cross-reference, not restate, service internals.
- No CSP content (`CSP-REMEDIATION.md` separately tracked).

## Deliverables

- The serving-contract subsection in `integrations/lens/README.md` with the four preconditions (operator-checkable form), the four-fact-scoped propagation bound, and a meanings-first 404 table (miss class → meaning → operator action).
- The both-directions decoupling sentence: domain registration and review links do not gate static serving, and still gate review-link start URLs and widget origins.
- The `ensure-domain` pointer line naming what registration gates.
- Exactly one unresolved cross-repo value carried as pending: the frozen 404 class/header strings, with every pending cell naming its source (Lens series `mockup-serving-contract`, leaf `differentiate-serving-404s`).

## Inputs Reviewed

- Parent seed `issues/open/lens-serving-contract.md` and its parent incident seed (lens repo `issues/open/mockup-serving-contract.md`).
- `.claude/docs/reference-index.md` (grounding index rows for `integrations/lens/` and `dev-lens-connector`).
- Live surfaces: `integrations/lens/README.md` (Publishing Mockups, ensure-* command descriptions), `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (Step 5), `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` (two-tier liveness), and — cross-repo for factual grounding — `tamdoma-lens/workers/mockups/src/index.ts` (the actual serve chain) and `tamdoma-lens/docs/operations.md` (Framework Mockup Push Contract).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`), each with an independent position plus two rebuttal rounds (round 2 operator-requested).

## Findings

- The guide's serving claim is one sentence inside the upload-mirroring paragraph (`integrations/lens/README.md:129`); everything else in Publishing Mockups is about the write side (validation, batching, rate limits, artifacts). The serving contract has no home today — the subsection is an addition, not a rewrite.
- The preconditions are settled and published upstream: serving requires four independent facts — promoted `partners.mockup_host` (lowercased, portless), host-preserving Cloudflare delivery to the Mockups Worker, an R2 object at `<partner-id>/<client-slug>/<path>`, and expiry of any prior 30-second host-cache miss — and domain allowlist rows and review links are explicitly not serving preconditions (`tamdoma-lens/docs/operations.md`, Framework Mockup Push Contract; confirmed against `tamdoma-lens/workers/mockups/src/index.ts`, `HOST_CACHE_TTL_MS = 30_000`).
- The guide already documents `ensure-domain` as registering the mockup host `mode: exact` on the project (`README.md:120`) without saying what that registration is *for* — the incident's misassumption (domain registration as a serving precondition) traces directly to this silence.
- The Worker today returns the identical `Not found` body at all three miss points — unknown host, invalid parsed path, missing object (`tamdoma-lens/workers/mockups/src/index.ts:158,161,165`). Differentiated class strings do not exist even in code yet; the Lens leaf `differentiate-serving-404s` that will freeze them is at `I-draft` (`tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`, read fresh this pass). The three miss *meanings* are structural in the serve chain and stable regardless of string choice.
- The connector's two-tier liveness contract (root 404 proves reachability, never Worker identity; only a served known-content path proves identity — `.claude/skills/dev-lens-connector/SKILL.md:129`, `publish.md` Step 5) gives the guide its natural boundary: the guide documents the Worker's raw serving contract; leaf 02 owns how connector halts name and carry those misses.

## Judge Synthesis

Both consultants independently recommended the same shape — ship the subsection now; one "Serving contract" subsection under Publishing Mockups plus one `ensure-domain` pointer; four positively-stated preconditions with the explicit non-precondition sentence; the 30s bound as a fault threshold; a 404 table with visibly-pending class strings; no connector changes. No structural fork survived the rebuttal rounds. The debate refined three points, all adopted:

- **Meanings-first 404 table** (Codex's evidence, adopted by Claude): because the live Worker has no differentiated classes yet, the table leads with the three stable miss meanings and operator actions; only the class/header string cells are pending. This also protects acceptance — a "pending-only" table would leave reachable-host 404s undiagnosable.
- **Four-fact-scoped propagation bound** (Codex's critique, accepted by Claude; repairs this brief's own prior wording): the former phrase "verified uploads serve immediately otherwise" over-promised — promotion alone does not clear a lingering host-cache miss or a routing gap. The bound is now stated as: once all four preconditions hold, residual delay is bounded by the 30s host cache; longer is a fault.
- **One unresolved cross-repo value, source-named cells** (Codex's framing plus Claude's condition): the pending constraint is "exactly one unresolved cross-repo value" (the frozen 404 class/header strings), with per-cell pending markers permitted for readability, and every pending cell naming Lens leaf `differentiate-serving-404s` so merge-time resolution is mechanical.

Two further agreements folded in: the decoupling sentence uses the both-directions form (what registration does not gate *and* what it does gate), and merge-time verification must freshly read the Lens series lifecycle state and merged Worker source rather than trusting any planning-time snapshot — the sibling series moved twice during this leaf's planning alone (leaf 01s to D-merge; leaf 02p from P-synth to I-draft).

## Decision

Ship now. Add the "Serving contract" subsection under Publishing Mockups documenting the four settled preconditions in operator-checkable form (promoted host via `refresh-mockup-host` reporting `promoted: true`; DNS-only CNAME/custom-hostname routing delivering the partner hostname to the Worker; upload verified by the mirror's own re-list check; prior host-cache miss aged out), the both-directions decoupling sentence, the four-fact-scoped 30-second propagation bound, and the meanings-first 404 table with source-named pending class-string cells. Add the one-line `ensure-domain` pointer. Hold-vs-ship is resolved: the preconditions and bound are settled fact, and a four-fact contract with one visibly-pending value beats an empty guide during the incident window. No fork requires an operator choice; the brief awaits approval to advance to implementation planning.

## Dependencies

- Lens series `mockup-serving-contract`, leaf `differentiate-serving-404s` (at `I-draft`): sole source of the frozen 404 class/header strings. This leaf does not wait on it — pending markers carry the dependency — but merge-time verification re-reads its state and the merged Worker source.
- Sibling leaf 02 (`extend-halt-vocabulary`): owns connector halt naming; this leaf's table documents the Worker's raw contract only.

## Detailed Checklist

- [ ] Draft the "Serving contract" subsection in `integrations/lens/README.md` under Publishing Mockups:
  - [ ] Preconditions, stated positively in operator-checkable form, matching `tamdoma-lens/docs/operations.md` wording without restating service internals: promoted active `mockup_host` (provision → DNS-only CNAME → `refresh-mockup-host` until `promoted: true`), Cloudflare delivers the partner hostname to the Mockups Worker through the Lens SaaS/custom-hostname route, uploaded object exists under the server-derived `/<client_slug>/` key (verified by the mirror's re-list check), and any prior host-cache miss has aged out.
  - [ ] Both-directions decoupling sentence: `ensure-domain` registration gates review-link start URLs and widget origin checks; review links gate annotation sessions; neither gates static serving — and both remain required for review/widget flows.
  - [ ] Propagation bound scoped to all four preconditions: once all four hold, any residual delay is bounded by the Worker's 30-second host cache; anything longer is a fault, not propagation.
  - [ ] Meanings-first 404 table (miss class → meaning → operator action):
    - [ ] Host/routing miss → host not promoted or not delivered with the partner hostname preserved → run `refresh-mockup-host`, check DNS-only CNAME/custom-hostname routing.
    - [ ] Invalid path → caller path construction bug → check URL shape.
    - [ ] No object → content absent at the derived key → re-run upload, inspect the mirrored remote set/prune result.
    - [ ] Exact class/header strings marked pending in their cells, each pending cell naming Lens series `mockup-serving-contract` leaf `differentiate-serving-404s` as source; resolved instead if that leaf has merged by execution.
- [ ] One-line pointer added to the `ensure-domain` bullet (`README.md:120`) naming what registration gates.
- [ ] Verify no duplication: the subsection cross-references, never restates, lens-repo service docs or the README's own upload-side rules (key shape, caps, mirror semantics); no changes to command semantics text beyond the pointer.
- [ ] Consistency pass: subsection terminology matches the guide's existing vocabulary (`mockup_host`, `client_slug`, mirror, prune, promoted, `/v1`).
- [ ] Verification: markdown renders cleanly; guide-wide grep confirms no other sentence still implies domain registration or review links gate static serving and no other serving claims contradict the new subsection.
- [ ] Merge-time re-check: freshly read the Lens series lifecycle state and merged Worker source; replace pending 404-class markers with settled strings or leave them explicitly pending by design.
- [ ] Preservation constraints: existing upload-side contract text (validation rules, batching, artifact shape) untouched; retired `/agent/*` mapping section untouched.

## Acceptance Criteria

- The integration guide documents the serving preconditions and propagation bound (parent acceptance line, guide half).
- A serving failure on a reachable host is diagnosable from the guide's 404 table — the three stable miss meanings and operator actions are readable even while class strings are pending.
- The domain-registration misassumption cannot survive a reading of the section (both-directions decoupling sentence present).
- 404-class pending-confirmation values are visibly marked with their source leaf (or resolved) at merge time.

## Constraints And Exclusions

- Wording of preconditions must match the Lens leaf `fix-serving-lookup` settled contract in `tamdoma-lens/docs/operations.md`; 404 class strings must match the future Lens leaf `differentiate-serving-404s` settled contract and remain visibly pending until frozen.
- Files disjoint from leaf 02: this leaf never touches `.claude/skills/dev-lens-connector/`.
- Lowest net complexity: one subsection + one pointer line; no restructuring of the README.

## Done Means

An operator hitting a mockup 404 opens Publishing Mockups and, from the serving-contract subsection alone, names the failed precondition and their next action.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index; `integrations/lens/` and `dev-lens-connector` rows consulted (coverage: partial — unrelated skill/workspace sections not consulted).
- `integrations/lens/README.md` - the Publishing Mockups section this leaf extends; the `ensure-domain`/`ensure-review-link` command bullets the decoupling pointer touches.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 5 identity round-trip (the contract consumer this guide must agree with).
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - two-tier liveness vocabulary reused by the subsection.
- `tamdoma-lens/workers/mockups/src/index.ts` (cross-repo) - factual serve-chain grounding: `HOST_CACHE_TTL_MS = 30_000`; identical `Not found` 404 at all three miss points.
- `tamdoma-lens/docs/operations.md` (cross-repo) - settled serving preconditions from Lens leaf `fix-serving-lookup`: four independent facts plus the explicit non-precondition sentence (Framework Mockup Push Contract).

## Doc/Code Tensions

- `integrations/lens/README.md:129` states an unconditional serving promise the live Worker qualifies with unpublished preconditions — the tension this leaf resolves by publishing them.
- `README.md:120` documents `ensure-domain` without its purpose, enabling the incident's domain-as-serving-precondition misread — resolved by the pointer line.
- The Worker's 404s are undifferentiated in live code (`index.ts:158,161,165`) while the parent seed anticipated class strings (`X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object`); those strings are planned, not shipped — the guide must present them as pending, not as the Worker's current contract.

## Addendum Log

- 2026-07-08: Leaf materialized from parent seed `issues/open/lens-serving-contract.md` (split from the lens-repo incident seed) during series import; no grill round ran.
- 2026-07-09: Updated after Lens `mockup-serving-contract` leaf 01s reached D-merge. Serving preconditions are no longer pending: document the four settled facts from Lens operations docs; keep 404-class strings pending Lens leaf 02p.
- 2026-07-09: Planning synthesis. Both consultants plus two rebuttal rounds converged; folded in the meanings-first 404 table, the four-fact-scoped propagation bound (replacing "verified uploads serve immediately otherwise"), the one-unresolved-cross-repo-value framing with source-named pending cells, the both-directions decoupling sentence, and the merge-time fresh re-check. Lens `differentiate-serving-404s` re-read live at `I-draft`. No operator fork remains; awaiting approval.
- 2026-07-09: Operator approved with a cross-repo consistency check against the Lens `mockup-serving-contract` issue. Verified consistent against the Lens leaf 02p synthesized decision: planned contract `X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object` (body = class value), strings explicitly frozen only post-merge — confirming this brief's pending-until-merge posture; the three miss meanings and operator-action rows match; the framework consumer named there is sibling leaf `02p-extend-halt-vocabulary`, matching this brief's boundary. Advanced to I-draft.
