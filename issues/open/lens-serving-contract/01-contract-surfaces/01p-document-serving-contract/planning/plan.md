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
- Constraints and exclusions: no connector prose or code changes (leaf 02); final wording of preconditions and 404-class strings is sourced from the `tamdoma-lens` series `mockup-serving-contract` once its leaves 01s/02p settle — mark pending-confirmation until then.
- Decision trigger: operator approval of the synthesized planning brief advances this leaf to implementation planning.

## Observed Symptom

`integrations/lens/README.md` (Publishing Mockups) states: "Files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`; the slug derives server-side from the project row" — and nothing else about serving. No preconditions, no propagation bound, no failure semantics. During the incident the operator diagnosed against guesses (is domain registration required? a review link? a serving toggle?) because the guide gave no contract to check.

## Expected Behavior

The Publishing Mockups section carries a serving-contract subsection stating: (a) the settled preconditions — `partners.mockup_host` contains the lowercased, portless partner hostname; Cloudflare delivers the request to the Mockups Worker with that hostname preserved through the Lens SaaS/custom-hostname route; the requested object exists in R2 at `<partner-id>/<client-slug>/<path>`; and any prior host-cache miss has aged out; explicitly, project domain registration and review links gate widget origins and review-link start URLs, **not** static serving; (b) the propagation bound — the Mockups Worker's 30-second in-isolate host cache is the only serving-side delay once preconditions hold; (c) the 404 semantics — the Worker's differentiated miss classes remain pending the lens series leaf 02p and should be visibly marked pending until that leaf lands.

## Scope Of The Leaf

- `integrations/lens/README.md` — Publishing Mockups section (new subsection + minimal touch-ups to the existing serving sentence); cross-references from the `ensure-domain` / `ensure-review-link` command descriptions only if a one-line pointer prevents the incident's misassumption.

## Non-Goals

- No changes under `.claude/skills/dev-lens-connector/` (leaf 02 owns the halt vocabulary; doctor/publish prose stays untouched here).
- No changes to `integrations/lens/` code (`index.ts`, `commands/*`, `shared.ts`) — the upload/mirror behavior was correct in the incident.
- No lens-repo documentation (the Lens series writes `docs/operations.md` / `docs/api.md` there); this guide documents the *consumer-facing* contract and may cross-reference, not restate, service internals.
- No CSP content (`CSP-REMEDIATION.md` separately tracked).

## Deliverables

- The serving-contract subsection in `integrations/lens/README.md` with preconditions, propagation bound, and a 404-class table (class → meaning → operator action).
- An explicit sentence decoupling domain registration and review links from static serving.
- Final wording for the now-settled serving preconditions and propagation bound; pending-confirmation markers for the frozen 404-class strings until the lens series leaf 02p lands.

## Inputs Reviewed

- Parent seed `issues/open/lens-serving-contract.md` and its parent incident seed (lens repo `issues/open/mockup-serving-contract.md`).
- `.claude/docs/reference-index.md` (grounding index rows for `integrations/lens/` and `dev-lens-connector`).
- Live surfaces: `integrations/lens/README.md` (Publishing Mockups, ensure-* command descriptions), `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (Step 5), `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` (two-tier liveness), and — cross-repo for factual grounding — `tamdoma-lens/workers/mockups/src/index.ts` (the actual serve chain).

## Findings

- The guide's serving claim is one sentence inside the upload-mirroring paragraph (`integrations/lens/README.md:129`); everything else in Publishing Mockups is about the write side (validation, batching, rate limits, artifacts). The serving contract has no home today — the subsection is an addition, not a rewrite.
- Grounded against the live Lens Worker and the Lens leaf 01s repair (cross-repo): serving requires `partners.mockup_host` to contain the partner hostname, Cloudflare to deliver the request to the Mockups Worker with that host preserved, the object to exist at `<partner-id>/<client-slug>/<path>`, and any prior host-cache miss to age out of the 30s in-isolate cache. The Worker never reads project domains or review links. This is now the settled preconditions contract for this leaf.
- The guide already documents `ensure-domain` as registering the mockup host `mode: exact` on the project (`README.md:120`) without saying what that registration is *for* — the incident's misassumption (domain registration as a serving precondition) traces directly to this silence.
- The 404-class strings come from the lens series leaf 02p (`X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object` as planned); the guide should present them as the Worker's contract and defer to the halt vocabulary (leaf 02 here) for how the connector reports them.

## Recommended Direction

Add a "Serving contract" subsection under Publishing Mockups: preconditions (four, stated positively, with the explicit domain/review-link decoupling sentence), propagation bound (30s host cache; verified uploads serve immediately otherwise), and a 404 table whose class strings stay pending Lens leaf 02p (class → meaning → operator action, e.g. host/routing miss → host not promoted or not delivered with the partner hostname preserved — run `refresh-mockup-host`, check DNS-only CNAME/custom-hostname routing; invalid path → caller path bug; no object → content absent at the derived key — re-run upload, check prune). Add one pointer sentence to `ensure-domain`'s description naming what registration actually gates.

## Decision Framing

- Ship now with pending-confirmation markers vs hold until the lens series settles? The guide is the operator's diagnostic surface; shipping the grounded expectation now with two clearly-marked pending values beats an empty guide during the very window the incident is being fixed. Recommend ship-now; consultants may argue hold.
- How much 404 detail belongs in the guide vs deferring to the halt vocabulary? Guide documents the Worker's raw contract (curl-level); halt semantics live with leaf 02. Keep the split clean to avoid the same duplication-drift that caused the parent incident's self-contradiction.

## Detailed Checklist

- [ ] Draft the "Serving contract" subsection in `integrations/lens/README.md` under Publishing Mockups:
  - [ ] Preconditions: promoted active `mockup_host` (provision → DNS-only CNAME → refresh until `promoted: true`), Cloudflare delivers the partner hostname to the Mockups Worker through the Lens SaaS/custom-hostname route, uploaded object exists under the server-derived `/<client_slug>/` key, and any prior host-cache miss has aged out.
  - [ ] Explicit decoupling: `ensure-domain` registration gates review-link start URLs and widget origin checks; review links gate annotation sessions; neither gates static serving.
  - [ ] Propagation bound: ≤30s (Worker host cache); anything longer is a fault, not propagation.
  - [ ] 404-class table with operator actions; class strings marked pending-confirmation against the lens series until frozen.
- [ ] One-line pointer added to the `ensure-domain` bullet naming what registration is for.
- [ ] Verify no duplication: the subsection cross-references, never restates, lens-repo service docs; no changes to command semantics text beyond the pointer.
- [ ] Consistency pass: subsection terminology matches the guide's existing vocabulary (`mockup_host`, `client_slug`, mirror, prune).
- [ ] Verification: markdown renders cleanly; guide-wide grep confirms no other serving claims contradict the new subsection.
- [ ] Preservation constraints: existing upload-side contract text (validation rules, batching, artifact shape) untouched; retired `/agent/*` mapping section untouched.

## Acceptance Criteria

- The integration guide documents the serving preconditions and propagation bound (parent acceptance line, guide half).
- A serving failure on a reachable host is diagnosable from the guide's 404-class table without probing alternative key shapes.
- The domain-registration misassumption cannot survive a reading of the section (explicit decoupling sentence present).
- 404-class pending-confirmation values are visibly marked (or resolved) at merge time.

## Constraints And Exclusions

- Wording of preconditions must match the Lens leaf 01s settled contract; 404 classes must match the future Lens leaf 02p settled contract and remain visibly pending until frozen.
- Files disjoint from leaf 02: this leaf never touches `.claude/skills/dev-lens-connector/`.
- Lowest net complexity: one subsection + one pointer line; no restructuring of the README.

## Done Means

An operator hitting a mockup 404 opens Publishing Mockups and, from the serving-contract subsection alone, names the failed precondition and their next action.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index; `integrations/lens/` and `dev-lens-connector` rows consulted (coverage: partial — unrelated skill/workspace sections not consulted).
- `integrations/lens/README.md` - the Publishing Mockups section this leaf extends; the `ensure-domain`/`ensure-review-link` command bullets the decoupling pointer touches.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 5 identity round-trip (the contract consumer this guide must agree with).
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - two-tier liveness vocabulary reused by the subsection.
- `tamdoma-lens/workers/mockups/src/index.ts` (cross-repo) - factual serve-chain grounding for the preconditions and propagation bound.
- `tamdoma-lens/docs/operations.md` (cross-repo) - settled serving preconditions from Lens leaf 01s: promoted host, host-preserving Cloudflare routing/SaaS custom hostname, R2 object, 30s host-cache bound.

## Doc/Code Tensions

- `integrations/lens/README.md:129` states an unconditional serving promise the live Worker qualifies with unpublished preconditions — the tension this leaf resolves by publishing them.
- `README.md:120` documents `ensure-domain` without its purpose, enabling the incident's domain-as-serving-precondition misread — resolved by the pointer line.

## Addendum Log

- 2026-07-08: Leaf materialized from parent seed `issues/open/lens-serving-contract.md` (split from the lens-repo incident seed) during series import; no grill round ran.
- 2026-07-09: Updated after Lens `mockup-serving-contract` leaf 01s reached D-merge. Serving preconditions are no longer pending: document the four settled facts from Lens operations docs; keep 404-class strings pending Lens leaf 02p.
