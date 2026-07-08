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

The Publishing Mockups section carries a serving-contract subsection stating: (a) the preconditions — a promoted active partner `mockup_host` and the uploaded object existing under the server-derived key; explicitly, project domain registration and review links gate widget origins and review-link start URLs, **not** static serving; (b) the propagation bound — the Mockups Worker's 30-second in-isolate host cache is the only serving-side delay once preconditions hold; (c) the 404 semantics — the Worker's differentiated miss classes (unknown-host / invalid-path / no-object, per the lens series leaf 02p) with the operator action each one implies.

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
- Pending-confirmation markers (or final wording, if the lens series has landed by execution time) for the two cross-repo values: the settled preconditions statement and the frozen 404-class strings.

## Inputs Reviewed

- Parent seed `issues/open/lens-serving-contract.md` and its parent incident seed (lens repo `issues/open/mockup-serving-contract.md`).
- `.claude/docs/reference-index.md` (grounding index rows for `integrations/lens/` and `dev-lens-connector`).
- Live surfaces: `integrations/lens/README.md` (Publishing Mockups, ensure-* command descriptions), `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (Step 5), `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` (two-tier liveness), and — cross-repo for factual grounding — `tamdoma-lens/workers/mockups/src/index.ts` (the actual serve chain).

## Findings

- The guide's serving claim is one sentence inside the upload-mirroring paragraph (`integrations/lens/README.md:129`); everything else in Publishing Mockups is about the write side (validation, batching, rate limits, artifacts). The serving contract has no home today — the subsection is an addition, not a rewrite.
- Grounded against the live Lens Worker (cross-repo): serving requires exactly (a) request host equals the promoted `partners.mockup_host` and (b) the object exists at `<partner-id>/<client-slug>/<path>`; the Worker never reads project domains or review links; the 30s in-isolate host cache is the only propagation bound. This is the factual basis the subsection documents; the lens series leaf 01s makes it the *settled* contract and could still refine it — hence pending-confirmation.
- The guide already documents `ensure-domain` as registering the mockup host `mode: exact` on the project (`README.md:120`) without saying what that registration is *for* — the incident's misassumption (domain registration as a serving precondition) traces directly to this silence.
- The 404-class strings come from the lens series leaf 02p (`X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object` as planned); the guide should present them as the Worker's contract and defer to the halt vocabulary (leaf 02 here) for how the connector reports them.

## Recommended Direction

Add a "Serving contract" subsection under Publishing Mockups: preconditions (two, stated positively, with the explicit domain/review-link decoupling sentence), propagation bound (30s host cache; verified uploads serve immediately otherwise), and a three-row 404 table (class → meaning → operator action, e.g. unknown-host → host not promoted / routing — run `refresh-mockup-host`, check CNAME; invalid-path → caller path bug; no-object → content absent at the derived key — re-run upload, check prune). Add one pointer sentence to `ensure-domain`'s description naming what registration actually gates. Mark the two cross-repo values pending-confirmation until the lens series lands.

## Decision Framing

- Ship now with pending-confirmation markers vs hold until the lens series settles? The guide is the operator's diagnostic surface; shipping the grounded expectation now with two clearly-marked pending values beats an empty guide during the very window the incident is being fixed. Recommend ship-now; consultants may argue hold.
- How much 404 detail belongs in the guide vs deferring to the halt vocabulary? Guide documents the Worker's raw contract (curl-level); halt semantics live with leaf 02. Keep the split clean to avoid the same duplication-drift that caused the parent incident's self-contradiction.

## Detailed Checklist

- [ ] Draft the "Serving contract" subsection in `integrations/lens/README.md` under Publishing Mockups:
  - [ ] Preconditions: promoted active `mockup_host` (provision → CNAME → refresh until `promoted: true`) + uploaded object under the server-derived `/<client_slug>/` key.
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
- Pending-confirmation values are visibly marked (or resolved) at merge time.

## Constraints And Exclusions

- Wording of preconditions and 404 classes must match the lens-repo settled contract; divergence is a cross-repo break — track as an open item until frozen.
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

## Doc/Code Tensions

- `integrations/lens/README.md:129` states an unconditional serving promise the live Worker qualifies with unpublished preconditions — the tension this leaf resolves by publishing them.
- `README.md:120` documents `ensure-domain` without its purpose, enabling the incident's domain-as-serving-precondition misread — resolved by the pointer line.

## Addendum Log

- 2026-07-08: Leaf materialized from parent seed `issues/open/lens-serving-contract.md` (split from the lens-repo incident seed) during series import; no grill round ran.
