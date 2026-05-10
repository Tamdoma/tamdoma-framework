# Position

The implementation brief is execution-grade and structurally aligned with framework infrastructure. The 8-phase ordered execution sequences correctly (pre-flight → coordination block → schemas first → meta-create-skill scaffolding → TypeScript scripts → subroutine procedure docs → fixture-driven harness → final verification). Subroutine layout mirrors `test-audit-pbn-network` exactly (`.md` procedure documents under `subroutines/<partition>/<name>.md`; TypeScript implementations in `scripts/<name>.ts`; reference data + schemas in `data/`; fixture-driven harness in `test/fixtures/<scenario>/setup.ts` with shared asserters in `test/asserters/`). The diff envelope is appropriately narrow: one new skill folder plus a single `package.json` script line. No new framework infrastructure; no new dependencies (`parse5`, `node-html-parser`, `ajv`, `ajv-formats` already pinned).

The brief is missing seven concrete primitives that bite during real execution against operator-controlled inputs and parser strictness. I record them as adoptable enrichments rather than corrections — the brief is sound; these are the rough edges that catch a careful implementer mid-flight.

# Recommended Direction

## Adoptable enrichments

### E1. URL-context escape is a separate concern from HTML-text escape

The brief's `render-core.ts` exposes `escapeHtml(input: string): string`. That handles `&<>"'` for HTML text contexts. But the renderer also emits operator-controlled URLs into `href` attributes — the live URL of a deployed site, dilutor URLs, custom anchor URLs (per the planning brief's anchor-link weave). HTML-text escape does NOT catch `<a href="javascript:alert(1)">`: the string `javascript:alert(1)` contains no characters `escapeHtml` would touch.

Add to `render-core.ts`:

```ts
const ALLOWED_HREF_SCHEMES = new Set(['http:', 'https:', 'mailto:', '#']);
export function safeHref(input: string): string | null {
  // returns the URL when the scheme is allowlisted, null otherwise.
  // Caller emits the link as plain text when null is returned.
}
```

The `XSS_PROBE_ESCAPED` fixture already exists; extend it with URL-context probes (`javascript:...`, `data:text/html,...`, `vbscript:...`). The post-render check already forbids `javascript:` URLs in `href`, but the renderer should refuse to emit them in the first place — defense in depth.

### E2. HTML-comment context escape for the top-of-file metadata header

The brief emits a top-of-file comment `<!-- _generated_at: <iso> | _renderer_skill_version: <ver> | … | partial_render: ["site_a", "site_d"] -->`. If any site_id, halt reason, or other operator-controlled string finds its way into the comment header (`partial_render: ["site_a"]` includes site ids), and that string contains `-->`, the comment closes early and the rest is rendered as HTML. Operator-controlled inputs like halt_reason are LLM-generated — `-->` is not an unreasonable substring.

Add to `render-core.ts`:

```ts
export function escapeForHtmlComment(input: string): string {
  // replaces "--" with "‑‑" or escapes via "- -" style; never produces "-->"
}
```

Apply to every operator-controlled value emitted into the comment header. Add a `COMMENT_INJECTION` fixture variant under `test/fixtures/FORBIDDEN_COMMENT_INJECTION/setup.ts` with a site_id containing `-->` and assert post-render parser sees a single comment, not premature termination.

### E3. id-attribute context escape for stable anchors

The brief's stable anchor pattern is `id="site-<site_id>-card"`. The `<site_id>` field is read from the ledger. Per `ledger.schema.json` the site_id should be a slug, but defense-in-depth says the renderer escapes it for the id-attribute context regardless. A site_id like `foo" onmouseover="alert(1)` injected into `id="site-foo" onmouseover="alert(1)-card"` becomes a script-execution vector via attribute injection — even with no `<script>` tag.

Add to `render-core.ts`:

```ts
export function escapeForIdAttribute(input: string): string {
  // strict allowlist: a-z, 0-9, hyphen, underscore. Replace anything else with "_".
}
```

The post-render check already forbids inline event-handler attributes; the parser-based assertion catches the symptom. But the renderer should not emit them in the first place. Apply to every `id="..."` and `<a href="#...">` site_id interpolation.

### E4. The `partial_render_active` risk-register entry is render-time-only, not part of the static rules contract

The brief's `data/risk-register-defaults.json` lists 9 default entries including `partial_render_active`. But `partial_render_active` cannot be evaluated against parsed network state at gather-time the way `audit_failures_pending` or `nameserver_pair_clustering` can — it's emitted by `gather-network-state.ts` only when one or more per-site cards fail the render-time error boundary. Putting it in the static rules array conflates two layers (static rules vs render-time signals).

Two cleaner shapes:

- (a) Keep `data/risk-register-defaults.json` to 8 static rules; emit `partial_render_active` programmatically from `assemble-html.ts` after render-time card errors are tallied.
- (b) Keep `partial_render_active` in the static array but mark it `_runtime_only: true`; gather-network-state rule evaluator skips it; assemble-html appends it post-render when applicable.

Either works; (a) is cleaner. Document the asymmetry explicitly in the rules-file comment header.

### E5. `_content_hash` field name should namespace to avoid future collisions

The top-of-file comment will accumulate fields over the skill's lifetime. `_content_hash` is too generic — a future framework convention may want a different `_content_hash` semantic (e.g., a hash of the underlying state rather than the rendered output). Rename to `_renderer_content_hash` to match the existing `_renderer_skill_version` namespace. Trivial change; eliminates a future rename-headache.

### E6. Develop the post-render parser-based check against actual rendered fixture HTML in the FIRST half of Phase 4

The brief's Phase 4 lists `scripts/post-render.ts` as the last TypeScript file authored. By that point, all the renderers have produced HTML; if `parse5`'s strictness flags well-formed renderer output (e.g., self-closing `<aside role="alert">` quirks, sprite `<defs>` placement edge cases), the implementer has to debug the renderer + parser interaction backwards.

Reorder Phase 4: author `scripts/post-render.ts` immediately after `scripts/render-core.ts` and BEFORE the per-block renderers. Use a hand-written 3-site fixture HTML to seed the assertions. When per-block renderers come online, they emit against an already-validated post-render contract.

Risk this catches: parse5 disallows certain HTML5 constructs that browsers happily accept (e.g., `<a>` containing block-level content, certain `<table>` element ordering). A renderer emits HTML that opens fine in Chrome but fails post-render — the renderer must be reshaped to satisfy parse5. Catching this early is a one-line CSS/DOM tweak; catching it at Phase 6 is hours of cross-referencing.

### E7. Phase 3 must run `skills:scan --json` immediately after meta-create-skill returns, not at the end of Phase 3

The brief's Phase 3 ends with: "Run `bun run skills:scan --json` against the new skill — assert no errors." Good. But meta-create-skill's partitioned-skill template generates default content for each of the 12 subroutine procedure documents, and the scanner enforces line budgets. If the default content exceeds the budget for a 12-subroutine partitioned skill, the scanner halts immediately — and the implementer hasn't enriched anything yet, so debugging is "find the over-default subroutine and trim".

Sub-step inside Phase 3: after meta-create-skill returns DONE but BEFORE any enrichment, run `skills:scan --json`. If the scanner flags the default content, prune the offending subroutine documents to the bare procedural skeleton (load handoff, validate, dispatch, log, return) BEFORE Phase 5 begins.

## Risk-register schema clarification

The brief states the 9 default entries include `partial_render_active`. Per E4, that entry is render-time-only. Update the brief's Deliverables section to: 8 static-rule entries + 1 render-time-only entry computed by `assemble-html.ts`. The `_rules_version: "1.0.0"` covers the static contract; render-time entries are implicitly covered by `_renderer_skill_version`.

## Coordination ordering nuance

The brief's Phase 1 BLOCKS the workspace coordination ask before Phase 2 starts. Confirmed correct. But the other 4 coordination asks (Leaves 14/15/16/17 + risk-rule registration across all upstream leaves) do NOT block Phase 2. They block only the Done Means item 5 ("coordination asks acknowledged"). The brief's Phase 1 wording could imply all asks block — clarify: workspace coordination is the only Phase-1 blocker; the other asks can be filed in parallel and acknowledged at upstream leaf implementation time.

# Risks

1. **meta-create-skill scaffolding template default size.** The default content for 12 subroutine procedure documents may exceed the line-budget scanner's threshold. Mitigation: E7 immediate-scan sub-step in Phase 3.

2. **parse5 strictness vs renderer output.** `parse5` is stricter than browsers and may reject HTML5 constructs that work in practice. Mitigation: E6 reorder Phase 4 to author `post-render.ts` early against fixture HTML.

3. **URL-context, HTML-comment-context, and id-attribute-context XSS surfaces.** The brief's single `escapeHtml` helper does not cover these contexts. Mitigation: E1 + E2 + E3 add three context-specific escape helpers and three corresponding XSS-probe fixture variants.

4. **Coordination ask response latency.** Leaf 14 (DS bootstrap), Leaf 17 (orchestrator sequencing), and the workspace value resolution may not have responses within the implementation phase's expected wall-clock. Mitigation: workspace value is the only Phase-1 blocker per the coordination-ordering nuance above; the others are filed-and-await-acknowledgment with a clear marker in this issue's addendum log.

5. **Foundation-schema runtime resolution.** `prep/gather-network-state/` validates ledger + network-config against schemas under `.claude/workspaces/seo/satellite-network/schemas/`. If the path resolution differs between worktree and main checkout, the validator may pick the wrong schema. Mitigation: use a stable lookup helper in `render-core.ts` that resolves paths via the framework's existing path conventions (mirror `test-audit-pbn-network`'s path-resolution pattern); halt with `FOUNDATION_SCHEMA_NOT_FOUND` if the path does not resolve.

6. **Bun fs.renameSync EBUSY retry on Windows under concurrent regen.** Two simultaneous skill calls + an open browser handle = three competing renames. The 3× retry with 500ms backoff may not be enough under heavy orchestrator regen. Mitigation: `CONCURRENT_WRITE` fixture explicitly tests 3-way contention on Windows host (not just Linux CI); raise retry count to 5× if 3× proves insufficient.

7. **partial-render error boundary swallowing legitimate exceptions.** If `mapping/render-per-site-card/` itself has a bug (TypeError on a property access), the boundary catches it and renders a ⚠ card — silently swallowing what should be a fail-loud bug. Mitigation: the boundary catches ONLY known per-site-data-malformity exception types (Ajv validation errors, JSON parse errors, missing required-field errors). Unrecognized exceptions propagate. Add this discipline as an explicit code comment + a fixture (`UNRECOGNIZED_EXCEPTION_PROPAGATES`) that synthesizes a TypeError inside the boundary and asserts the renderer halts loudly rather than partial-rendering.

8. **Acceptance harness coupling to test/fixtures DS folder.** Tests that need a DS folder set one up under `test/fixtures/<scenario>/_operator/` and pass `ds_root_override` to the renderer. Risk: the renderer's preflight check accepts `ds_root_override` as a normal parameter, opening a path-injection attack vector if the parameter is ever exposed to user input. Mitigation: `ds_root_override` is gated behind a literal compile-time test-only flag (e.g., `process.env.NODE_ENV === 'test'`); production invocations cannot reach the override path. Halt loudly if `ds_root_override` is supplied outside test mode.

9. **State-vocabulary fixture coverage gap.** The `STATE_VOCABULARY_DRIFT` fixture asserts the renderer does not coerce or invent state names — but the assertion needs every per-site enum value AND every network-level enum value AND every combination that produces an attention-state `<details open>` AND every halt-reason variant. Easy to under-spec. Mitigation: the fixture iterates the foundation enum exhaustively; assertion failure pinpoints which enum value is unhandled.

10. **Wall-clock measurement instability.** A 50-site render on a busy CI runner may exceed 5s soft target due to runner load, not renderer fault. Mitigation: soft target warns rather than fails; hard halt at 30s only; document expected cold-start vs warm-cache wall-clock in `kit/quickref.md`. Run the measurement 3× and take the median.

11. **Schema-to-TypeScript-types drift.** `data/network-state.schema.json` defines the contract; `render-core.ts` declares TypeScript types mirroring it. They can drift. Mitigation: generate types from schema via the framework's existing `bun run skills:generate-schemas` pattern (already used by `dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` per the package.json scripts list). If a generator script for this skill is too much, document the schema-as-truth + manual-mirror discipline in `render-core.ts` header comment.

# Simpler Alternative

Drop the `<details open>` attention-state mechanism entirely; render every per-site card as `<details>` (closed). The 50-site network operator opens cards as needed via the row-click → `#site-<id>-card` jump anchor. Saves: the attention-state classifier in `render-per-site-card.ts` (~20 lines), the M3-replacement `<details open>` styling, the corresponding fixture coverage. Loses: the operator's "open the report and immediately see what's broken" UX win.

This is a real simplification that costs operator UX. The planning brief's M3 mechanism specifically chose `<details open>`-on-attention as a no-JS replacement for the (broken) `:target` mechanism. Reverting to all-closed defeats that work. Reject as default; viable as a fallback only if implementation cost balloons.

A tighter simpler alternative WORTH considering: drop fixtures `FORBIDDEN_SCRIPT`, `FORBIDDEN_IFRAME`, `FORBIDDEN_INLINE_HANDLER`, `FORBIDDEN_JAVASCRIPT_URL`, `FORBIDDEN_EXTERNAL_RESOURCE` and replace with one `FORBIDDEN_SURFACES_ALL_VARIANTS` fixture that injects ALL of them in a single rendered output and asserts the post-render check halts on the first violation. Saves: 4 setup.ts files, 4 fixture folders. Trade-off: when the test fails, the operator does not know WHICH forbidden surface tripped — they have to read the halt code. Acceptable for an internal skill; reject for operator-facing test reporting. Keep the 5 fixture variants for clear failure attribution.

A simplest-reasonable alternative: drop the wall-clock budget assertion in `SCALE_50_SITE`. Saves ~30 lines. Trade-off: a runaway render loop trips SIZE_EXCEEDED but only after 5 MB has been generated; a slow render with valid output goes undetected. Acceptable v1 cut if implementation time is tight; recommend keeping if ≤ 1 hour to add.

# Checklist

- [ ] Adopt enrichments E1–E7 (URL-context safe-href; HTML-comment escape; id-attribute escape; partial_render_active asymmetry; `_content_hash` rename to `_renderer_content_hash`; reorder Phase 4 to author post-render against fixture HTML early; Phase 3 immediate-scan sub-step).
- [ ] Update brief Deliverables: 8 static rules + 1 render-time-only entry (`partial_render_active`) emitted by `assemble-html.ts`.
- [ ] Clarify Phase 1 coordination ordering: workspace value blocks Phase 2; other asks file-and-await-acknowledgment.
- [ ] Add to `render-core.ts` deliverables: `safeHref`, `escapeForHtmlComment`, `escapeForIdAttribute`, halt-code constants, type definitions mirroring `network-state.schema.json` (or generated via the existing `skills:generate-schemas` pattern).
- [ ] Add `FORBIDDEN_COMMENT_INJECTION` fixture variant (E2-driven).
- [ ] Add `UNRECOGNIZED_EXCEPTION_PROPAGATES` fixture (Risk #7).
- [ ] Confirm `STATE_VOCABULARY_DRIFT` fixture iterates every foundation enum value (Risk #9).
- [ ] Confirm `CONCURRENT_WRITE` fixture runs on Windows host (Risk #6).
- [ ] Wall-clock budget assertion in `SCALE_50_SITE` runs the measurement 3× and takes the median (Risk #10).
- [ ] `ds_root_override` gated behind `process.env.NODE_ENV === 'test'` literal check; halts loudly if used outside test mode (Risk #8).
- [ ] Foundation schema path resolution via stable helper in `render-core.ts`; halt `FOUNDATION_SCHEMA_NOT_FOUND` on miss (Risk #5).
- [ ] Per-site error boundary catches ONLY known data-malformity exception types; unrecognized exceptions propagate (Risk #7).
- [ ] Document schema-to-TypeScript-types discipline in `render-core.ts` header (Risk #11).
- [ ] After meta-create-skill returns, immediately run `skills:scan --json`; prune default subroutine content to procedural skeleton if scanner flags line budget (E7).
- [ ] Develop `scripts/post-render.ts` early in Phase 4 against a hand-written 3-site fixture HTML (E6).
- [ ] All 12 subroutine procedure docs stay procedural (load handoff → call script → log result → return); detail lives in TypeScript scripts.
- [ ] After Phase 8 (final verification), update this implementation `plan.md` Addendum Log with the execution summary; advance issue root to `C-ready-pbn-status-html-report` only after `bun run framework:verify` is green AND the manual visual smoke-test passes in 3 browsers.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on every framework-alignment carry-forward (12 subroutines, `disable-model-invocation: true`, no `Task` in `allowed-tools`, no client-side JS, parser-backed post-render, schemas bound to foundation contracts, workspace resolved before generation, schemas-first authoring, normal `meta-create-skill` invoke path). Codex makes two refinements I should adopt and one structural recommendation that I push back on, partially. Three of my own enrichments (E1, E2, E3 — context-specific escape helpers; the partial-render error-class discipline) are not addressed in Codex's position and remain my substantive superset. One framing point is a stale-context artifact: Codex wrote against the placeholder `implementation/plan.md`; I populated the brief in the same turn before writing my own position.

### Where Codex is right and I adopt

**Codex's risk #4 (partial-render as first-class typed state) is a better architecture than my try-boundary-only approach.** My brief wrapped per-site rendering in a try-boundary inside `scripts/render-per-site-card.ts`; on exception, the boundary emitted a fallback ⚠ card. Codex argues this should be modeled as a typed state in the normalized state model — `partial_render: { sites: [{ site_id, error_class, error_message, source_artifact }] }` populated at gather time when per-site validation fails — and rendered at assemble time. He's right. The cleaner two-layer shape:

- **Gather-time partial-render detection**: `scripts/gather-network-state.ts` validates each per-site artifact (Ajv against the per-artifact schema). On validation failure, it does NOT throw; it appends an entry to `state.partial_render[]` with structured error metadata and skips the per-site fields that depended on the failed artifact.
- **Render-time try-boundary (still needed)**: Some malformity is undetectable at gather time — e.g., a persona JSON that validates against schema but contains a property that triggers a runtime exception inside the renderer. The per-site card renderer's try-boundary remains the safety net for those cases; on catch, it appends a render-time entry to `state.partial_render[]` and emits the fallback card.
- **Single emit path**: `scripts/assemble-html.ts` reads `state.partial_render[]` once and emits the `<aside role="alert">` banner, the network-header `partial_render` count, the `partial_render_active` risk-register entry, and the ⚠ cards. No special-casing inside per-block renderers.

This unifies the partial-render state machine: gather-time validation failures and render-time exceptions both flow through one typed field. Update the brief's Phase 4 to author `gather-network-state.ts` with this typed `partial_render` field; update the per-site card renderer to mark gather-failed sites as already-partial-rendered (skip the try-boundary path entirely for those); keep the try-boundary only as the runtime-exception safety net. Also update `data/network-state.schema.json` to include the `partial_render` field as required.

**Codex's `scripts/lib/` folder structure is cleaner than my single `scripts/render-core.ts` for a 12-subroutine skill.** I had all shared helpers (HTML escape, tokens-to-CSS-vars, content-hash, SVG sprite emit, type definitions, halt-code constants) in one `render-core.ts` file. For a renderer of this surface area, that file would balloon. Codex's `scripts/lib/<module>.ts` split is the right pattern. Adopt this layout:

- `scripts/lib/escape.ts` — `escapeHtml`, `safeHref`, `escapeForHtmlComment`, `escapeForIdAttribute` (E1 + E2 + E3 enrichments fold into here).
- `scripts/lib/tokens.ts` — `tokensToCssVars` plus token-shape types and the schema-version compat check.
- `scripts/lib/hash.ts` — `contentHash` over body with timestamp/hash fields zeroed.
- `scripts/lib/sprite.ts` — `iconSprite` SVG `<defs>` emitter.
- `scripts/lib/state-types.ts` — TypeScript types mirroring `data/network-state.schema.json` (or generated via the existing `skills:generate-schemas` pattern).
- `scripts/lib/halt-codes.ts` — exported halt-code constants used across all scripts.
- `scripts/lib/paths.ts` — foundation-schema path resolution helper (Risk #5 in my position).

This is also Codex's risk #4 mitigation: the partial-render typed state lives in `scripts/lib/state-types.ts`, populated by `gather-network-state.ts`, consumed by `assemble-html.ts`. Single source of truth for the type.

### Stale-context note (not a real disagreement)

Codex's opening position frames the implementation brief as "still Pending" and recommends rewriting `implementation/plan.md` from the synthesized planning brief before execution. That critique was correct against the placeholder content visible at the time Codex wrote independently. I populated the implementation brief in the same turn — before writing my own position — using the same source material (the approved planning brief plus framework-alignment corrections). Codex's "rewrite the brief" recommendation has been actioned; the brief Codex's recommendation describes IS the brief I'm now reviewing. The current `implementation/plan.md` matches Codex's checklist line-by-line on the framework-alignment carry-forwards.

### Where I push back

**Codex's simpler-alternative — one runtime pipeline script + shared helpers, with 12 thin subroutine markdown wrappers — is not the right v1 shape for this skill.** Codex argues this "avoids 12 slightly different implementations of input loading, escaping, logging, and halt formatting." That concern is real but is mitigated by `scripts/lib/` (which I'm adopting from Codex). With the shared modules in place, the 12 per-subroutine scripts become thin: each one loads its handoff via `scripts/lib/handoff.ts`, dispatches to the appropriate `scripts/lib/<helper>.ts` function, logs via `scripts/lib/log.ts`, returns. Boilerplate concentrated in `scripts/lib/`; per-subroutine scripts contain only their specialized work.

Three concrete reasons to keep 1:1 subroutine-to-script mapping:

1. **Framework convention**: `test-audit-pbn-network` (the closest sibling skill) ships 12 `scripts/check-*.ts` files mirroring its 12 `validation/check-*` subroutines, plus 4 `scripts/network-*.ts` files mirroring its 4 network-level validation subroutines, plus `scripts/run-per-site.ts` and `scripts/run-network-comparison.ts` as phase orchestrators, plus `scripts/audit-core.ts` and other shared modules. The pattern is "subroutines that do specialized work get their own scripts; phase orchestrators get run-* entrypoints; shared logic lives in core/lib modules." Leaf 13's renderer maps naturally to this pattern — five `mapping/render-*` subroutines each do specialized HTML emission for a different content block; collapsing them into `run-per-network.ts` defeats the partition discipline.

2. **Subroutine-targeted Direct Mode**: The skill-shape contract supports Direct Mode invocation with explicit `subroutines` arrays. An operator (or future orchestrator phase) can invoke `cast-pbn-status-report` with `subroutines: ["mapping/render-network-header", "mapping/render-site-table"]` to render only those blocks. With 1:1 scripts, each invoke maps cleanly to one script call. With Codex's collapsed structure, the run-per-network.ts script needs internal dispatch logic to honor partial-subroutine selection — that internal dispatch IS the per-subroutine boundary, just hidden behind a runtime switch instead of the file system.

3. **Trace clarity**: When `bun run test:cast-pbn-status-report` fails on a fixture, the failure trace lands on a specific script. With 1:1 mapping, the trace says "scripts/render-per-site-card.ts:42 — TypeError"; with collapsed structure, the trace says "scripts/run-per-network.ts:340 — inside the per-site loop" and the implementer has to scroll. For a 12-subroutine skill, the file separation IS the index.

The DRY concern Codex raises is real and important; the solution is `scripts/lib/`, not script collapse. With `scripts/lib/handoff.ts`, `scripts/lib/log.ts`, `scripts/lib/halt-codes.ts`, the per-subroutine scripts shrink to 30-50 lines each, mostly the specialized work plus a thin wrapper. That's the right v1.

### Where my position remains the substantive superset

Codex's position does NOT address these primitives that the brief should adopt:

**E1 (URL-context escape via `safeHref` allowlist) is required.** Codex's risk #7 says "HTML safety needs parser-backed enforcement" and uses parse5 in post-render — which I agree with. But parser-backed post-render catches the SYMPTOM (a `javascript:` URL that made it into the rendered output); it does not prevent the renderer from emitting one in the first place. Defense-in-depth says BOTH the renderer refuses to emit dangerous URLs (via `safeHref`) AND the post-render check refuses to validate them (parse5 forbidden-URL assertion). Codex's position has only the second layer.

**E2 (HTML-comment-context escape via `escapeForHtmlComment`) is required.** The top-of-file comment includes operator-controlled values (site ids in `partial_render: [...]`, halt reasons if surfaced). A site_id or halt_reason containing `-->` closes the comment early and renders the rest as HTML. parse5 will see a single comment terminating early followed by phantom HTML; the post-render check might pass while the operator's browser renders garbage. Codex's parser-backed enforcement does not catch this either, because the comment terminator is technically valid HTML5 syntax.

**E3 (id-attribute-context escape via `escapeForIdAttribute`) is required.** A crafted site_id (`foo" onmouseover="alert(1)`) interpolated into `id="site-foo" onmouseover="alert(1)-card"` produces a script-execution vector via attribute injection. The post-render check forbids inline event-handler attributes — it would catch this — but again, defense-in-depth says the renderer should refuse to emit it. Plus: the post-render check forbids attributes by name (`onclick`, `onload`, etc.) but a determined attacker could find an attribute that's semantic in HTML5 but not on the forbidden list. Strict id-attribute escape collapses the surface.

**E6 (author `scripts/post-render.ts` early in Phase 4 against fixture HTML) is required.** Codex's ordering says "Direct-author runtime scripts under scripts/" without specifying within-phase ordering. parse5 is stricter than browsers; it may flag well-formed renderer output that opens fine in Chrome (e.g., unbalanced `<details>` quirks, sprite `<defs>` placement edge cases). Authoring `post-render.ts` after all the renderers means the implementer debugs renderer + parser interaction at the end of Phase 4 with a half-built renderer; authoring it FIRST against a hand-written 3-site fixture HTML pins the post-render contract before the renderer commits to a shape. One-line CSS/DOM tweak vs hours of cross-referencing.

**E7 (immediate `skills:scan --json` after meta-create-skill returns, before any enrichment) is required.** Codex's step 4 says "Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` immediately after generation" — agreement on the timing. But Codex doesn't explicitly call out the line-budget risk: the meta-create-skill partitioned-skill template generates default content for each of the 12 subroutine procedure documents, and the scanner enforces line budgets. If default content overflows the budget for a 12-subroutine partitioned skill, the scanner halts. The fix is to prune default content to the procedural skeleton BEFORE Phase 5 enrichment begins. Codex's scan-immediately-after step 4 catches the same failure mode but does not prescribe the recovery path.

**Risk #5 (foundation-schema path resolution helper) is not in Codex's position.** `prep/gather-network-state` validates ledger + network-config against schemas under `.claude/workspaces/seo/satellite-network/schemas/`. If path resolution differs between worktree and main checkout, the validator may pick the wrong schema. `scripts/lib/paths.ts` is a thin wrapper that resolves via the framework's existing path conventions and halts with `FOUNDATION_SCHEMA_NOT_FOUND` on miss.

**Risk #7 (per-site error boundary catches only known data-malformity exception types) is not in Codex's position.** Codex's risk #4 reframes partial-render as typed state, which I've adopted — but the runtime exception case is still relevant for the render-time try-boundary safety net. If the renderer has a TypeError bug (property access on undefined), the boundary catches it and silently emits a partial-render card — burying a real bug. Discipline: the boundary catches ONLY Ajv validation errors, JSON parse errors, and missing-required-field errors. Unrecognized exceptions propagate. Add a fixture (`UNRECOGNIZED_EXCEPTION_PROPAGATES`) that synthesizes a TypeError inside the boundary and asserts the renderer halts loudly.

**Risk #8 (`ds_root_override` gated behind `process.env.NODE_ENV === 'test'`) is not in Codex's position.** Tests need a way to point at a fixture DS folder. Production must not allow this — exposing `ds_root_override` to user input would be a path-injection vector. Compile-time gating + halt-loudly-if-used-outside-test-mode collapses the surface.

**Risk #10 (wall-clock budget run 3× and take median) is not in Codex's position.** A 50-site render on a busy CI runner may exceed 5s soft target due to runner load, not renderer fault. Single-shot measurement is unstable; median-of-3 is robust. Codex's checklist has "implement fixture tests for ... 50-site size" but does not address wall-clock measurement instability.

**Risk #11 (schema-to-TypeScript-types drift) is not in Codex's position.** `data/network-state.schema.json` defines the contract; `scripts/lib/state-types.ts` declares mirroring TypeScript types. They can drift. Either generate types from schema via the existing `skills:generate-schemas` pattern, or document schema-as-truth in the lib/state-types.ts header and discipline the manual mirror.

### Strengthened agreements (where Codex's risks 5, 6, 8 sharpen my checklist)

**Codex's risk #5 (content-hash no-op test must assert returned status, mtime preservation, AND a changed-input second run that does write).** My `CONTENT_HASH_NO_OP` fixture asserted `{ written: false }` on second invocation against unchanged state. Codex's strengthening: the fixture must ALSO run a changed-input third invocation and assert `{ written: true }` plus a fresh `_generated_at`. Without the changed-input case, the test would pass even if the renderer is broken to ALWAYS skip writing. Adopt.

**Codex's risk #6 (schema versioning must be fixture-tested for drift halt).** I have `_state_model_version` drift halt logic in `scripts/gather-network-state.ts`. Codex's strengthening: explicit fixtures `STATE_MODEL_VERSION_DRIFT` (mismatched `_state_model_version`), `RULES_VERSION_DRIFT` (mismatched `_rules_version`), and `OPERATOR_DS_TOKEN_VERSION_DRIFT` (mismatched DS tokens.yaml schema version) — each asserts the renderer halts with the corresponding code. Otherwise the version fields are decorative. Adopt; add three fixtures.

**Codex's risk #8 (Windows atomic-write needs a real error path tested).** My `CONCURRENT_WRITE` fixture covers two-way contention on Windows. Codex's strengthening: test the EBUSY retry exhaustion specifically — open the file with an OS-level handle that won't release; assert the renderer halts with `STATUS_HTML_LOCKED` after 3× retries; assert the temp file is cleaned up. My current fixture asserts "single well-formed file" but doesn't explicitly cover the retry-exhaustion path. Adopt; extend `CONCURRENT_WRITE` or add `STATUS_HTML_LOCKED_RETRY_EXHAUSTED`.

### Round-1 net position

Both positions converge on the framework-alignment carry-forwards and the structural shape (12 subroutines, `.md` procedure docs, TypeScript in `scripts/`, schemas-first, parser-backed post-render, fixture-driven harness, no client-side JS, no new dependencies). Two of Codex's specific recommendations sharpen mine and I adopt: (1) partial-render as typed state in the normalized model with a two-layer detection pattern, and (2) `scripts/lib/<module>.ts` folder structure for shared helpers in place of a single `render-core.ts`. Three of his risk strengthenings (content-hash test must include changed-input third invocation; schema versions must be drift-fixture-tested; Windows EBUSY retry exhaustion must be tested) tighten my fixture coverage. My E1-E3 (URL/comment/id-attribute escape helpers), E6 (post-render authored early against fixture HTML), and Risks #5/#7/#8/#10/#11 add primitives Codex's position does not cover. Codex's simpler-alternative (collapsed pipeline script) is rejected on framework-convention grounds; the DRY concern it raises is fully addressed by adopting his `scripts/lib/` proposal.

Forks closed in round 1: file organization (1:1 subroutine-to-script + scripts/lib/ — both positions converged), partial-render architecture (typed state + two-layer detection — Codex's framing won; Claude's safety net retained), shared-helper layout (scripts/lib/ folder — Codex's framing won), test-strengthening for content-hash + schema drift + EBUSY retry (Codex's tightenings adopted).

Forks still open after round 1: none. Both positions are now fully complementary; synthesis can lock the implementation contract without escalation.

## Addendum Log

- 2026-05-09: Initial independent implementation position written from `implementation/plan.md` (just-seeded execution brief inheriting from approved `planning/plan.md`) and inherited decision context. Did not read `implementation/codex.md`. Seven adoptable enrichments recorded (URL-context escape; HTML-comment escape; id-attribute escape; risk-rule asymmetry; field rename; Phase 4 reorder; Phase 3 immediate scan); eleven execution risks logged; one simpler alternative considered and rejected as default with two fallback alternatives noted.
