# Planning Brief

Imported seed: `issues/open/launch-redirect-continuity.md`

## User Intent Snapshot

- Requested change: For rebuild projects across all website-workspace blueprints, the framework must produce and verify an old-to-new `301` redirect map as a shipped build artifact before go-live, so no previously-live URL returns a 404 after launch — delivered as an opt-in extension that first-time (greenfield) builds simply do not select.
- Outcome sought: Launch URL continuity becomes a framework-owned, gate-enforced deliverable — the platform redirect file is emitted deterministically from an approved mapping and coverage is verified before deploy — instead of depending on an operator hand-authoring `public/_redirects` after the fact.
- Why this matters now: A real `local-business-website` rebuild launched with every prior-site URL 404ing until manual remediation; the crawl inventory needed to prevent that already existed inside the pipeline but was never routed to any redirect-emitting step.
- Constraints and exclusions: Reuse the existing crawler (`test-audit-technical-seo` / crawl inventory); no new crawler. Operator-locked: the redirect-continuity capability is delivered as a framework **extension** (`.claude/extensions/<id>/`) offered through blueprint `extension_points`, not as always-on blueprint phases; it targets **all four website-workspace blueprints** (`local-business-website`, `national-brand-website`, `ecommerce-website`, `technical-seo-fix`); greenfield first-time builds need no crawl and no redirects — they simply do not select the extension. This issue owns the mapping-decisions input contract itself (the unmaterialized IA coverage-reconciliation seed becomes a future producer of that contract, not a dependency). Platform redirects only — never meta-refresh stubs. Consumer-project remediation (the already-hand-fixed site) is out of scope. URLs that never existed on the old site are out of scope (post-launch Search Console territory).
- Decision trigger: Planning must settle the extension's phase composition and attach points per blueprint, which skill owns emission and which owns the coverage gate, the canonical format/path of the inventory and mapping-decisions artifacts, and how the coverage gate binds to build/deploy phases that run outside the extension's own inserted phases. All settled below; this brief awaits approval.

## Observed Symptom

On a `local-business-website` rebuild of an existing live site, the launched site returned `404` on the previous site's URLs until an operator manually hand-authored the platform redirect file. No phase, gate, or handoff in the blueprint produces or verifies an old-to-new redirect map. The crawl inventory needed to build one was collected during the `info-gathering` phase but is never routed to any redirect-emitting step, so launch URL-continuity depends entirely on a human remembering to run the audit and write the file by hand.

## Expected Behavior

For rebuild projects, before the deploy phases (`deployment-prep` at phase 27 and later), the blueprint produces a verified old-to-new `301` map as a shipped artifact covering every existing-site URL that returned `200`, and fails the launch if any crawled `200` URL is left without an explicit disposition. The operator resolves genuinely ambiguous mappings at a review gate; the framework owns capturing the inventory, proposing the map, emitting the file, and enforcing coverage. For greenfield projects (no existing site), the extension is simply not selected and the walk is unchanged.

## Violated Framework Intent

The blueprint's build-to-deploy contract implicitly promises a correct production site. For a site that replaces an existing live one, "correct" includes URL continuity. The blueprint owns the full build and deploy path but has no phase that owns redirect continuity. The deploy skill (`dev-cf-workers-deploy` in this blueprint) creates only the canonical-host redirect (`connectors/canonical-redirect`); it never creates old-to-new content redirects. Meanwhile `dev-build-astro`'s `verify-404` gate bans meta-refresh redirect stubs — the framework already mandates that redirects live at the platform layer — yet nothing in the framework produces that platform redirect file.

## Broken Systemic Contract

No blueprint phase owns "old-to-new URL continuity" as a launch deliverable. Concretely, the pipeline lacks: an input slot for an old-URL inventory into a redirect step; a redirect-map emitter that writes the platform redirect file; a coverage verification gate; and any automatic content redirect (only the deploy-time canonical-host redirect is created). A replacement site can pass every existing gate and still launch with every old URL 404ing. The cross-phase redirect-continuity promise must be declared and enforced; because blueprint `## Phase Contracts` tables validate only baseline phase names, the declaration lives in the extension's own `extension.md` `### Coverage` table (see Doc/Code Tensions).

## Scope

Affects every rebuild routed through any website-workspace blueprint that deploys a replacement for an existing live site. Operator-locked scope: all four website-workspace blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`, `technical-seo-fix`) receive the redirect-continuity extension offer. Greenfield first-time builds are unaffected — they do not select the extension.

Concrete surfaces this plan touches:

| Surface | Change |
|---------|--------|
| New `.claude/extensions/redirect-continuity/extension.yaml` + `extension.md` | Six inserted phases, `contributions: []`, full `### Coverage` table |
| `extension_points` in all four website-workspace blueprints | New offer after `development-page-assembly` (three build blueprints); first `extension_points` block after `apply-approved-fixes` in `technical-seo-fix` |
| `test-audit-technical-seo` | New targeted inventory-normalization subroutine producing the canonical existing-URL inventory |
| New `.claude/skills/dev-build-redirects/` | Proposal and emission scopes over the versioned redirect artifact contract; owns no build execution |
| `dev-build-astro` | Reused unchanged via its existing `phases/build-verify` scope for the extension's rebuild phase; no new gate registered |
| `test-verify` | New deterministic `verify/redirect-continuity` subroutine + script + fixtures |
| `.claude/workflow/skill-dependencies.yaml` | New producer/consumer edges for inventory and redirect-map artifacts |
| `.spec/workspaces/website/deliverables/{testing,development}/redirect-continuity/[project]/` | Canonical versioned JSON artifacts with colocated schemas |

## Non-Goals

- No new crawler; reuse `test-audit-technical-seo` / the existing crawl inventory. Operator-locked: `test-audit-technical-seo` is the inventory producer (a crawl scope emitting a declared existing-site inventory artifact).
- No always-on blueprint phases: the capability ships as an opt-in extension; blueprints gain only `extension_points` offers, never mandatory rebuild steps.
- No globally registered verification gates: walks that do not select the extension gain no new gate, input, or phase — not even a self-passing one.
- No second build owner: the new `dev-build-redirects` skill never executes a project build; rebuilds run through `dev-build-astro`'s existing build scope.
- No blocking on the IA existing-site coverage-reconciliation work. Operator-locked: this issue defines the mapping-decisions input contract itself; a hand-authored decisions file satisfies it today, and the future IA reconciliation issue becomes a producer of the same contract.
- No blueprints outside the website workspace.
- No consumer-project remediation (the affected site's `_redirects` is already hand-fixed).
- No redirecting of URLs that never existed on the old site (Search Console, post-launch).
- No meta-refresh redirect stubs, ever (consistent with the `verify-404` gate).
- No Bulk Redirects fallback: exceeding the Cloudflare static-rule cap fails closed with counts and affected URLs; it does not silently switch delivery mechanisms.

## Deliverables

- A redirect-continuity extension at `.claude/extensions/redirect-continuity/` (`activation_mode: insert-or-skip`, `contributions: []`) with six inserted phases: `redirect-inventory-crawl` → `redirect-map-proposal` → `redirect-map-review` (manual checkpoint) → `redirect-map-emission` → `redirect-rebuild` → `redirect-continuity-verify`; offered via `extension_points` in all four website-workspace blueprints.
- An existing-site URL inventory contract (versioned JSON, colocated schema) produced by a new `test-audit-technical-seo` inventory-normalization subroutine and declared in `.claude/workflow/skill-dependencies.yaml`.
- A mapping-decisions contract owned by this issue: canonical versioned JSON with a closed disposition set (`live-route`, `redirect`, `merged`, `external`, `excluded`, `unresolved`); a hand-authored YAML file is an accepted authoring surface, normalized and schema-validated once into the canonical JSON before proposal; future IA reconciliation work produces the same contract.
- A `dev-build-redirects` skill with separate proposal and emission scopes: proposal merges inventory + decisions + final built route set into a proposed map (identity where unchanged, flagged where unresolved); emission deterministically writes `public/_redirects` from the approved map.
- An operator review checkpoint (`redirect-map-review`, `skill: manual`, `checkpoint: true`) requiring an explicit disposition for every crawled `200` URL, surfacing each `excluded` `200` URL item-by-item, and freezing the approved map with zero `unresolved` entries.
- A rebuild phase reusing `dev-build-astro`'s existing build scope so the emitted file ships inside `dist/`, followed by a blocking `test-verify` `verify/redirect-continuity` phase proving coverage, byte-equal `dist/_redirects`, valid terminal targets, no chains/loops/duplicate sources/non-`301` rules, and Cloudflare rule-budget compliance.
- The full cross-phase promise declared in the extension's `extension.md` `### Coverage` table; blueprint edits limited to valid `extension_points` offers.
- Greenfield no-op behavior verified: a walk that does not select the extension is byte-identical — no new inputs, phases, gates, or artifacts.

## Inputs Reviewed

- Seed report `issues/open/launch-redirect-continuity.md` (imported; source of intent, symptom, direction).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus one rebuttal round each; synthesized here.
- `.claude/docs/reference-index.md` (partial: Skills section rows relevant to this issue plus targeted greps; Workflow/Hooks sections not fully read).
- `.claude/docs/llm-context.md` (full), `.claude/docs/framework-overview.md` (deliverables convention), `.claude/docs/extensions.md`.
- All four website-workspace blueprints, `dev-cf-workers-deploy`, `dev-build-astro` (SKILL.md, `verification-gates.json`, `verify-404.js`, subroutine partitions), `test-audit-technical-seo` (SKILL.md, `whole-skill-crawl.md`), `test-verify`, `skill-dependencies.yaml`, `extension-composition.md`, extension schema and live `journey-strategy-buildout` manifest, and the extension/contract verifier hooks.
- [Cloudflare Workers Static Assets — Redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) (platform `_redirects` semantics, 2,000-static-rule cap, Worker-code exclusion).

## Findings

- The `local-business-website` blueprint deploys through `dev-cf-workers-deploy` (phases 27, 28, 31), not `dev-cf-pages-deploy` as the seed asserts; the canonical-host redirect lives in `dev-cf-workers-deploy`'s `connectors/canonical-redirect`.
- `verify-404.js` rejects `http-equiv="refresh"` stubs (confirmed in code), so the platform-redirect-only constraint is already enforced on the format side.
- `info-gathering` is a manual, user-actor checkpoint phase; no crawl-inventory output path is declared anywhere in `skill-dependencies.yaml`. The seed's `.temp/info-gathering/` path is consumer-project practice, not a framework contract.
- The extension runtime splices each selected extension's entire `phases[]` sequence contiguously after the offering blueprint's declared `after_phase`; the manifest carries no attach point of its own, so per-blueprint attach points are structurally supported, but an extension attached before development cannot place any of its own phases after a later baseline build phase (`extension-composition.md` Effective Sequence Derivation).
- The extension verifier requires every `contributions[].target_phase` to exist in every attaching blueprint (`test-extension-verify-gates.ts#contributionSubroutineFindings`); `technical-seo-fix` shares no build-phase names with the three build blueprints, so a four-blueprint extension must ship `contributions: []`.
- Blueprint `## Phase Contracts` rows are validated against the blueprint's own baseline `phases[]` (`phase-contracts-coverage.ts#checkUnknownPhases`); extension-internal boundaries belong in `extension.md`'s `### Coverage` table.
- `technical-seo-fix` is a five-phase targeted-remediation consumer (`deliverable-discovery` → `review-and-plan` → `apply-approved-fixes` → `verify-applied-fixes` → `consumption-finalize`) with no deploy phase; its continuity proof completes before `verify-applied-fixes`, not before a go-live.
- `dev-build-astro` already owns production build execution and dist verification via its `phases/build-verify` subroutine; project-specific outputs are documented under `.spec/workspaces/<name>/deliverables/` (framework-overview Workspace Deliverables).
- Cloudflare Workers Static Assets serves `public/_redirects` copied into the built assets directory, caps it at 2,000 static rules, and does not apply it to requests handled by Worker code.

## Judge Synthesis

Both consultants agreed on the spine: one self-contained extension, `contributions: []`, `test-audit-technical-seo` as inventory producer, an extension-inserted manual checkpoint for review, deterministic emission with explicit `301`s and Cloudflare fail-closed limits, versioned JSON artifacts with colocated schemas, new `skill-dependencies.yaml` edges, and extension-owned Coverage rows instead of blueprint Phase Contracts edits. Four real forks remained; resolutions:

1. **Attach point — late (Codex) over early (Claude).** Claude's early attach (`after_phase: analytics-config`) avoids a second build but can only enforce coverage through a `redirect-coverage` gate registered globally in `dev-build-astro/verification-gates.json` that self-passes on greenfield walks. That executes new logic on walks that never selected the extension and softens the operator-locked "greenfield walks are unchanged by non-selection" guarantee, which the extension runtime otherwise provides for free. The splice contract confirms no middle path exists: an extension's phases insert contiguously at one point, so an early-attached extension cannot own a post-build verify phase. Late attach (after `development-page-assembly` in the three build blueprints, after `apply-approved-fixes` in `technical-seo-fix`) keeps everything — including the blocking verify — inside selected-only inserted phases, and proposes the map against final built routes rather than planned routes. Cost accepted: one additional full build per extension-selected walk.
2. **Emission ownership — Codex's new skill, minus build execution (merged).** Redirect-map proposal and emission are an independently requestable deliverable with their own schema, review lifecycle, and platform rules — a clean fit for a new `dev-build-redirects` skill under the framework's skill-scoping gates. But Codex's shape had that skill also "execute the project's ordinary build command," creating a second build owner in parallel with `dev-build-astro`. Claude's rebuttal stands: build execution stays with `dev-build-astro`. Resolution: split Codex's `redirect-map-emission` phase in two — `redirect-map-emission` (`dev-build-redirects` writes `public/_redirects` only) and `redirect-rebuild` (`dev-build-astro`, existing `phases/build-verify` scope). Verification of the byte-equal `dist/_redirects` moves into the final `test-verify` phase.
3. **Gate binding — extension-internal `test-verify` phase (Codex).** Follows from fork 1: no `verification-gates.json` registration, no blueprint change beyond the offer. `test-verify`'s narrow cross-artifact purpose is the existing home for the deterministic proof; one script, one fixture set.
4. **`excluded` on crawled-`200` URLs — allowed with explicit review (Claude).** Deliberately dropped pages (thin, duplicate, legally removed) are a legitimate human decision; a schema ban would force junk redirects just to satisfy the gate. Control is placement, not prohibition: `excluded` on a `200` URL must be explicit in the decisions contract, is surfaced item-by-item at `redirect-map-review`, and appears as a visible list in the coverage report. Only `unresolved`/unclassified crawled-`200` URLs block.
5. **Artifact paths and formats — Codex's convention, Claude's authoring surface (merged).** Canonical artifacts live under `.spec/workspaces/website/deliverables/{testing,development}/redirect-continuity/[project]/` per the documented workspace-deliverables convention; all machine-consumed artifacts are versioned JSON with colocated schemas. The operator-locked hand-authorability of mapping decisions is preserved via an accepted YAML authoring file that is normalized and schema-validated once into the canonical JSON before proposal.

The review-gate fork (checkpoint phase vs in-skill HALT) was not contested: both positions use an extension-inserted `skill: manual`, `checkpoint: true` phase, the framework's established operator-decision primitive.

## Decision

Ship redirect continuity as one late-attached, self-contained, six-phase extension:

- **Extension** `.claude/extensions/redirect-continuity/` — `activation_mode: insert-or-skip`, `contributions: []`, phases in order:
  1. `redirect-inventory-crawl` — `test-audit-technical-seo`, new inventory-normalization subroutine over the still-live old site → `existing-url-inventory.json` (source origin, crawl timestamp, entries with original URL, normalized path, final status, final canonical URL).
  2. `redirect-map-proposal` — `dev-build-redirects` proposal scope over inventory + normalized mapping decisions + final built route set → `proposed-redirect-map.json` (identity where unchanged; `live-route`/`redirect`/`merged`/`external`/`excluded` applied from decisions; everything else `unresolved`).
  3. `redirect-map-review` — manual checkpoint: every crawled `200` URL gets an explicit disposition; each `excluded` `200` URL surfaced individually; approved map frozen with zero `unresolved` entries → `approved-redirect-map.json`.
  4. `redirect-map-emission` — `dev-build-redirects` emission scope → `public/_redirects`: sorted by normalized source path, exact-pair deduped, source collisions rejected, explicit `301` codes, slash/no-slash variants only for path-like sources (none for root or file-like paths), fail-closed above 2,000 emitted lines with counts and affected URLs.
  5. `redirect-rebuild` — `dev-build-astro` existing build scope (`phases/build-verify`); the only build executor.
  6. `redirect-continuity-verify` — `test-verify`, new deterministic `verify/redirect-continuity` subroutine: blocks on any unclassified crawled-`200` URL, missing or non-byte-equal `dist/_redirects`, invalid or non-terminal target, chain, loop, duplicate source, non-`301` rule, rule-budget overflow, or Worker-code-served covered path; reports excluded-`200` URLs as a visible non-blocking list in `coverage-report.json`.
- **Attach points**: `after_phase: development-page-assembly` in `local-business-website`, `national-brand-website`, `ecommerce-website`; `after_phase: apply-approved-fixes` in `technical-seo-fix` (its first `extension_points` block).
- **Artifacts** under `.spec/workspaces/website/deliverables/`: `testing/redirect-continuity/[project]/existing-url-inventory.json`; `development/redirect-continuity/[project]/{mapping-decisions.json, proposed-redirect-map.json, approved-redirect-map.json, coverage-report.json}`; hand-authored `mapping-decisions.yaml` accepted and normalized once into the canonical JSON. All machine artifacts versioned JSON with colocated JSON Schemas.
- **Contracts**: producer/consumer edges in `.claude/workflow/skill-dependencies.yaml`; full cross-phase promise in `extension.md` `### Coverage`; blueprint edits limited to the four `extension_points` offers.

## Detailed Checklist

- [ ] Extension packaging
  - [ ] Author `.claude/extensions/redirect-continuity/extension.yaml`: id, `activation_mode: insert-or-skip`, `contributions: []`, the six ordered phases with skills, inputs, outputs, and `checkpoint: true` on `redirect-map-review`, modeled on `journey-strategy-buildout`.
  - [ ] Author `extension.md` with purpose, selection guidance (including when selecting it in `technical-seo-fix` is pointless — fix packs that change no URLs), and a complete `### Coverage` table covering all five internal boundaries plus the final verification boundary.
  - [ ] Add `extension_points` offers: `after_phase: development-page-assembly` in `local-business-website`, `national-brand-website`, `ecommerce-website`; new `extension_points` block with `after_phase: apply-approved-fixes` in `technical-seo-fix`.
  - [ ] Verify offer/selection flows through `admin-select-blueprint` / `admin-select-extensions` (`mapping/extension-selection`) and that insertion honors each blueprint's declared attach point.
- [ ] Inventory contract (`test-audit-technical-seo`)
  - [ ] Add the targeted inventory-normalization subroutine converting SEO Spider crawl exports into `existing-url-inventory.json`.
  - [ ] Define the colocated JSON Schema: source origin, crawl timestamp, entries with original URL, normalized path, final status, final canonical URL, schema version.
  - [ ] Fail loudly with a clear operator message when the old origin is unreachable; never skip silently.
  - [ ] Declare the producer edge in `.claude/workflow/skill-dependencies.yaml`.
- [ ] Mapping-decisions contract (issue-owned)
  - [ ] Define the canonical `mapping-decisions.json` schema with the closed disposition set: `live-route`, `redirect`, `merged`, `external`, `excluded`, `unresolved`; target required for `redirect`, `merged`, `external`; `excluded` valid for crawled-`200` URLs only as an explicit per-URL decision.
  - [ ] Accept a hand-authored `mapping-decisions.yaml`; normalize and schema-validate it exactly once into the canonical JSON before proposal.
  - [ ] Record that future IA coverage-reconciliation work produces this same contract.
- [ ] `dev-build-redirects` skill (new)
  - [ ] Proposal scope: deterministic merge of inventory + decisions + final built route set; identity mapping for unchanged paths; unresolved entries flagged for review; writes `proposed-redirect-map.json`.
  - [ ] Emission scope: deterministic `public/_redirects` from `approved-redirect-map.json` per the Decision's emitter rules; counts final emitted lines and fails closed above the 2,000-rule cap; no build execution anywhere in the skill.
  - [ ] Colocated schemas for proposed map, approved map, and coverage report; all versioned.
  - [ ] Declare consumer/producer edges in `skill-dependencies.yaml`.
- [ ] Review checkpoint
  - [ ] `redirect-map-review` requires explicit disposition for every crawled `200` URL; approved map contains zero `unresolved` entries.
  - [ ] Every `excluded` `200` URL presented item-by-item for operator confirmation before freeze.
- [ ] Rebuild and verification
  - [ ] `redirect-rebuild` phase invokes `dev-build-astro`'s existing build scope; no new gate registered in `verification-gates.json`.
  - [ ] Add `test-verify/subroutines/verify/redirect-continuity.md` plus a deterministic script and fixtures for: pass, unclassified `200` URL, excluded-`200` listing, missing `dist/_redirects`, non-byte-equal `dist/_redirects`, missing target route, external target, duplicate source, redirect chain, loop, non-`301` rule, slash-variant correctness, file-like path handling, rule-budget overflow, and Worker-code-served covered path.
  - [ ] Verifier confirms the deploy configuration keeps covered paths static-assets-served, or fails rather than certify false continuity.
- [ ] Preservation and regression
  - [ ] A walk that does not select the extension is byte-identical in all four blueprints: no new inputs, phases, gates, or artifacts.
  - [ ] Existing `journey-strategy-buildout` offers unchanged; `verify-404` (including the meta-refresh ban), sitemap, and deploy gates unchanged; `dev-cf-workers-deploy` keeps owning only the canonical-host redirect.
  - [ ] Run extension verification, skill scans, `bun run hooks:typecheck`, and full framework verification.

## Acceptance Criteria

- [ ] The redirect-continuity extension exists at `.claude/extensions/redirect-continuity/` with `contributions: []` and is offered via `extension_points` in all four website-workspace blueprints, including a first `extension_points` block in `technical-seo-fix`.
- [ ] Selecting the extension inserts exactly the six phases at the offering blueprint's declared attach point; not selecting it leaves every blueprint walk byte-identical.
- [ ] `test-audit-technical-seo` produces `existing-url-inventory.json` as a declared, schema-validated artifact with a dependency edge in `skill-dependencies.yaml`.
- [ ] The mapping-decisions contract is defined, hand-authorable via YAML, normalized once into canonical JSON; the proposal step emits a proposed map and the review checkpoint blocks until every crawled `200` URL has an explicit disposition and no `unresolved` entry remains.
- [ ] `public/_redirects` is produced deterministically from the approved map per the emitter rules, the project is rebuilt through `dev-build-astro`, and `dist/_redirects` is byte-equal to the source artifact.
- [ ] The `verify/redirect-continuity` phase blocks launch on any unclassified crawled-`200` URL, invalid/non-terminal target, chain, loop, duplicate source, non-`301` rule, stale build artifact, rule-budget overflow, or Worker-code-served covered path, and lists excluded-`200` URLs visibly without blocking on them.
- [ ] Emission uses platform redirects only, never meta-refresh stubs, and never falls back to Bulk Redirects.

## Constraints And Exclusions

- Operator-locked: delivered as an opt-in extension through the framework extension system (`extension_points` + `.claude/extensions/`), never as always-on blueprint phases.
- Operator-locked: all four website-workspace blueprints are in scope; nothing outside the website workspace.
- Operator-locked: `test-audit-technical-seo` owns inventory capture; this issue owns the mapping-decisions contract (future IA reconciliation work becomes a producer, not a dependency); greenfield builds opt out by non-selection.
- Synthesis-locked: `dev-build-redirects` never executes builds; `dev-build-astro` remains the sole build owner; no globally registered gates.
- Does NOT cover the affected consumer project's own redirect file (already hand-fixed; consumer remediation, not framework scope).
- Does NOT re-implement crawling; reuse `test-audit-technical-seo`.
- Does NOT attempt to redirect URLs that never existed on the old site.
- The framework owns inventory capture, map proposal, emission, rebuild, and coverage verification; the operator owns extension selection, ambiguous mapping calls, and exclusion confirmations at the review gate.

## Done Means

A rebuild walked through any website-workspace blueprint with the redirect-continuity extension selected ships a verified, byte-equal platform redirect file inside `dist/` and cannot pass `redirect-continuity-verify` with any crawled `200` URL unclassified, while a walk without the extension selected is completely unaffected.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; first lookup surface (partial read: Skills section rows plus targeted greps).
- `.claude/docs/llm-context.md` - vocabulary source for workspace/blueprint/phase/skill hierarchy, skill-scoping gates, and issue lifecycle terms.
- `.claude/docs/framework-overview.md` - workspace-deliverables path convention grounding the artifact roots.
- `.claude/docs/extensions.md` - extension manifest, contribution, `### Coverage`, and V1-limit rules.
- `.claude/workflow/orchestrator/extension-composition.md` - contiguous splice semantics deciding the attach-point fork.
- `.claude/schemas/extension.schema.yaml` - allowed extension phase and contribution fields.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` - live build/verification/deploy sequences and existing `extension_points`.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` - live remediation sequence; no deploy phase; no existing `extension_points`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - deploy skill; canonical-host redirect ownership (`connectors/canonical-redirect`).
- `.claude/skills/dev-build-astro/SKILL.md` - build ownership; `phases/build-verify` rebuild scope reused by the extension.
- `.claude/skills/dev-build-astro/verification-gates.json` and `scripts/verify-404.js` - existing gate pattern and live meta-refresh stub ban.
- `.claude/skills/test-audit-technical-seo/SKILL.md` and `subroutines/phases/whole-skill-crawl.md` - current crawl scope stopping at raw crawl artifacts.
- `.claude/skills/test-verify/SKILL.md` - deterministic cross-artifact verification owner for the continuity proof.
- `.claude/workflow/skill-dependencies.yaml` - live dependency graph; confirmed absence of crawl-inventory/redirect edges.
- `.claude/hooks/tests/test-extension-verify-gates.ts` - contribution targets must exist in every attaching blueprint.
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` - blueprint contract rows validated against baseline phase names only.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - live extension manifest shape the new extension models.
- `.claude/skills/_shared/subroutines/mapping/extension-selection.md` - extension offer/selection contract.
- [Cloudflare Workers Static Assets — Redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) - platform `_redirects` semantics, 2,000-static-rule cap, Worker-code exclusion.

## Doc/Code Tensions

- Seed anchor `dev-cf-pages-deploy` diverges from the live blueprint: `local-business-website` deploys through `dev-cf-workers-deploy` (phases 27/28/31), and the canonical-host redirect lives in `dev-cf-workers-deploy` `connectors/canonical-redirect`. Resolved term for this issue: `dev-cf-workers-deploy`.
- Seed anchor `issues/P-draft-ia-existing-site-coverage-reconciliation.md` resolves to nothing — the sibling seed does not exist in the repo. Resolved: this issue owns the mapping-decisions contract; that work becomes a future producer.
- Seed asserts crawl inventory is collected into `.temp/info-gathering/`; no framework surface declares that path. The observation is consumer-project practice, not a framework contract; the inventory contract is defined fresh here.
- Seed's `verify-404` and format-side claims confirmed against live `verify-404.js` (`http-equiv="refresh"` rejection present).
- One extension offered by all four target blueprints cannot contribute to blueprint-specific downstream phases: the extension verifier requires every `contributions[].target_phase` to exist in every attaching blueprint, while `technical-seo-fix` shares no build-phase names with the three build blueprints. Resolved: `contributions: []` (adopted in the Decision).
- Blueprint `## Phase Contracts` rows cannot name inserted extension phases: contract parsing validates names only against the blueprint's baseline `phases[]`. Resolved: the redirect-continuity promise lives in `extension.md` `### Coverage`; blueprint contract tables stay untouched.
- `technical-seo-fix` is a targeted remediation consumer, not a build-and-deploy blueprint. Resolved: its extension offer sits after `apply-approved-fixes`, and its continuity proof completes before `verify-applied-fixes`, not before a go-live phase.
- Confirmed this pass with no divergence: contiguous-splice semantics (`extension-composition.md` Effective Sequence Derivation), workspace-deliverables convention (`framework-overview.md` Workspace Deliverables), and `dev-build-astro` `phases/build-verify` build ownership (SKILL.md Subroutines).

## Addendum Log

- 2026-07-23: Issue imported from portable seed `issues/open/launch-redirect-continuity.md` via consult-issue portable seed import flow.
- 2026-07-23: Planning grill round 1 — operator locked extension-based delivery via `extension_points`, all four website-workspace blueprints in scope, `test-audit-technical-seo` as inventory producer, this issue owning the mapping-decisions contract, and greenfield opt-out by non-selection.
- 2026-07-23: Planning synthesis — merged both consultant positions and rebuttals into the six-phase late-attached extension decision; all five forks resolved on evidence; awaiting approval in `P-synth`.
