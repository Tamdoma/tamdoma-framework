# Position

The planning brief is pointed at the right owner and should stay narrow. The framework repo owns the operator-facing Lens integration guide, and the framework overview defines `integrations/` as the bridge layer for external apps rather than the service runtime itself. `.claude/docs/framework-overview.md`

The live guide has exactly the gap the issue names: `integrations/lens/README.md` says the upload command mirrors files and that they are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`, but the Publishing Mockups section does not state the serving preconditions, the host-cache propagation bound, or any differentiated 404 meanings. `integrations/lens/README.md`

The settled Lens-side serving contract is now concrete enough to document without waiting on every sibling Lens leaf: serving requires the promoted partner hostname in `partners.mockup_host`, Cloudflare delivery to the Mockups Worker with that hostname preserved, an object at `<partner-id>/<client-slug>/<path>`, and expiry of any earlier 30-second host-cache miss. `tamdoma-lens/docs/operations.md`

The live Mockups Worker confirms the shape of that contract: it resolves the request host from D1, parses the URL path into `clientSlug` and `objectPath`, builds the R2 key as `<partner-id>/<clientSlug>/<objectPath>`, and caches host lookups for `30_000` ms. `tamdoma-lens/workers/mockups/src/index.ts`

The 404 class strings should not be frozen in this README leaf yet. The checked-out Worker still returns the same `Not found` 404 for unknown host, invalid path, and missing object, while the Lens series state shows `differentiate-serving-404s` is only at `P-synth`, so this framework leaf should mark the table's exact class values as pending until that Lens leaf lands. `tamdoma-lens/workers/mockups/src/index.ts`; `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`

The brief's domain/review-link decoupling is also correct. The guide currently describes `ensure-domain` as registering the active partner `mockup_host` on the project with `mode: exact`, and `ensure-review-link` as creating or reusing a start URL, but the Lens operations contract states domain allowlist rows and review links are not serving preconditions. `integrations/lens/README.md`; `tamdoma-lens/docs/operations.md`

# Recommended Direction

Approve the plan with one tightening: implementation should document the raw serving contract and diagnostic table in the guide, but it should not publish final differentiated 404 header/code names until the Lens `differentiate-serving-404s` leaf is merged or otherwise explicitly frozen.

The README change should be one new "Serving contract" subsection under Publishing Mockups plus one short `ensure-domain` pointer. The subsection should cover:

- The four serving preconditions, stated as positive facts.
- The explicit non-preconditions: project domain registration and review links gate review/widget behavior, not static file serving.
- The propagation bound: host-cache misses can persist for up to 30 seconds; anything longer after the four facts hold is a fault, not normal propagation.
- A diagnostic table with stable meanings and operator actions, while leaving the exact pending Lens 404 class strings visibly marked as pending if the service leaf has not merged.

The guide should not restate Lens internals beyond what an operator needs during a publish failure. The Lens connector already treats root-host reachability and post-upload identity as separate tiers: doctor accepts any HTTPS status as reachability, while publish proves identity by fetching just-uploaded known content. `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

That split gives the README its natural boundary. The guide should tell the operator what a static-serving miss means at the service-contract level; the sibling halt-vocabulary leaf should decide how connector halts name and carry those misses.

# Risks

- Freezing planned 404 class names before the Lens service leaf lands can create a second stale contract, which is the same class of problem this issue exists to remove. `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`
- Over-explaining Cloudflare internals in the framework guide could duplicate `tamdoma-lens/docs/operations.md`; the README should name the serving preconditions and actions, not become the Lens service runbook. `tamdoma-lens/docs/operations.md`
- If the `ensure-domain` pointer is too terse, the original incident misread can survive: a reader may still think domain registration gates the static mockup URL. `integrations/lens/README.md`
- If the 404 table only says "ask Lens" or "pending" without stable meanings, the issue's acceptance is not met because an operator still cannot distinguish host/routing, path-shape, and object-existence failures from the guide. `issues/open/lens-serving-contract/01-contract-surfaces/01p-document-serving-contract/planning/plan.md`

# Simpler Alternative

The simplest acceptable version is to ship only the four preconditions, the 30-second host-cache bound, and the domain/review-link decoupling sentence now, then add the 404 table in a follow-up after Lens `differentiate-serving-404s` merges. That avoids speculative class names, but it only partially satisfies the parent acceptance because reachable-host 404s remain under-diagnosed from the guide.

I would not choose that path unless the implementation happens before the Lens 404 semantics are frozen and the operator explicitly prefers a two-step documentation merge. The better plan is to include the table shape now with pending class-name markers, then require merge-time resolution or visible pending status.

# Checklist

- [ ] Keep implementation scoped to `integrations/lens/README.md`.
- [ ] Add one "Serving contract" subsection under `## Publishing Mockups`.
- [ ] Preserve the current upload/mirror contract text: complete intended serving set, remote prune, exact remote set equality, no caller-supplied `client_slug`, and no R2 credentials.
- [ ] State the four serving preconditions:
  - [ ] Promoted partner `mockup_host` is present.
  - [ ] Cloudflare delivers the request to the Mockups Worker with the partner hostname preserved.
  - [ ] The requested object exists at `<partner-id>/<client-slug>/<path>`.
  - [ ] Any earlier host-cache miss has aged out of the Worker's 30-second cache.
- [ ] State the non-preconditions:
  - [ ] Project domain registration does not gate static mockup serving.
  - [ ] Review links do not gate static mockup serving.
  - [ ] Domain registration and review links still matter for review/widget flows, so the prose must not make them sound obsolete.
- [ ] Add a concise diagnostic table:
  - [ ] Unknown/unrecognized host or routing miss: check promoted host, DNS-only CNAME/custom hostname, and host-preserving routing.
  - [ ] Invalid path: check URL shape and caller path construction.
  - [ ] Object missing: re-run upload or inspect the mirrored remote set/prune result.
  - [ ] Exact class/header strings stay visibly pending unless the Lens service leaf has merged.
- [ ] Add one `ensure-domain` pointer explaining what the command gates.
- [ ] Do not touch `.claude/skills/dev-lens-connector/`; sibling leaf 02 owns halt vocabulary and connector prose.
- [ ] Verify with `rg` that no other README sentence still implies domain registration or review links are static-serving preconditions.
- [ ] Verify with `rg` that the new subsection uses the guide's existing terms: `mockup_host`, `client_slug`, mirror, prune, and `/v1`.
- [ ] Before merge, re-check the Lens Worker/docs state and either replace pending 404 markers with the settled strings or leave them explicitly pending by design.

## Rebuttal Addendum

Claude's position is directionally right and mostly converges with mine: this leaf should ship the guide subsection now, keep the exact 404 class strings pending Lens `differentiate-serving-404s`, and avoid touching connector halt vocabulary here. That fit is grounded in the same live split both positions cite: the framework guide is the integration-facing contract surface, while Lens operations owns the service runbook and serving facts. `.claude/docs/framework-overview.md`; `integrations/lens/README.md`; `tamdoma-lens/docs/operations.md`

I agree with Claude's strongest refinement: the `ensure-domain` pointer is not secondary polish. It is the highest-leverage sentence because the current command description says it registers the active `mockup_host` on the project but does not say that registration gates review-link start URLs and widget origins rather than static serving. `integrations/lens/README.md`

I also agree that the 404 table should exist even while the class strings remain pending. The table can document stable meanings and actions without inventing frozen protocol values: host/routing miss, invalid path, and missing object are the three operator decisions the current uniform Worker 404 hides, while the live Worker still returns the same plain `Not found` response and the Lens 404 differentiation leaf is only at `P-synth`. `tamdoma-lens/workers/mockups/src/index.ts`; `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`

The one synthesis tightening I would add to Claude's wording is to avoid saying or implying "verified uploads serve immediately otherwise" unless the sentence is explicitly scoped to after host promotion, host-preserving routing, object existence, and expiry of any previous host-cache miss. The Lens operations contract makes the 30-second host-cache miss the serving-side delay, but not an upload-completion guarantee independent of host state. `tamdoma-lens/docs/operations.md`

For synthesis, I would keep Claude's emphasis on "exactly one pending-confirmation marker" but phrase it as "exactly one unresolved cross-repo value: the frozen 404 class/header strings." The implementation may still carry a visible pending marker on each class-string cell in the table for readability; the important constraint is that preconditions and propagation are no longer treated as pending.

**Round 2 - response to Claude's rebuttal addendum (operator-requested deeper debate):**

Claude's round-2 addendum removes the only material ambiguity I saw in the first rebuttal round: it accepts that the propagation sentence must be scoped to all four serving preconditions, not just upload verification or host promotion. That repair belongs in synthesis because the current brief still says "verified uploads serve immediately otherwise"; the merged plan should instead say that once the promoted host, host-preserving Worker routing, R2 object, and expiry of any prior host-cache miss all hold, any residual serving delay is bounded by the 30-second host cache. `tamdoma-lens/docs/operations.md`

I also accept Claude's source-named pending-cell rule. "One unresolved cross-repo value" is the right synthesis invariant, but every pending class/header cell should still name Lens `differentiate-serving-404s` as the source to re-check. The live state has moved since the prior pass (`differentiate-serving-404s` is now `I-draft`, not the earlier `P-synth` snapshot), which reinforces Claude's point that merge-time verification must read the current Lens series state and Worker source instead of relying on a stale planning snapshot. `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml`

The meanings-first 404 table remains the safe center. The current Worker still returns the same plain `Not found` response for an unknown host, invalid parsed path, and missing object, so the README can document those three stable miss meanings and operator actions while leaving exact class/header strings pending until the Worker actually carries them. `tamdoma-lens/workers/mockups/src/index.ts`

No substantive fork remains from Codex's side. Synthesis should fold in three concrete repairs: replace the over-broad immediacy wording, frame the 404 table around stable meanings with pending source-named class/header cells, and require a fresh Lens state/source re-check before finalizing the README text. The `ensure-domain` pointer should keep the both-directions wording: domain registration and review links are not static-serving preconditions, but they still gate review-link start URLs and widget-origin behavior. `integrations/lens/README.md`; `tamdoma-lens/docs/operations.md`

## Addendum Log

- 2026-07-08: Scaffold created at series materialization; independent position pending.
- 2026-07-09: Codex independent planning position written from the planning brief and grounded README, framework docs, connector subroutines, and Lens serving surfaces.
- 2026-07-09: Codex planning rebuttal written against Claude's independent position; no peer rebuttal was read.
- 2026-07-09: Codex round-2 planning rebuttal written against Claude's rebuttal addendum at operator request; accepted the four-precondition propagation scoping and source-named pending-cell framing.
