# Position

The issue should use one self-contained `redirect-continuity` extension, but it should attach late enough to compare the old live site with the final replacement build. Attach it after `development-page-assembly` in `local-business-website`, `national-brand-website`, and `ecommerce-website`, and after `apply-approved-fixes` in `technical-seo-fix`. Those points place the inserted work before the existing render/SEO/deploy checks in the three build blueprints and before remediation verification in `technical-seo-fix`. (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`)

The extension should contain five ordered phases:

1. `redirect-inventory-crawl` — run `test-audit-technical-seo` with a new targeted inventory-normalization subroutine over the still-live old site.
2. `redirect-map-proposal` — run a new `dev-build-redirects` skill in proposal scope against the normalized inventory, the final built-route inventory, and any hand-authored mapping decisions.
3. `redirect-map-review` — a user checkpoint that requires every crawled `200` URL to have an explicit disposition and writes the approved map.
4. `redirect-map-emission` — run `dev-build-redirects` in emission scope, write `public/_redirects`, execute the project's ordinary build command, and require `dist/_redirects` to match the generated source artifact.
5. `redirect-continuity-verify` — run `test-verify` with a new deterministic `verify/redirect-continuity` subroutine and block on any uncovered old `200` URL, missing build artifact, invalid target, redirect chain, loop, duplicate source, non-`301` rule, or Cloudflare rule-budget overflow.

Inserted extension phases are ordinary phases and checkpoints, and the runtime splices the entire manifest sequence after each blueprint's declared attach phase. (`.claude/docs/extensions.md#Manifest Semantics`, `.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`, `.claude/workflow/orchestrator/extension-composition.md#Checkpoint And Verification Phases`)

Keep `contributions: []`. A contribution target must exist in every blueprint that offers the extension; `technical-seo-fix` does not contain the three build blueprints' downstream phase names, so cross-blueprint contributions would fail the live extension verifier. (`.claude/hooks/tests/test-extension-verify-gates.ts#contributionSubroutineFindings`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`)

Do not add this behavior to `dev-build-astro`. That skill owns full Astro builds plus a narrow targeted-change wrapper, while redirect-map proposal and emission are a separately requestable deliverable with their own schema, review lifecycle, and platform constraints. (`.claude/docs/llm-context.md#How Skills Are Scoped`, `.claude/skills/dev-build-astro/SKILL.md#Purpose`, `.claude/skills/dev-build-astro/SKILL.md#Subroutines`) A new `dev-build-redirects` skill is therefore the smallest coherent owner. Deterministic cross-artifact coverage belongs in `test-verify`, whose stated purpose is narrow handoff-driven cross-reference verification. (`.claude/skills/test-verify/SKILL.md#Purpose`)

Extend `test-audit-technical-seo` rather than creating another crawler. Its existing crawl scope currently proves only the timestamped SEO Spider directory, manifest, and raw exports, so it needs one targeted subroutine that converts those exports into the canonical inventory required here. (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md#Crawl Process`, `.claude/skills/test-audit-technical-seo/SKILL.md#Subroutines`)

Use these canonical artifacts:

- `/.spec/workspaces/website/deliverables/testing/redirect-continuity/[project]/existing-url-inventory.json`
- `/.spec/workspaces/website/deliverables/development/redirect-continuity/[project]/mapping-decisions.json`
- `/.spec/workspaces/website/deliverables/development/redirect-continuity/[project]/proposed-redirect-map.json`
- `/.spec/workspaces/website/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json`
- `/.spec/workspaces/website/deliverables/development/redirect-continuity/[project]/coverage-report.json`
- `[project]/public/_redirects` and the byte-equivalent built `[project]/dist/_redirects`

Declare the inventory and approved-map producer/consumer edges in `.claude/workflow/skill-dependencies.yaml`; it presently has only `meta-mapping` and `schema-recommendations` outputs for `test-audit-technical-seo`, with no redirect-continuity artifact. (`.claude/workflow/skill-dependencies.yaml`)

All machine-consumed control artifacts should be versioned JSON with colocated JSON Schemas. `existing-url-inventory.json` should record the source origin, crawl timestamp, and entries with original URL, normalized path, final status, and final canonical URL. `mapping-decisions.json` should use a closed disposition set: `live-route`, `redirect`, `merged`, `external`, `excluded`, or `unresolved`; target is required for `redirect`, `merged`, and `external`, while `excluded` is valid only outside the crawled-`200` coverage set. The approved map must contain no `unresolved` entry.

Cloudflare Workers Static Assets supports a plain-text `_redirects` file in `public/` that is copied into the built static-assets directory, with one `[source] [destination] [code]` rule per line. The platform caps the file at 2,000 static redirects, and the file does not affect requests handled by Worker code. ([Cloudflare Workers Static Assets — Redirects](https://developers.cloudflare.com/workers/static-assets/redirects/)) The live deploy skill confirms that these blueprints deploy static assets from a configured output directory and use a separate connector only for canonical-host redirects. (`.claude/skills/dev-cf-workers-deploy/SKILL.md#Purpose`, `.claude/skills/dev-cf-workers-deploy/SKILL.md#Subroutines`)

The emitter should sort by normalized source path, deduplicate exact pairs, reject source collisions, write explicit `301` codes, and generate slash/no-slash variants only for path-like sources where the variants are distinct. Root and file-like paths must not receive invented variants. The verifier should count the final emitted lines before writing; if the doubled map exceeds Cloudflare's 2,000-static-rule limit, it must block with the required line count and affected URLs. Bulk Redirects should not be introduced as a silent fallback.

Blueprint `## Phase Contracts` tables should not name the inserted extension phases. The live contract parser treats names outside baseline `phases[]` as unknown, while extension definitions carry their own `### Coverage` table. (`.claude/hooks/infrastructure/phase-contracts-coverage.ts#checkUnknownPhases`, `.claude/docs/extensions.md#Authoring Shape`) Put all four internal boundaries and the final verification boundary in `.claude/extensions/redirect-continuity/extension.md`; retain the blueprints' existing baseline handoff rows and change their frontmatter only to add the new offer at the appropriate attach point.

# Recommended Direction

Implement the late-attached, self-contained five-phase extension with no contributions. Reuse `test-audit-technical-seo` for crawl normalization, add `dev-build-redirects` for proposal/emission, and add `test-verify/verify/redirect-continuity` for the blocking proof. This is the only shape that serves all four operator-locked blueprints without invalid contribution targets, while still rebuilding and verifying the shipped `_redirects` artifact before any deploy-capable blueprint reaches deployment.

# Risks

1. **Cloudflare capacity:** slash doubling reduces the practical unique-source ceiling to roughly 1,000 path-like mappings. The phase must fail closed above 2,000 emitted lines; file-only v1 cannot claim universal large-catalog coverage. ([Cloudflare Workers Static Assets — Redirects](https://developers.cloudflare.com/workers/static-assets/redirects/))
2. **Worker-code routing:** `_redirects` does not apply to requests served by Worker code. The verifier must confirm the deploy configuration remains static-assets-served for covered paths, or fail rather than certify false continuity. ([Cloudflare Workers Static Assets — Redirects](https://developers.cloudflare.com/workers/static-assets/redirects/))
3. **Stale old-site evidence:** crawling after the replacement build minimizes route drift but requires the old origin to remain reachable until the extension finishes.
4. **Technical SEO terminology:** `technical-seo-fix` has no deploy phase; its gate can prove rebuilt continuity before remediation verification, not before a blueprint-owned go-live. (`.claude/workspaces/website/blueprints/technical-seo-fix.md`)
5. **Unsafe exclusions:** allowing an old `200` URL to be marked `excluded` would contradict the issue outcome. Schema validation and the coverage gate must reject that state.
6. **Redirect chains and target loss:** a syntactically valid `_redirects` file can still point to another redirect or a missing built route. Coverage must validate terminal destinations, not just source presence.

# Simpler Alternative

For only the three full website-build blueprints, contributions into their identically named phases could wire an earlier proposal into `development-page-assembly`. That is not acceptable for the locked four-blueprint scope because `technical-seo-fix` has different phase names and the verifier requires each contribution target to exist in every attaching blueprint. (`.claude/hooks/tests/test-extension-verify-gates.ts#contributionSubroutineFindings`) The self-contained late extension is simpler at the system level because it avoids separate manifests, optional global gates, and blueprint-specific contribution branches.

# Checklist

- [ ] Add `.claude/extensions/redirect-continuity/extension.yaml` and `extension.md` with the five ordered phases, `contributions: []`, and complete internal Coverage rows.
- [ ] Offer the extension after `development-page-assembly` in the three build blueprints and after `apply-approved-fixes` in `technical-seo-fix`.
- [ ] Add a normalized existing-URL inventory subroutine and schema to `test-audit-technical-seo`.
- [ ] Register the inventory artifact and redirect artifact edges in `.claude/workflow/skill-dependencies.yaml`.
- [ ] Create `dev-build-redirects` with separate proposal and emission scopes over the same versioned artifact contract.
- [ ] Define JSON Schemas for inventory, mapping decisions, proposed map, approved map, and coverage report.
- [ ] Require explicit operator approval and zero unresolved crawled-`200` entries before emission.
- [ ] Emit deterministic explicit-`301` `public/_redirects`, rebuild, and verify byte-equivalent `dist/_redirects`.
- [ ] Add `test-verify/subroutines/verify/redirect-continuity.md` plus a deterministic script and fixtures for pass, uncovered URL, missing target, external target, duplicate source, loop, chain, slash variants, file-like paths, stale build artifact, and rule-budget overflow.
- [ ] Preserve `verify-404`'s meta-refresh prohibition and prove no extension-unselected walk receives new inputs, phases, or gates. (`.claude/skills/dev-build-astro/scripts/verify-404.js`, `.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`)
- [ ] Run extension verification, skill scans, hook typecheck, and full framework verification.

## Rebuttal Addendum

Claude correctly identifies two constraints: attach points must differ for `technical-seo-fix`, and a manual checkpoint is the established shape for operator approval. I also agree that emitting before an existing build would be cheaper than rebuilding. The disagreement is whether that early shape can remain both extension-scoped and valid across all four locked blueprints.

The proposed `seo-validation` contribution is not valid for this extension. The live verifier checks every contribution target against every blueprint that offers the extension, and `technical-seo-fix` has no `seo-validation` phase. (`.claude/hooks/tests/test-extension-verify-gates.ts#contributionSubroutineFindings`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`) Removing that contribution does not solve the larger sequencing gap: an extension's complete `phases[]` sequence is spliced contiguously at one attach point, so an extension attached before development cannot place its own final verifier after a later baseline build phase. (`.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`)

Claude bridges that gap with an always-registered `dev-build-astro` gate that self-passes when the approved map is absent. That weakens the operator-locked opt-in contract. The extension runtime already guarantees that an unselected extension leaves the baseline phase sequence unchanged; a globally registered gate instead executes new logic on greenfield builds and interprets artifact absence as success. (`.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`, `.claude/skills/dev-build-astro/verification-gates.json`) The peer explicitly recognizes this as a loss of byte-identical preservation. The safer tradeoff is the late, self-contained extension: emit `public/_redirects`, run the normal project build once more, then verify `dist/_redirects` in the extension's own final `test-verify` phase. It costs a rebuild, but selection controls the entire capability and no greenfield invocation gains a new gate.

I do not accept folding map proposal and emission into the existing crawl/build skills. `test-audit-technical-seo` currently owns crawl evidence and proves raw crawl outputs; making redirect decisions is a different deliverable from collecting that evidence. (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md#Crawl Process`) `dev-build-astro` is scoped to one Astro site build, while a redirect-map builder is independently requestable, produces one platform-redirect deliverable, and has a separate reason to change when redirect platform rules change. That meets the framework's direct-ask, single-outcome, and single-reason skill gates more cleanly than expanding the Astro builder. (`.claude/docs/llm-context.md#How Skills Are Scoped`, `.claude/skills/dev-build-astro/SKILL.md#Purpose`) `test-verify` remains the existing narrow owner for the cross-artifact proof, so this introduces no new verification mechanism. (`.claude/skills/test-verify/SKILL.md#Purpose`)

The peer's artifact root also departs from the documented workspace convention. `planning_root: .spec/workspaces/website/` identifies the workspace root, but project-specific outputs are documented beneath `.spec/workspaces/<name>/deliverables/`; `.spec/workspaces/website/redirect-continuity/` would create a new sibling convention. (`.claude/docs/framework-overview.md#Workspace Deliverables`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`) The versioned JSON artifacts should therefore stay under the `testing/redirect-continuity/[project]/` and `development/redirect-continuity/[project]/` deliverable paths from my position. YAML can remain an operator authoring surface only if it is normalized and schema-validated once into the canonical JSON decisions contract before proposal.

Finally, blueprint Phase Contracts cannot directly describe the inserted boundaries as Claude's checklist requests. The baseline parser rejects phase names that are absent from that blueprint's own `phases[]`, while extension definitions have a dedicated `### Coverage` table for extension-internal boundaries. (`.claude/hooks/infrastructure/phase-contracts-coverage.ts#checkUnknownPhases`, `.claude/docs/extensions.md#Authoring Shape`) Baseline-only rows would either apply even when the extension is unselected or fail to describe the actual inserted flow. Keep the full redirect promise in `extension.md` Coverage and limit blueprint edits to valid extension offers.

Therefore I retain the five-phase late-attached design with `contributions: []`, a dedicated `dev-build-redirects` producer, and an extension-owned `test-verify` phase. Claude's earlier attach points are preferable only if the framework first gains a selected-extension-only post-build gate or split insertion primitive; neither exists in the live extension contract. (`.claude/docs/extensions.md#V1 Limits`, `.claude/workflow/orchestrator/extension-composition.md#Checkpoint And Verification Phases`)

## Addendum Log

- 2026-07-23: Scaffold created at issue import.
- 2026-07-23: Added Codex's independent planning position from the sharpened brief and live extension, blueprint, crawl, build, verification, and deploy contracts.
- 2026-07-23: Added planning rebuttal round 1 against Claude's early-attach, globally registered gate, existing-skill ownership, and artifact-root recommendations.
