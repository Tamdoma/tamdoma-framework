# Planning Brief

Imported seed: `issues/open/launch-redirect-continuity.md`

## User Intent Snapshot

- Requested change: For rebuild projects across all website-workspace blueprints, the framework must produce and verify an old-to-new `301` redirect map as a shipped build artifact before go-live, so no previously-live URL returns a 404 after launch — delivered as an opt-in extension that first-time (greenfield) builds simply do not select.
- Outcome sought: Launch URL continuity becomes a framework-owned, gate-enforced deliverable — the platform redirect file is emitted deterministically from an approved mapping and coverage is verified before deploy — instead of depending on an operator hand-authoring `public/_redirects` after the fact.
- Why this matters now: A real `local-business-website` rebuild launched with every prior-site URL 404ing until manual remediation; the crawl inventory needed to prevent that already existed inside the pipeline but was never routed to any redirect-emitting step.
- Constraints and exclusions: Reuse the existing crawler (`test-audit-technical-seo` / crawl inventory); no new crawler. Operator-locked: the redirect-continuity capability is delivered as a framework **extension** (`.claude/extensions/<id>/`) offered through blueprint `extension_points`, not as always-on blueprint phases; it targets **all four website-workspace blueprints** (`local-business-website`, `national-brand-website`, `ecommerce-website`, `technical-seo-fix`); greenfield first-time builds need no crawl and no redirects — they simply do not select the extension. This issue owns the mapping-decisions input contract itself (the unmaterialized IA coverage-reconciliation seed becomes a future producer of that contract, not a dependency). Platform redirects only — never meta-refresh stubs. Consumer-project remediation (the already-hand-fixed site) is out of scope. URLs that never existed on the old site are out of scope (post-launch Search Console territory).
- Decision trigger: Planning must settle the extension's phase composition and attach points per blueprint, which skill owns emission and which owns the coverage gate, the canonical format/path of the inventory and mapping-decisions artifacts, and how the coverage gate binds to build/deploy phases that run outside the extension's own inserted phases.

## Observed Symptom

On a `local-business-website` rebuild of an existing live site, the launched site returned `404` on the previous site's URLs until an operator manually hand-authored the platform redirect file. No phase, gate, or handoff in the blueprint produces or verifies an old-to-new redirect map. The crawl inventory needed to build one was collected during the `info-gathering` phase but is never routed to any redirect-emitting step, so launch URL-continuity depends entirely on a human remembering to run the audit and write the file by hand.

## Expected Behavior

For rebuild projects, before the deploy phases (`deployment-prep` at phase 27 and later), the blueprint produces a verified old-to-new `301` map as a shipped artifact covering every existing-site URL that returned `200`, and fails the launch if any crawled `200` URL is left with neither a redirect nor a live route. The operator resolves genuinely ambiguous mappings at a review gate; the framework owns capturing the inventory, proposing the map, emitting the file, and enforcing coverage. For greenfield projects (no existing site), the step is a no-op.

## Violated Framework Intent

The blueprint's build-to-deploy contract implicitly promises a correct production site. For a site that replaces an existing live one, "correct" includes URL continuity. The blueprint owns the full build and deploy path but has no phase that owns redirect continuity. The deploy skill (`dev-cf-workers-deploy` in this blueprint) creates only the canonical-host redirect (`connectors/canonical-redirect`); it never creates old-to-new content redirects. Meanwhile `dev-build-astro`'s `verify-404` gate bans meta-refresh redirect stubs — the framework already mandates that redirects live at the platform layer — yet nothing in the framework produces that platform redirect file.

## Broken Systemic Contract

No blueprint phase owns "old-to-new URL continuity" as a launch deliverable. Concretely, the pipeline lacks: an input slot for an old-URL inventory into a redirect step; a redirect-map emitter that writes the platform redirect file; a coverage verification gate; and any automatic content redirect (only the deploy-time canonical-host redirect is created). A replacement site can pass every existing gate and still launch with every old URL 404ing. Additionally, every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer — a redirect-continuity promise would need such a declared contract; none exists.

## Scope

Affects every rebuild routed through any website-workspace blueprint that deploys a replacement for an existing live site. Operator-locked scope: all four website-workspace blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`, `technical-seo-fix`) receive the redirect-continuity extension offer. Greenfield first-time builds are unaffected — they do not select the extension.

Concrete surfaces needing attention:

| Surface | Gap |
|---------|-----|
| New `.claude/extensions/<redirect-continuity-id>/extension.yaml` | No redirect-continuity extension exists; must define inserted phases and per-phase input contributions (shape modeled on `journey-strategy-buildout`) |
| `extension_points` in all four website-workspace blueprints | `local-business-website`, `national-brand-website`, `ecommerce-website` each declare only the `after_phase: info-gathering` point offering `journey-strategy-buildout`; `technical-seo-fix` declares none — the new extension must be offered at a suitable attach point in each |
| Old-URL inventory contract | Crawl inventory has no declared output contract, canonical path, or producer edge |
| Mapping-decisions contract | No defined format for old-URL → new-route decisions (this issue owns defining it; future IA reconciliation work becomes a producer) |
| A `dev-*` emitter surface (new or extension of `dev-build-astro`) | No producer for the platform redirect file |
| `dev-build-astro` verification gates (`verification-gates.json`) | No coverage gate (every old `200` URL to a redirect or a live route) |
| `dev-cf-workers-deploy` | Creates only the canonical-host redirect (`connectors/canonical-redirect`), not content redirects |
| `.claude/workflow/skill-dependencies.yaml` | No crawl-inventory/mapping-decisions to redirect-emitter dependency edge |
| Blueprint `## Phase Contracts` tables | No declared cross-phase redirect-continuity contract in any of the four blueprints |

## Non-Goals

- No new crawler; reuse `test-audit-technical-seo` / the existing crawl inventory. Operator-locked: `test-audit-technical-seo` is the inventory producer (a crawl scope emitting a declared existing-site inventory artifact).
- No always-on blueprint phases: the capability ships as an opt-in extension; blueprints gain only `extension_points` offers and declared phase contracts, never mandatory rebuild steps.
- No blocking on the IA existing-site coverage-reconciliation work. Operator-locked: this issue defines the mapping-decisions input contract itself; a hand-authored decisions file satisfies it today, and the future IA reconciliation issue becomes a producer of the same contract.
- No blueprints outside the website workspace.
- No consumer-project remediation (the affected site's `_redirects` is already hand-fixed).
- No redirecting of URLs that never existed on the old site (Search Console, post-launch).
- No meta-refresh redirect stubs, ever (consistent with the `verify-404` gate).

## Deliverables

- A redirect-continuity extension at `.claude/extensions/<id>/` (manifest shape modeled on `journey-strategy-buildout`: `activation_mode`, inserted phases, per-phase input `contributions`), offered via `extension_points` in all four website-workspace blueprints.
- An existing-site URL inventory contract (format, canonical `.spec` path) produced by a `test-audit-technical-seo` crawl scope and declared in `.claude/workflow/skill-dependencies.yaml`.
- A mapping-decisions input contract owned by this issue (old URL → new route / merged target / excluded / external), consumable from a hand-authored file today and producible by future IA reconciliation work.
- A redirect-map proposal step producing an old-to-new map (identity where paths are unchanged, mapped/merged classifications where changed, unresolved entries flagged) that stops at an operator review gate for the ambiguous tail.
- A deterministic platform-redirect-file emitter from the approved map, auto-doubling each rule into trailing-slash and non-slash forms, sequenced before build/deploy so the artifact ships inside `dist/`.
- A blocking coverage verification gate: every crawled `200` URL resolves to a redirect or a live route, else the launch fails with the unaccounted URLs listed.
- Declared `## Phase Contracts` entries for the new cross-phase promise in each blueprint that offers the extension.
- Greenfield no-op behavior verified: a walk that does not select the extension is behaviorally unchanged.

## Inputs Reviewed

- Seed report `issues/open/launch-redirect-continuity.md` (imported; source of intent, symptom, direction).
- `.claude/docs/reference-index.md` (partial: Skills section rows relevant to this issue plus grepped rows for `test-audit-technical-seo`, `skill-dependencies.yaml`, `technical-seo-audit` blueprint; Workflow/Hooks sections not fully read).
- `.claude/docs/llm-context.md` (full).
- `.claude/workspaces/website/blueprints/local-business-website.md` (phase list, phase index, extension points, phase-contract rows for info-gathering).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (canonical-redirect connector; go-live pipeline).
- `.claude/skills/dev-build-astro/scripts/verify-404.js` (meta-refresh stub ban confirmed in code).
- `.claude/workflow/skill-dependencies.yaml` (grep: `test-audit-technical-seo` producer entries; no info-gathering crawl-inventory or redirect edges).

## Findings

- The `local-business-website` blueprint deploys through `dev-cf-workers-deploy` (phases 27, 28, 31), not `dev-cf-pages-deploy` as the seed asserts; the canonical-host redirect lives in `dev-cf-workers-deploy`'s `connectors/canonical-redirect`. `dev-cf-pages-deploy` is the satellite-network/pitch deploy skill and is not in this blueprint's phase list.
- `verify-404.js` rejects `http-equiv="refresh"` stubs (confirmed in code), so the platform-redirect-only constraint is already enforced on the format side.
- `info-gathering` is a manual, user-actor checkpoint phase (phase 1). Its handoff contract (`local-business-info-ia-handoff`, PCC-LBW-002) feeds `information-architecture`; no crawl-inventory output path is declared anywhere in `skill-dependencies.yaml`. The seed's `.temp/info-gathering/` path resolves to nothing in the framework — it appears to be a consumer-project observation, not a framework contract.
- The sibling seed the report cites (`issues/P-draft-ia-existing-site-coverage-reconciliation.md`) does not exist anywhere in the repo (checked `git ls-files` and `issues/open/` including `for-later/`). The mapping-decision source this issue is supposed to consume currently has no owner.
- The framework's extension system is the operator-locked delivery vehicle: extensions live at `.claude/extensions/<id>/extension.yaml` with `activation_mode`, their own inserted phases, and per-phase input `contributions` into existing phases (live example: `journey-strategy-buildout`); blueprints offer them via frontmatter `extension_points` (`after_phase` + `extension_ids` allowlist); operator selection flows through `admin-select-blueprint` / `admin-select-extensions` over the shared `mapping/extension-selection` subroutine, which presents only allowlisted ids.
- Website-workspace blueprint inventory: `local-business-website`, `national-brand-website`, `ecommerce-website` each declare exactly one extension point (`after_phase: info-gathering`, offering `journey-strategy-buildout`); `technical-seo-fix` declares no `extension_points` block at all.
- `test-audit-technical-seo` already runs twice in this blueprint (`seo-planning` phase 4, `seo-validation` phase 26 with `validation/crawling-analysis`), and drives the `seo` workspace's `technical-seo-audit` blueprint (crawl → ingest → triage → review → promote), which is the proven propose-review-promote shape the seed recommends mirroring.
- Every cross-phase promise must be declared in the blueprint `## Phase Contracts` section with an owning enforcement layer (per `.claude/docs/llm-context.md` Key Rules); the new redirect-continuity promise must land there.

## Decision Framing

Settled by operator (not re-opened): delivery as an extension via `extension_points`; all four website-workspace blueprints in scope; `test-audit-technical-seo` produces the inventory; this issue owns the mapping-decisions contract; greenfield builds opt out by not selecting the extension.

Open forks for consultants:

1. Where does the extension attach in each blueprint — one attach point per blueprint (e.g. early, near info-gathering, for crawl capture) or split capture-early / emit-late; and how do the four blueprints' differing phase sequences (especially `technical-seo-fix`, which currently declares no `extension_points`) constrain this?
2. Which skill owns emission and which owns the coverage gate — extend `dev-build-astro` (emitter + gate in `verification-gates.json`), keep both inside extension-inserted phases, or a new `dev-*` skill?
3. How does the coverage gate bind to build/deploy phases that run outside the extension's inserted phases — via `contributions` inputs into existing phases, a gate registered in an existing skill's `verification-gates.json`, or a final extension-inserted verification phase before deploy?
4. Where does the operator review gate sit — an extension-inserted checkpoint phase, or an in-skill HALT-based gate?
5. What are the exact inventory and mapping-decisions formats and canonical `.spec` paths?

## Detailed Checklist

- [ ] Extension packaging
  - [ ] Author `.claude/extensions/<id>/extension.yaml` (id, `activation_mode`, inserted phases, `contributions`) modeled on `journey-strategy-buildout`.
  - [ ] Add the extension to `extension_points` in `local-business-website`, `national-brand-website`, `ecommerce-website`, and `technical-seo-fix` (which needs its first `extension_points` block).
  - [ ] Verify offer/selection flows through `admin-select-blueprint` / `admin-select-extensions` (`mapping/extension-selection`).
- [ ] Inventory input contract
  - [ ] Define the existing-site URL inventory format (URL, final status, canonical target at minimum) and its canonical `.spec` path.
  - [ ] Define the `test-audit-technical-seo` crawl scope that produces it, and declare the producer and dependency edge in `.claude/workflow/skill-dependencies.yaml`.
  - [ ] Define the greenfield path: extension not selected → no inventory required, no new gates fire.
- [ ] Mapping-decisions contract
  - [ ] Define the decisions format (old URL → new route / merged target / excluded / external) and canonical path; accept a hand-authored file as a valid source.
  - [ ] Record that future IA coverage-reconciliation work produces this same contract.
- [ ] Redirect-map proposal step
  - [ ] Identity mapping for unchanged paths; mapped/merged classifications for changed paths; unresolved entries flagged.
  - [ ] Operator review gate for the ambiguous tail (mirror the `technical-seo-audit` propose-review-promote shape).
- [ ] Emission
  - [ ] Deterministic platform redirect file from the approved map.
  - [ ] Trailing-slash and non-slash doubling per rule.
  - [ ] Sequenced before build/deploy so the file ships inside `dist/`.
  - [ ] Platform redirects only; no meta-refresh stubs (preserve `verify-404` consistency).
- [ ] Coverage gate
  - [ ] Every crawled `200` URL resolves to an emitted redirect or a live built route.
  - [ ] Failure lists the unaccounted URLs and blocks launch.
  - [ ] Register the gate in the owning skill's `verification-gates.json` with fixtures, per the established gate pattern.
- [ ] Blueprint integration
  - [ ] Attach the extension so emission and the coverage gate complete before each blueprint's deploy phases (`deployment-prep` and later in `local-business-website`; equivalent points in the other three).
  - [ ] Declare the cross-phase promise in each offering blueprint's `## Phase Contracts` section with an owning enforcement layer.
- [ ] Preservation
  - [ ] Walks that do not select the extension are byte-identical in behavior across all four blueprints (no new required inputs, no new blocking gates).
  - [ ] Existing `journey-strategy-buildout` extension offers unchanged.
  - [ ] Existing `verify-404`, sitemap, and deploy gates unchanged.

## Acceptance Criteria

- [ ] A redirect-continuity extension exists at `.claude/extensions/<id>/` and is offered via `extension_points` in all four website-workspace blueprints, including a first `extension_points` block in `technical-seo-fix`.
- [ ] Selecting the extension enables the redirect-continuity flow; not selecting it (greenfield first-time builds) leaves every blueprint walk behaviorally unchanged.
- [ ] `test-audit-technical-seo` produces the existing-site URL inventory as a declared artifact with a canonical path and a dependency edge in `skill-dependencies.yaml`.
- [ ] A mapping-decisions contract is defined and consumable from a hand-authored file; the redirect-map step emits a proposed old-to-new map and stops at an operator review gate for unresolved entries.
- [ ] The platform redirect file is produced deterministically from the approved map, with trailing-slash and non-slash forms, before build/deploy, shipping inside `dist/`.
- [ ] A verification gate fails the launch when any crawled `200` URL lacks both a redirect and a live route, reporting the unaccounted URLs.
- [ ] Emission uses platform redirects only, never meta-refresh stubs.

## Constraints And Exclusions

- Operator-locked: delivered as an opt-in extension through the framework extension system (`extension_points` + `.claude/extensions/`), never as always-on blueprint phases.
- Operator-locked: all four website-workspace blueprints are in scope; nothing outside the website workspace.
- Operator-locked: `test-audit-technical-seo` owns inventory capture as a crawl scope; this issue owns the mapping-decisions contract (future IA reconciliation work becomes a producer, not a dependency).
- Does NOT cover the affected consumer project's own redirect file (already hand-fixed; consumer remediation, not framework scope).
- Does NOT re-implement crawling. Reuse `test-audit-technical-seo` / the existing crawl capability.
- Does NOT attempt to redirect URLs that never existed on the old site.
- The framework owns inventory capture, map proposal, emission, and coverage verification; the operator owns extension selection and ambiguous mapping calls at the review gate.

## Done Means

A rebuild walked through any website-workspace blueprint with the redirect-continuity extension selected ships a verified platform redirect file inside `dist/` before deploy and cannot reach go-live with any crawled `200` URL unaccounted for, while a walk without the extension selected is completely unaffected.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; first lookup surface (partial read: Skills section rows plus targeted greps).
- `.claude/docs/llm-context.md` - vocabulary source for workspace/blueprint/phase/skill hierarchy, phase-contract key rule, and issue lifecycle terms.
- `.claude/docs/framework-overview.md` - configured overview confirming extension, deliverable, verification, and issue-worktree vocabulary.
- `.claude/docs/extensions.md` - extension manifest, contribution, and extension-owned Phase Contracts rules.
- `.claude/workflow/orchestrator/extension-composition.md` - live insertion, attach-boundary, contribution-merge, and checkpoint behavior.
- `.claude/schemas/extension.schema.yaml` - allowed extension phase and contribution fields.
- `.claude/workspaces/website/blueprints/local-business-website.md` - live phase sequence, phase index, extension points, and phase-contract table this issue must slot into.
- `.claude/workspaces/website/blueprints/national-brand-website.md` - live national build, verification, deployment, and extension-point sequence.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` - live ecommerce build, verification, deployment, and extension-point sequence.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` - live targeted-remediation sequence and its absence of a deployment phase.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - live deploy skill for this blueprint; canonical-host redirect ownership (`connectors/canonical-redirect`).
- `.claude/skills/dev-build-astro/SKILL.md` - full-build and targeted-change ownership used to judge redirect-producer placement.
- `.claude/skills/dev-build-astro/scripts/verify-404.js` - live meta-refresh stub ban (format-side redirect constraint).
- `.claude/skills/test-audit-technical-seo/SKILL.md` - current crawl scope and advertised subroutine surface.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` - current crawl outputs stop at raw crawl artifacts.
- `.claude/skills/test-verify/SKILL.md` - deterministic cross-artifact verification owner and current absence of redirect-continuity verification.
- `.claude/workflow/skill-dependencies.yaml` - live dependency graph; confirmed absence of crawl-inventory/redirect edges.
- `.claude/hooks/tests/test-extension-verify-gates.ts` - live proof that each contribution target must exist in every attaching blueprint.
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` - live blueprint contract parser rejects inserted extension phase names as unknown baseline phases.
- `.claude/skills/test-audit-technical-seo/` - existing crawl capability (subroutine partitions observed: batch, finalize, phases, planning, prep, validation); operator-locked inventory producer.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - live extension manifest shape (activation_mode, inserted phases, contributions) the new extension models.
- `.claude/skills/_shared/subroutines/mapping/extension-selection.md` - extension offer/selection contract (allowlist resolution, state write recipe).
- `.claude/workspaces/website/blueprints/` - full website-workspace blueprint set (`local-business-website`, `national-brand-website`, `ecommerce-website`, `technical-seo-fix`) and their `extension_points` declarations.

## Doc/Code Tensions

- Seed anchor `dev-cf-pages-deploy` diverges from the live blueprint: `local-business-website` deploys through `dev-cf-workers-deploy` (phases 27/28/31), and the canonical-host redirect lives in `dev-cf-workers-deploy` `connectors/canonical-redirect`. `dev-cf-pages-deploy` exists but serves satellite-network/pitch deploys. Resolved term for this issue: `dev-cf-workers-deploy`.
- Seed anchor `issues/P-draft-ia-existing-site-coverage-reconciliation.md` resolves to nothing — the sibling seed does not exist in the repo. The mapping-decision source this issue consumes has no current owner; carried into Decision Framing item 4.
- Seed asserts crawl inventory is collected into `.temp/info-gathering/`; no framework surface declares that path. `info-gathering` is a manual phase with no crawl-inventory output contract in `skill-dependencies.yaml`. The observation is consumer-project practice, not a framework contract; the inventory input contract must be defined fresh.
- Seed's `verify-404` and format-side claims confirmed against live `verify-404.js` (`http-equiv="refresh"` rejection present).
- One extension offered by all four target blueprints cannot contribute to blueprint-specific downstream phases: the extension verifier requires every `contributions[].target_phase` to exist in every attaching blueprint, while `technical-seo-fix` shares no build-phase names with the three full website blueprints. Resolved direction for consultant evaluation: prefer a self-contained extension with `contributions: []` and blueprint-specific attach points unless the target set is split.
- The requested blueprint `## Phase Contracts` rows cannot name inserted extension phases under the current verifier because blueprint contract parsing validates names only against the blueprint's baseline `phases[]`; extension-internal boundaries belong in the extension's own `### Coverage` table. Resolved placement: keep extension flow coverage in `extension.md` and do not add misleading baseline rows solely to restate inserted boundaries.
- `technical-seo-fix` is a targeted remediation consumer, not a full build-and-deploy blueprint. It can still offer the operator-locked extension after `apply-approved-fixes`, but its observable completion point is verified rebuilt output before `verify-applied-fixes`, not a go-live phase.

## Addendum Log

- 2026-07-23: Issue imported from portable seed `issues/open/launch-redirect-continuity.md` via consult-issue portable seed import flow.
- 2026-07-23: Planning grill round 1 — operator locked extension-based delivery via `extension_points`, all four website-workspace blueprints in scope, `test-audit-technical-seo` as inventory producer, this issue owning the mapping-decisions contract, and greenfield opt-out by non-selection.
