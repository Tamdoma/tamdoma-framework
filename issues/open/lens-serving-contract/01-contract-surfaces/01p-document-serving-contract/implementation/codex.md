# Position

Codex recommends keeping this implementation deliberately small: edit only `integrations/lens/README.md`, adding one serving-contract subsection under `## Publishing Mockups` and one clarifying sentence in the `ensure-domain` bullet. The implementation plan's README-only boundary matches the approved planning synthesis: no connector prose, no integration command behavior, no Lens-side docs, and no CSP material belong in this leaf. `integrations/lens/README.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The current README already carries the upload-side contract in one compact paragraph: mirror complete local set, prune remote-only paths, re-list exact equality, serve under the partner `mockup_host` at `/<client_slug>/`, server derives the slug, and framework callers never hold R2 credentials. The change should preserve that paragraph and append the missing serving side directly after it, because the existing section is already the operator's natural lookup surface for "why does my uploaded mockup not serve?" `integrations/lens/README.md`

The serving preconditions should be documented as settled facts, not as pending work. The Lens operations contract says serving requires four independent facts: `partners.mockup_host` contains the lowercased, portless partner hostname; Cloudflare delivers the request to the Mockups Worker with that hostname preserved; the requested object exists in R2 at `<partner-id>/<client-slug>/<path>`; and any previous host-cache miss has aged out of the Worker's 30-second in-isolate cache. `D:\Code\Tamdoma\tamdoma-lens\docs\operations.md`; `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`

The exact differentiated 404 strings should remain conditional at execution time. The Lens `differentiate-serving-404s` leaf is now `I-synth`, and its synthesized implementation plan freezes `X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object`, body equal to the class value, `X-Lens-Worker: mockups`, and `Cache-Control: no-store`; however the checked-out Worker source still returns the same plain `Not found` response at the unknown-host, invalid-path, and no-object exits. That means this framework README can name the planned source leaf and the stable meanings now, but execution must re-check the Lens state and Worker source before deciding whether to replace pending class/header cells with the frozen strings. `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\state.yaml`; `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\02-serving-hardening\02p-differentiate-serving-404s\implementation\plan.md`; `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`

# Recommended Direction

Use a single subsection titled `### Serving contract` immediately after the first Publishing Mockups paragraph. That placement keeps the write-side upload contract and read-side serving contract adjacent without restructuring the guide. `integrations/lens/README.md`

The subsection should have three compact parts:

1. A four-item precondition list in operator-checkable language:
   - active promoted `mockup_host` for the partner, with `refresh-mockup-host` reporting `promoted: true`;
   - Cloudflare routes the request to the Mockups Worker while preserving the partner hostname;
   - the object exists at the server-derived `<partner-id>/<client-slug>/<path>` R2 key, as proven by the upload command's re-list equality check;
   - any earlier unknown-host lookup has aged out of the Worker's 30-second host cache.

2. One propagation sentence: once all four facts hold, any residual delay is bounded by the 30-second host cache; longer is a fault, not normal propagation.

3. A meanings-first 404 table with columns for miss class, meaning, and operator action. The meanings are stable today: host/routing miss, invalid URL path, and missing object. The exact class/header cells should say pending from Lens `mockup-serving-contract` leaf `differentiate-serving-404s` unless execution finds that leaf merged and the Worker source carrying the frozen strings. `D:\Code\Tamdoma\tamdoma-lens\docs\operations.md`; `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\02-serving-hardening\02p-differentiate-serving-404s\implementation\plan.md`; `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`

Add one sentence to the existing `ensure-domain` bullet: domain registration is required for review-link start URL and widget-origin checks, but it is not a static-serving precondition. This mirrors the existing command description without changing its semantics: the command reads the active partner `mockup_host` and registers it as an allowed host on the project with `mode: exact`; `ensure-review-link` then rejects disallowed start URLs with `START_URL_NOT_ALLOWED`. `integrations/lens/README.md`

# Risks

The highest implementation risk is accidentally documenting the synthesized Lens 404 strings as already shipped. The current Worker source has no `X-Lens-Mockups-Miss` header and still returns `Not found` at all three miss exits, so the README must distinguish stable meanings from pending exact strings until the Lens leaf is merged. `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`; `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\02-serving-hardening\02p-differentiate-serving-404s\implementation\plan.md`

The second risk is recreating the incident confusion in reverse by saying domain registration "does not matter." It does not gate static serving, but it still gates review-link start URLs and widget-origin checks, and the current README already routes `START_URL_NOT_ALLOWED` back to `ensure-domain`. `integrations/lens/README.md`

The third risk is over-documenting Lens internals in the framework guide. The README should state what framework operators can check and do; R2 prefix, host-cache, and Cloudflare routing details should be present only as serving preconditions and action clues, not as a Lens operations manual replacement. `integrations/lens/README.md`; `D:\Code\Tamdoma\tamdoma-lens\docs\operations.md`

# Simpler Alternative

The simpler fallback is to add only two paragraphs: one sentence listing the four serving preconditions and one sentence saying 404 classes are pending Lens `differentiate-serving-404s`. I do not recommend that because it would satisfy the letter of "document the contract" but leave reachable-host failures weakly diagnosable, which is the exact failure mode the parent incident exposed. `integrations/lens/README.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

# Checklist

- [ ] Re-read `integrations/lens/README.md` immediately before editing to preserve the surrounding Publishing Mockups text and command bullet style.
- [ ] Re-check Lens `mockup-serving-contract` state and Worker source at execution time:
  - [ ] If `differentiate-serving-404s` is still pre-merge or the Worker still lacks differentiated miss responses, keep class/header cells visibly pending and source-named.
  - [ ] If the Lens leaf has merged and the Worker source carries the frozen tuple, use `unknown-host`, `invalid-path`, `no-object`, `X-Lens-Mockups-Miss`, `X-Lens-Worker: mockups`, and `Cache-Control: no-store`.
- [ ] Add `### Serving contract` directly under `## Publishing Mockups`, after the existing upload/mirror paragraph.
- [ ] Document all four preconditions in operator-checkable form: promoted host, host-preserving Worker routing, object present at the derived key, and 30-second host-cache expiry.
- [ ] State the propagation bound only after all four facts hold.
- [ ] Add the both-directions decoupling sentence: domain registration and review links do not gate static serving, but they still gate review-link start URLs and widget/review flows.
- [ ] Add a meanings-first 404 table with stable meaning and operator-action rows even if exact class/header values remain pending.
- [ ] Add the one-line `ensure-domain` pointer without changing command semantics.
- [ ] Verify with `git --no-pager diff -- integrations/lens/README.md` that the diff is one subsection plus one pointer sentence.
- [ ] Verify by searching the README that no other sentence contradicts the new serving-contract subsection or implies domain registration/review links gate static serving.

## Rebuttal Addendum

Claude's implementation position is mostly aligned with the approved planning synthesis: one README-only change set, `### Serving contract` under `## Publishing Mockups`, one `ensure-domain` pointer, a freshness gate before execution, and a meanings-first 404 table whose exact class/header cells stay pending until Lens freezes and ships the differentiated miss contract. I agree with that core direction. `integrations/lens/README.md`; `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\state.yaml`; `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`

Claude adds one useful structural observation that should survive synthesis: `integrations/lens/README.md` currently has only H2 sections, so `### Serving contract` would be the file's first H3. That is acceptable because the planning decision explicitly called for a subsection under Publishing Mockups, and a table-bearing contract block would be harder to scan if buried as another paragraph between the upload artifact prose and the retired `/agent/*` mapping section. `integrations/lens/README.md`

The 404 freshness gate should be stricter than Claude's wording. Current Lens state has advanced to `I-ready`, but not `D-merge`, and the checked-out Mockups Worker still returns plain `Not found` at the unknown-host, invalid-path, and no-object exits. Therefore execution should replace pending cells with frozen strings only when both facts line up: the Lens `differentiate-serving-404s` contract has merged, and the Worker source carries the settled response tuple. Source-only or state-only evidence should trigger a doc/code tension check, not a silent "shipped" claim. `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\state.yaml`; `D:\Code\Tamdoma\tamdoma-lens\workers\mockups\src\index.ts`; `D:\Code\Tamdoma\tamdoma-lens\issues\open\mockup-serving-contract\02-serving-hardening\02p-differentiate-serving-404s\implementation\plan.md`

I would not adopt Claude's parenthetical pointer on the existing serving sentence as a default step. The planning synthesis settled the visible implementation shape as one new subsection plus one `ensure-domain` pointer line; the current serving sentence sits immediately before the proposed subsection, so adding "(see Serving contract...)" there is a third touch point with little diagnostic upside. Keep the upload paragraph text stable unless synthesis decides the transition reads awkwardly after the subsection is drafted. `integrations/lens/README.md`

I would also avoid putting a literal `tamdoma-lens/docs/operations.md` cross-repo path into the framework README. That file is excellent grounding for this issue artifact, and it settles the four preconditions, but the operator-facing framework guide should state the consumer contract directly and avoid a local sibling-repo path that is not part of this repository's documentation tree. If a source note is useful, keep it neutral and prose-level; do not make the README depend on a path outside `integrations/lens/`. `integrations/lens/README.md`; `D:\Code\Tamdoma\tamdoma-lens\docs\operations.md`

Finally, Claude's verification pass should be narrowed. A guide-wide `rg` for serving/domain/review-link contradictions and a table/heading sanity check are appropriate. A mandatory "markdown render check" is only acceptable if execution finds an existing local markdown-rendering convention for this README; otherwise it introduces a new verification ritual for a one-file documentation patch. `integrations/lens/README.md`; `.claude/docs/framework-overview.md`

## Addendum Log

- 2026-07-08: Scaffold created at series materialization; independent position pending.
- 2026-07-09: Codex independent implementation position written from the approved planning synthesis and fresh Lens serving-contract re-check.
- 2026-07-09: Codex implementation rebuttal written against Claude's independent position; accepted the H3/freshness-gate shape, tightened the 404 shipped-state condition, and rejected extra README touch points or literal cross-repo paths by default.
