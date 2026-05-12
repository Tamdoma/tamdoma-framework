# Planning Plan: Hyperframes Pitch Integration

## User Intent Snapshot

**Requested change.** Add a Hyperframes integration to the Tamdoma framework as the rendering engine behind a new `pitch` workspace whose first blueprint produces a client-facing pitch presentation. The deliverable is a polished one-page Astro presentation (deployed under the client's existing site or a standalone subdomain) that interleaves Wiebe-toned text with short Hyperframes-rendered video clips, narrated via ElevenLabs.

**Outcome sought.** Operators can produce a client pitch presentation with one blueprint invocation, reusing framework guarantees (design-system consistency, deterministic outputs, audit logs, checkpoint approvals, per-client brand isolation). Tamdoma itself dogfoods the blueprint to produce its own outbound pitches.

**Why this matters now.** Pitching is the highest-leverage workflow an agency runs and the framework has zero coverage of it today. The seed also exposes a missing primitive: the existing `integrations/` umbrella was authored against one shape (HTTP-runner with `_runner.ts` + session exchange + `agent_api`) and cannot accept a CLI-shellout dependency like Hyperframes without a contract loosening.

**Constraints and exclusions.**
- v1 ships local-render only. Remote/hosted render is v2.
- No HeyGen avatars. Hyperframes compositions + ElevenLabs narration only.
- No temporal reporting system. Re-runs of the same genre for the same client overwrite the same URL.
- One genre per run. Multi-genre composition is v2.
- No universal `admin-update-integration` skill. Each integration updates natively per its own README; the framework does not own a generic update flow in v1.
- v1 does not mutate the end-client's `robots.txt`. Noindex/nofollow is enforced per-page via `<meta>` + `X-Robots-Tag` only.

**Decision trigger.** Both planning consultants (Claude and Codex) write independent positions, exchange one rebuttal round, and the synthesis pass produces the merged execution brief. Planning is approved when the merged plan resolves every fork and the user signs off.

## Scope

**In scope.**

- New workspace `.claude/workspaces/pitch/` with `manifest.yaml` (matching the existing flat `seo/`, `website/`, `landing-pages/` shape) and one blueprint `client-pitch-presentation.md`.
- New skill `.claude/skills/dev-create-pitch/` — one cohesive end-to-end skill (matching the `test-audit-backlink-portfolio` / `dev-cf-pages-deploy` precedent) with partitioned subroutines for outline drafting, mode/voice/asset discovery, composition authoring, narration synthesis, render orchestration, page assembly, and deploy handoff. Skill name follows `naming-convention.md`: 3 tokens after `dev-` prefix, verb-first.
- New sibling skill `.claude/skills/write-draft-pitch-copy/` for Wiebe-toned section copy (PAS, Rule of One, 7 Sweeps), consumed by `dev-create-pitch`'s composition subroutines.
- Loosened `integrations/` contract via a discriminated union AT THE CONTRACT/MACHINERY LAYER, with flat product roots preserved. A new `kind: 'http-runner' | 'cli-shellout'` discriminator is added to `IntegrationConfig` in `integrations/_internal/types.ts`. `validateIntegrationConfig` (`integrations/_internal/config.ts`), `loadRegistry` (`integrations/_internal/registry.ts`), and `verify.ts` are rewritten as discriminated-union dispatchers on **explicit** `kind`. Existing integration roots stay where they are (`integrations/lens/`, `integrations/seo-spider/`, plus the new `integrations/hyperframes/`); product identity does not change. `integrations/lens/config.yaml` and `integrations/seo-spider/config.yaml` are migrated in the same pass to declare `kind: http-runner` explicitly. `integrations/hyperframes/config.yaml` declares `kind: cli-shellout`. A temporary parser bridge may default `kind` to `http-runner` during the migration commit, but the final checked-in state has no default — missing `kind` is a hard validation error after migration. Documentation splits into `integrations/docs/http-runner.md`, `integrations/docs/cli-shellout.md`, and `integrations/docs/README.md` (overview). `integrations/_internal/` splits where ownership is real: `_internal/http-runner/profile.ts`, `_internal/http-runner/session.ts` (moved from `_internal/`), plus a new `_internal/cli-shellout/` subfolder for any CLI-specific helpers; shared slug/status parsing stays at `_internal/` top level. `integrations/docs/add-integration.md` splits its checklist into the two shapes. New `integrations/tests/hyperframes.test.ts` registers a fixture cli-shellout config and confirms `loadIntegrationConfig`, `loadRegistry`, and the verifier all pass. The user's folder-grouping proposal (`integrations/api/<slug>/`, `integrations/cli/<slug>/`) is explicitly rejected for v1: it confuses product identity with execution shape, doesn't extend cleanly to a third shape, and forces a wider migration footprint than the contract/machinery split achieves on its own.
- New `integrations/hyperframes/` carrying `README.md`, `SETUP.md` (Node 22 + Bun reconciliation, FFmpeg, headless Chrome, `npx skills add heygen-com/hyperframes` operator step), `config.yaml` (minimal: `integration: hyperframes`, `status: active`, pinned npm version, default fallback voice), `secret-env.md`. No `index.ts` / `commands/` (no HTTP runner needed). Hyperframes' Claude Code plugin manifest is NOT bundled; operators install it separately per upstream.
- Root `package.json` gains pinned `hyperframes` dependency.
- Promotion of `kit/humanizer-contract/` (currently inside `test-audit-backlink-portfolio/kit/`) to `.claude/skills/_shared/libraries/humanizer-contract/`. Promotion of `libraries/joanna-wiebe-methodology.md` (currently inside `write-draft-landing-copy/libraries/`) to `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`. References inside `write-draft-landing-copy` and (formerly) `test-audit-backlink-portfolio` are updated to the shared path. This honors the framework's '3+ consumer → shared' rule (already 2 consumers; pitch is the 3rd).
- Extension of `dev-cf-pages-deploy` with a required `deploy_mode: 'satellite' | 'pitch'` input (no default) and new subroutines under `phases/per-pitch`, `prep/pick-pitch-hosting-account`, `validation/pitch-preflight`. Inputs gain a `variants:` block discriminated on `deploy_mode`. Satellite-mode required keys (`site_id`, `site_root`, `network_config_path`, `ledger_path`) apply only when `deploy_mode == 'satellite'`. Pitch-mode required keys (`pitch_id`, `pitch_root`, optional `pitch_ledger_path`) apply only when `deploy_mode == 'pitch'`. The existing call site at `.claude/workspaces/seo/blueprints/satellite-network.md`'s `per-site-deploy` phase is migrated in the same pass to pass `deploy_mode: satellite` explicitly. No hidden default; the input manifest catches missing values.
- Framework documentation update. `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, and `integrations/docs/README.md` gain language that explicitly distinguishes HTTP-runner integrations from CLI-shellout integrations, so the pattern is discoverable without re-asking. `.claude/docs/reference-index.md` is updated for every new file in the same pass.
- Browser-policy exception. `.claude/docs/browser-default.md` gains a documented exception block for Hyperframes' internal Puppeteer driver, recording surface / reason / return path / review date per `browser-default.md:51-60`.
- Six day-1 clip-type subroutines under `subroutines/composition/clip-<kind>.md` (`clip-hook-intro`, `clip-cta-outro`, `clip-data-viz`, `clip-site-walkthrough`, `clip-talking-points-reveal`, `clip-before-after-comparison`) plus an open `subroutines/composition/author-bespoke-clip.md` for agent-composed one-offs. v1 ships the bespoke subroutine; operator review checkpoint mandatory.
- Tailwind v4 token bridge subroutine at `subroutines/composition/emit-tailwind-token-block.md`. Co-brand aware (`primary` + `secondary` slots).
- Atomic staged publish. Renders write to `<pitch-root>.staging/`; only on full success does the assembler atomic-swap into the live `/<slug>/` URL. Halt on per-clip render failure leaves the previous successful pitch live and quarantines the failed staging tree to `<pitch-root>.failed.<ISO>/` (mirroring satellite-network's `08-audit.failed.event-<N>/` convention).
- Billable-boundary gate before first ElevenLabs synthesis. Setup phase estimates total character count across all approved-outline narration scripts, surfaces the dollar estimate, and requires explicit operator Y/N (mirrors `dev-cf-domain-purchase`'s pattern).
- Co-brand visibility default per mode. Subfolder mode defaults `primary_only` (no Tamdoma branding visible on the end-client's own domain); subdomain mode defaults `dual_brand`. Operator overrides per pitch via `client-pitch-presentation-config.json`.
- Render concurrency operator-configurable via `client-pitch-presentation-config.json` field `render_concurrency` (default `1`, range `1..4`). Framework's per-site parallelism precedent is phase-level (`parallelizable: true` + `parallel-with: <phase>`), not unit-within-skill; sequential per clip is the conservative default.
- Voice config schema at `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml` with `clone_path: ui | api` (both supported in v1, operator picks at setup). Hybrid key resolver: per-client `api_key_env` first, then `TAMDOMA_ELEVENLABS_API_KEY`, then Kokoro fallback voice.
- Pitch-assets shared deliverable at `.spec/shared/deliverables/pitch-assets/<client-slug>/images/` for operator-uploaded static images consumed by composition subroutines.

**Out of scope.**

- Remote / hosted rendering (Coolify, GitHub Actions, HeyGen hosted).
- HeyGen talking-head avatars.
- Temporal client reporting system.
- Multi-genre pitches in a single run.
- Voice cloning via Kokoro (Kokoro has no clone capability; documented as a limitation).
- Universal `admin-update-integration` skill. Each integration updates natively per its own setup doc.
- Mutation of the end-client's `robots.txt` in subfolder mode. Noindex/nofollow is enforced per-page via `<meta name="robots">` and the CF Pages `_headers` file emitting `X-Robots-Tag: noindex, nofollow` for the pitch URL subtree.
- Lens / seo-spider `config.yaml` retrofits beyond what the loosened umbrella schema requires. If the loosened schema is purely subtractive (required fields shrink), no retrofit is needed.

## Non-Goals

- Establishing a generic external-CLI-tool framework abstraction beyond what Hyperframes needs.
- Promoting `clip-*` composition subroutines to `_shared/subroutines/` in v1. They live inside `dev-create-pitch` until a second consumer appears.
- Building an authoring UI for compositions. Operators author via Hyperframes' own CLI (installed via `npx skills add heygen-com/hyperframes`).

## Deliverables

1. `.claude/workspaces/pitch/manifest.yaml`
2. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
3. `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` (default config: all four checkpoints on, `render_concurrency: 1`, no co-brand overrides)
4. `.claude/workspaces/pitch/schemas/pitch-outline.schema.json`
5. `.claude/workspaces/pitch/schemas/clip-composition.schema.json`
6. `.claude/workspaces/pitch/schemas/voice-config.schema.yaml`
7. `.claude/skills/dev-create-pitch/SKILL.md` with input manifest, partitioned subroutine catalog, validation checklist, and handoff requirements
8. `.claude/skills/dev-create-pitch/kit/quickref.md`
9. `.claude/skills/dev-create-pitch/subroutines/phases/per-pitch.md` (orchestrator subroutine for the end-to-end pipeline)
10. `.claude/skills/dev-create-pitch/subroutines/prep/select-mode.md` (subfolder vs subdomain)
11. `.claude/skills/dev-create-pitch/subroutines/prep/resolve-voice-engine.md` (hybrid resolver: ElevenLabs per-client → framework default → Kokoro fallback)
12. `.claude/skills/dev-create-pitch/subroutines/prep/discover-pitch-sources.md` (cross-workspace artifact discovery)
13. `.claude/skills/dev-create-pitch/subroutines/prep/estimate-narration-cost.md` (billable-boundary gate; halts unless operator Y/N)
14. `.claude/skills/dev-create-pitch/subroutines/composition/draft-pitch-outline.md` (section-by-section outline + clip assignment)
15. `.claude/skills/dev-create-pitch/subroutines/composition/emit-tailwind-token-block.md` (design-token → Tailwind v4 CSS bridge with co-brand slots)
16. `.claude/skills/dev-create-pitch/subroutines/composition/clip-hook-intro.md`
17. `.claude/skills/dev-create-pitch/subroutines/composition/clip-cta-outro.md`
18. `.claude/skills/dev-create-pitch/subroutines/composition/clip-data-viz.md`
19. `.claude/skills/dev-create-pitch/subroutines/composition/clip-site-walkthrough.md`
20. `.claude/skills/dev-create-pitch/subroutines/composition/clip-talking-points-reveal.md`
21. `.claude/skills/dev-create-pitch/subroutines/composition/clip-before-after-comparison.md`
22. `.claude/skills/dev-create-pitch/subroutines/composition/author-bespoke-clip.md` (open agent-composed slot; operator review mandatory)
23. `.claude/skills/dev-create-pitch/subroutines/media/synthesize-narration.md` (batched ElevenLabs synthesis after billable-boundary gate)
24. `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md` (per-clip `npx hyperframes render` shellout, prereq doctor, halt-on-failure)
25. `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` (Astro page assembly, embeds `<hyperframes-player>` per clip, applies per-page noindex meta + `X-Robots-Tag` header config)
26. `.claude/skills/dev-create-pitch/subroutines/finalize/atomic-publish.md` (staging → swap; failure quarantines to `<pitch-root>.failed.<ISO>/`)
27. `.claude/skills/dev-create-pitch/subroutines/finalize/build-deploy-handoff.md` (handoff-JSON builder consumed by the blueprint's `deploy` phase; emits `deploy_mode: pitch` plus `pitch_id` and `pitch_root` inputs; the blueprint phase, not this subroutine, dispatches the deploy skill)
28. `.claude/skills/write-draft-pitch-copy/SKILL.md` + `kit/quickref.md` (consumes shared Wiebe library; produces TTS-friendly narration text + reader-friendly section copy)
29. `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` (promoted from `write-draft-landing-copy/libraries/`)
30. `.claude/skills/_shared/libraries/humanizer-contract/` (promoted from `test-audit-backlink-portfolio/kit/humanizer-contract/`, including all rules, heuristics, exceptions, two-pass-audit, bibliography)
31. Updated `write-draft-landing-copy` references pointing at the shared library
32. Updated `test-audit-backlink-portfolio` references pointing at the shared kit; resolver paths in `validation/anti-ai-smell` and `validation/source-citation-check` adjusted; canonical fixtures continue to validate
33. `integrations/hyperframes/README.md`
34. `integrations/hyperframes/SETUP.md`
35. `integrations/hyperframes/config.yaml` (declares `kind: cli-shellout` explicitly)
36. `integrations/hyperframes/secret-env.md`
37. Rewritten `integrations/docs/README.md` as the overview (former "Locked Config Schema" replaced with a shape-router that links to the two per-shape contract docs)
37a. New `integrations/docs/http-runner.md` (full HTTP-runner contract: `profiles`, `agent_api`, `index.ts`, `commands/{doctor,project,pull,resolve}.ts`, runner-import boundary)
37b. New `integrations/docs/cli-shellout.md` (full CLI-shellout contract: pinned package + binary + SETUP.md + secret-env declaration; no `index.ts`, no `commands/`)
38. Updated `integrations/docs/add-integration.md` (separates HTTP-runner add-checklist from CLI-shellout add-checklist with cross-links to the per-shape contract docs)
38a. Migrated `integrations/lens/config.yaml` declares `kind: http-runner` explicitly (no relying on a default)
38b. Migrated `integrations/seo-spider/config.yaml` declares `kind: http-runner` explicitly
39. Root `package.json` with pinned `hyperframes` version
40. New subroutines under `dev-cf-pages-deploy/subroutines/phases/per-pitch.md` etc. (extending the existing skill with a pitch-mode lane; input manifest gains required `deploy_mode` plus variants discriminated on `deploy_mode: 'satellite' | 'pitch'`)
40a. Updated `integrations/_internal/types.ts` (adds `kind` discriminator + per-shape config blocks to `IntegrationConfig` type as a proper discriminated union)
40b. Updated `integrations/_internal/config.ts` (`validateIntegrationConfig` rewritten as discriminated-union dispatcher on explicit `kind`; a temporary parser bridge may default `kind` to `http-runner` mid-migration but the final commit rejects missing `kind`)
40c. Updated `integrations/_internal/registry.ts` (`loadRegistry` dispatches on `kind`; cli-shellout integrations skip the `index.ts` import and module-shape validation; flat product roots preserved — the walker still discovers direct children of `integrations/`)
40d. Updated `integrations/verify.ts` (registry loop branches on `kind`; cli-shellout integrations are checked for `README.md` + `SETUP.md` + `config.yaml` + `secret-env.md` only; rejects any config that omits `kind` after migration)
40e. New `integrations/tests/hyperframes.test.ts` (fixture cli-shellout config exercises `loadIntegrationConfig`, `loadRegistry`, and `verify.ts`)
40e1. Moved `integrations/_internal/profile.ts` → `integrations/_internal/http-runner/profile.ts` (HTTP-runner-specific ownership)
40e2. Moved `integrations/_internal/session.ts` → `integrations/_internal/http-runner/session.ts` (HTTP-runner-specific ownership)
40e3. New `integrations/_internal/cli-shellout/` subfolder for CLI-shellout-specific helpers if any emerge during implementation drafting (may be empty for v1 if no helpers are needed beyond the discriminated-union dispatcher)
40e4. Updated import paths in `_runner.ts`, `lens/index.ts`, `lens/shared.ts`, `seo-spider/index.ts`, `seo-spider/shared.ts`, and all `commands/*.ts` to point at the new `_internal/http-runner/` paths for `profile.ts` and `session.ts`. Shared slug/status helpers stay at `_internal/` top level; no rename needed for `errors.ts` or `ssh.ts` unless they are HTTP-only.
40f. Updated `.claude/workspaces/seo/blueprints/satellite-network.md` (`per-site-deploy` phase carries `inputs: { deploy_mode: satellite }` after `dev-cf-pages-deploy`'s input manifest makes `deploy_mode` required)
41. Updated `.claude/docs/browser-default.md` with the Hyperframes exception block
42. Updated `.claude/docs/architecture.md` and `.claude/docs/framework-overview.md` to describe the loosened integration umbrella + two integration shapes
43. Updated `.claude/docs/reference-index.md` covering every added / renamed / moved file
44. Updated `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml` schema documented (with the Kokoro-can't-clone caveat prominent)

## Inputs Reviewed

- Imported seed report: `issues/P-draft-hyperframes-pitch-integration.md` (the seed file imported into this issue folder; carried forward into this brief).
- `.claude/docs/reference-index.md` (top-level lookup map).
- `.claude/docs/naming-convention.md` (verb-first, 2-4 tokens after prefix, controlled-verb list).
- `.claude/docs/creating-components.md` (skill creation guide; 5-10 process steps; '3+ consumer → shared' promotion rule).
- `.claude/docs/browser-default.md` (Tier-3 forbidden patterns + documented-exceptions slot at lines 51-60).
- `.claude/workflow/skill-shape-contract.md` (subroutine `<partition>/<name>` two-segment ID rule at lines 36-38).
- `.claude/guides/creating-skills.md` (SKILL.md required sections).
- `.claude/skills/_principles/principles-dev.md` ('Read Before Write', 'Copy Don't Re-Implement').
- `integrations/docs/README.md` (existing HTTP-centric Locked Config Schema).
- `integrations/docs/add-integration.md` (existing add-integration checklist, HTTP-runner-shaped).
- `integrations/lens/config.yaml` (existing HTTP-runner integration shape).
- `integrations/_runner.ts` shape via `integrations/docs/README.md` (runner contract).
- `integrations/_internal/config.ts:47-92` (`validateIntegrationConfig` — hard-requires `profiles` and `agent_api`; the discriminated-union rewrite anchors here).
- `integrations/_internal/types.ts:18-24` (`IntegrationConfig` type shape; the `kind` discriminator lands here).
- `integrations/_internal/registry.ts:67-108` (`loadRegistry` — unconditionally imports `index.ts` for every directory with a `config.yaml`; the `kind`-dispatch rewrite anchors here).
- `integrations/verify.ts:38-48` (per-integration `commands/{doctor,project,pull,resolve}.ts` + `index.ts` assertion loop; the discriminated-union dispatch lands here).
- `integrations/tests/runner.test.ts` (existing integration-test surface; the hyperframes test lands alongside).
- `.claude/workspaces/seo/blueprints/satellite-network.md:40-71` (blueprint phase sequencing precedent: writing skills as their own phases ahead of build/deploy phases; the `per-site-deploy` phase is the call site that must be migrated to pass `deploy_mode: satellite` explicitly).
- `.claude/workspaces/seo/manifest.yaml` and `.claude/workspaces/seo/blueprints/satellite-network.md` (existing flat workspace + blueprint shape; phase-level `parallelizable: true` + `parallel-with: <phase>` parallelism pattern).
- `.claude/workspaces/website/manifest.yaml`, `.claude/workspaces/landing-pages/manifest.yaml`, `.claude/workspaces/global/manifest.yaml` (workspace-name precedent).
- `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` (existing humanizer rules, two-pass-audit, banned-words, em-dash, etc.).
- `.claude/skills/write-draft-landing-copy/SKILL.md` and `libraries/joanna-wiebe-methodology.md` (existing Wiebe library; `default_load: true` pattern).
- `.claude/skills/dev-cf-pages-deploy/SKILL.md:14-27` (current required inputs scoped to satellite-network).
- `issue-series-structure.md` (series folder slug derivation rule; phase-folder parallel-batch rules).

## Framework Anchors

### Skills
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/`
- `.claude/skills/write-draft-landing-copy/SKILL.md`
- `.claude/skills/write-draft-landing-copy/libraries/joanna-wiebe-methodology.md`
- `.claude/skills/dev-cf-domain-purchase/` (billable-boundary precedent)
- `.claude/skills/_principles/principles-dev.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/creating-components.md`
- `.claude/docs/browser-default.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
- `.claude/guides/creating-skills.md`

### Workflow
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator.md`

### Principles
- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-write.md` (referenced for write-draft-pitch-copy)

### Root Artifacts
- `integrations/docs/README.md`
- `integrations/docs/add-integration.md`
- `integrations/lens/config.yaml`
- `package.json`
- `issue-series-structure.md`

## Doc/Code Tensions

- **`integrations/docs/README.md` "Locked Config Schema" vs the seed's required Hyperframes shape.** The doc declares the schema is locked across all integrations; Hyperframes has no `profiles`, no `agent_api`, no `base_url`. Resolution: loosen the umbrella via a `kind: 'http-runner' | 'cli-shellout'` discriminator and rewrite the doc to document both shapes with explicit sub-sections. The doc must be updated in the same pass that adds `integrations/hyperframes/`.
- **`integrations/docs/README.md` is downstream of code that hard-enforces the HTTP-runner shape.** Loosening only the doc is insufficient: `integrations/_internal/config.ts:55-69` hard-requires `profiles` and `agent_api`; `integrations/_internal/registry.ts:74-85` unconditionally imports `index.ts` for every directory with a `config.yaml`; `integrations/verify.ts:38-48` asserts the presence of `commands/{doctor,project,pull,resolve}.ts` plus `index.ts` for every registry entry. Resolution: rewrite `validateIntegrationConfig`, `loadRegistry`, and the verifier as discriminated-union dispatchers in the same pass. Ship `integrations/tests/hyperframes.test.ts` to lock the new behavior. Optional-fields-only loosening is rejected because it lets malformed cli-shellout configs silently fall through HTTP-runner validation.
- **Product identity vs execution shape.** Integration roots like `integrations/lens/`, `integrations/seo-spider/`, and `integrations/hyperframes/` are *product* identities. `http-runner` and `cli-shellout` are *execution shapes*. The user proposed grouping integrations into `integrations/api/<slug>/` and `integrations/cli/<slug>/` subfolders to make the shape visible in the path. Resolution: reject the folder grouping for v1 because it confuses product identity with execution shape (a future product that grows both HTTP and CLI surfaces would need to live in two folders), and adopt Codex's hybrid instead — keep product roots flat at `integrations/<slug>/`, declare explicit `kind` in every checked-in config, split docs into `integrations/docs/http-runner.md` + `integrations/docs/cli-shellout.md`, and split `_internal/` into `_internal/http-runner/` + `_internal/cli-shellout/` where ownership is real. The split lands at the contract/machinery layer; product identity stays stable.
- **`integrations/docs/add-integration.md:7-11` "Files To Add" required list (`index.ts`, `commands/`, `<app>:*` scripts).** This is HTTP-runner-shaped. Resolution: split the checklist into HTTP-runner and CLI-shellout sub-checklists.
- **`browser-default.md:30-34` Tier-3 forbidden patterns (inline `puppeteer`/`playwright` outside `browser-core/`).** Hyperframes' `@hyperframes/engine` drives Puppeteer internally and is exactly the pattern this rule forbids. The doc's `## Documented Exceptions` section at lines 51-60 defines the exception-block shape (surface / reason / return path / review date). Resolution: add a documented exception in the same pass; `framework:verify` must continue to pass.
- **`naming-convention.md:21-31` skill prefix list does not include `marketing` or `pitch`.** The list constrains skill names. Workspace names are not bound by it (`global`, `landing-pages`, `seo`, `website` are all valid workspaces with no matching skill prefix). Resolution: workspace `pitch/` is valid; skill names (`dev-create-pitch`, `write-draft-pitch-copy`) use existing controlled prefixes and verbs.
- **`naming-convention.md` controlled verbs.** `create` is the controlled verb for "make new"; `draft` is the controlled verb for "write content". Resolution: `dev-create-pitch` (correct: `create` is the verb) and `write-draft-pitch-copy` (correct: `draft` is the verb).
- **`skill-shape-contract.md:36-38` two-segment subroutine ID rule.** The seed mixed one-segment shorthand (`subroutines/resolve-narration-engine.md`) with two-segment forms. Resolution: every subroutine in this plan uses `<partition>/<name>`; partitions chosen from the existing informative list (`phases`, `prep`, `composition` (new), `media`, `finalize`, `invoke`). `composition` is added as a new partition under the informative-not-exhaustive rule at lines 38; this is a `_shared/subroutines/README.md` update, not a contract amendment.
- **Workspace folder structure: flat (existing `seo/`) vs nested per-blueprint folders (seed proposed).** Resolution: conform to the existing flat shape. `.claude/workspaces/pitch/manifest.yaml` plus `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` plus `.claude/workspaces/pitch/schemas/*.json` at workspace root. The seed's per-blueprint nested folder is rejected; the schemas folder lives at workspace root, not per-blueprint.
- **`dev-cf-pages-deploy` required inputs scoped to satellite-network (`site_root: seo/satellite-network/<network_id>/<site_id>`).** Resolution: add a *required* `deploy_mode: 'satellite' | 'pitch'` input discriminator (no default) and a `variants:` block in the input manifest. Pitch mode requires `pitch_root`, `pitch_id`, optional `pitch_ledger_path`. Satellite mode's required keys apply only when `deploy_mode == 'satellite'`. The existing satellite-network call site at `.claude/workspaces/seo/blueprints/satellite-network.md:69-72` is migrated in the same pass to pass `deploy_mode: satellite` explicitly. The skill's SKILL.md and `kit/quickref.md` are updated to document both modes. The framework's deploy contract is genuinely generalized — no hidden default magic.
- **`dev-create-pitch` cannot invoke `write-draft-pitch-copy` from a subroutine.** `.claude/workflow/skill-shape-contract.md:42-46` ("Subroutines must not: dispatch to a sibling subroutine [or] spawn another Task/Agent against another skill") forbids it at three layers: platform, permission posture, and contract. Resolution: the blueprint sequences `write-draft-pitch-copy` as its own phase between `outline` and `narration-synthesis`. The dev-skill's composition subroutines consume the approved copy/narration artifacts at known paths under `.spec/workspaces/pitch/<client>/copy/`. Likewise, the deploy handoff is built by a `subroutines/finalize/build-deploy-handoff.md` subroutine (emits the handoff JSON) and dispatched by the blueprint's `deploy` phase, not by an `invoke/` subroutine. The `invoke/` partition is reserved for invoking subordinate recipes/packs (precedent: `.claude/skills/_shared/subroutines/invoke/browser-pack.md`), not sibling skills.
- **`.claude/docs/browser-default.md` exception block vs the live scanner's actual allow-mechanic.** The exception block is the durable audit trail and the return-path declaration, but the live scanner that enforces Tier-3 patterns decides what to allow on file paths and pattern matches, not on prose. Resolution: (a) verify during implementation drafting that no Tamdoma-authored skill, hook, or workflow file mentions `puppeteer` or `playwright` literally — the Hyperframes surface invoked from Tamdoma is `npx hyperframes render`, a shellout, and the literal forbidden strings live only in the third-party npm package's transitive dependencies; (b) if `framework:verify` still flags the integration, ship a narrow, test-covered scanner allowlist entry keyed to `integrations/hyperframes/**` plus the Hyperframes shellout subroutine path under `dev-create-pitch/subroutines/media/`. The allowlist test lives under `.claude/hooks/tests/` and asserts the allowlist matches exactly the Hyperframes-specific surface and rejects an unrelated forbidden-pattern occurrence.

## Findings

1. **The seed's biggest architectural ask isn't Hyperframes — it's loosening `integrations/` in both docs and runtime code.** Without the loosening, no future external dependency that isn't an HTTP API can be brought under the framework umbrella. The umbrella is currently authored exclusively for HTTP-runner-shaped tools (lens, seo-spider) — and the enforcement is downstream of the docs in `_internal/config.ts`, `_internal/registry.ts`, and `verify.ts`. A docs-only relax fails `bun run integrations:verify` and `loadRegistry` for any non-HTTP integration. The synthesis treats the runtime-code rewrite as a first-order workstream alongside the doc rewrite, using a `kind: 'http-runner' | 'cli-shellout'` discriminated union rather than optional fields (optional-fields-only loosening is the trap pattern: malformed cli-shellout configs would silently fall through HTTP-runner validation). Hyperframes is the forcing function; the umbrella relax benefits every future tool of the same shape.
2. **The seed's `admin-update-integration` proposal was framework over-reach for v1.** Each integration has a different upstream cadence and update mechanism. Codifying a single update flow across both HTTP-runner and CLI-shellout shapes — and forcing day-1 acceptance against both `--hyperframes` and `--lens` — would force premature abstraction. The cleaner v1 surface is that each integration documents its own update procedure in its README and the framework offers no generic admin command. Reconsider in v2 if and only if a third integration appears whose update flow overlaps both kinds.
3. **The seed's mega-skill `dev-build-client-report` proposal collides with framework granularity guidance, but the pitch pipeline still fits as one cohesive skill.** Backlink-audit and CF-pages-deploy both precedent one heavyweight skill with deep subroutine trees; the pitch pipeline is similarly cohesive (state flows linearly outline → narration → composition → render → assemble → publish → deploy). The lesson is not to split the pipeline but to name the skill correctly (`dev-create-pitch`, 3 tokens) and to honor the two-segment subroutine ID contract.
4. **Wiebe-toned writing belongs in a `write-*` skill.** Naming-convention.md's controlled verb is `draft` for writing; the precedent is `write-draft-landing-copy`. Authoring pitch copy as `write-draft-pitch-copy` (sibling) is the framework-aligned choice, and promoting the Wiebe library + Humanizer kit to `_shared/` is forced by the third-consumer rule.
5. **Atomic staged publish is the only safe re-run model.** Halt-on-failure mid-render with no atomicity contract risks publishing a partially-broken pitch over a previously-successful one. Staging → swap mirrors the framework's existing fail-quarantine pattern (`08-audit.failed.event-<N>/`).
6. **Billable-boundary gate is non-negotiable.** ElevenLabs is per-character paid. The framework has one precedent (`dev-cf-domain-purchase`'s hard Y/N before live registration); pitch synthesis must mirror it. A misconfigured re-run loop could produce real dollar losses; the gate eliminates that class of failure.
7. **Co-brand visibility by mode is the safe white-label default.** Subfolder mode publishes on the end-client's own domain; defaulting to `primary_only` prevents accidental Tamdoma branding on a white-label client's site. Subdomain mode publishes on a Tamdoma-managed subdomain; `dual_brand` is the honest default there.
8. **robots.txt mutation is unnecessary for v1.** Per-page `<meta name="robots" content="noindex, nofollow">` plus `X-Robots-Tag` in the CF Pages `_headers` file is the simpler, safer enforcement. Mutating an end-client's `robots.txt` is a class of operation the framework should not perform without explicit authorization, and v1 doesn't need it.
9. **The Hyperframes browser exception must be recorded in `browser-default.md`.** Without the recorded exception, `framework:verify` would flag the integration as a Tier-3 violation. The seed claims an exception is authorized; the doc must actually carry it.
10. **The reference-index.md update is mandatory per `tamdoma-merge-issue` contract.** Every added file, every promotion, every renamed surface must land in `reference-index.md` in the same merge pass.
11. **`deploy_mode` is required, not defaulted.** A hidden `deploy_mode: 'satellite'` default would violate the spirit of the framework's input-manifest contract (which exists so the orchestrator and hooks can reject missing required inputs at validation time). The synthesis treats `deploy_mode` as required-with-explicit-migration: the existing call site at `satellite-network.md`'s `per-site-deploy` phase is migrated in the same pass to pass `deploy_mode: satellite` explicitly. The cost is one phase-manifest edit; the invariant gained is that every future call site of `dev-cf-pages-deploy` is self-documenting about which mode it operates in.
12. **The blueprint, not `dev-create-pitch`, sequences `write-draft-pitch-copy`.** The framework's leaf-executor rule forbids a subroutine spawning a Task against another skill (`.claude/workflow/skill-shape-contract.md:42-46`). The blueprint's phase list is the cross-skill ownership boundary, mirroring `satellite-network.md`'s precedent of sequencing `write-pbn-content` → `dev-build-astro` → `dev-cf-pages-deploy` as separate phases. The pitch blueprint sequences `setup` → `outline` → `pitch-copy` (write-draft-pitch-copy) → `narration-synthesis` → `composition` → `render` → `assemble` → `publish` → `deploy` (dev-cf-pages-deploy). The dev-skill's composition subroutines consume the approved write-skill artifacts at known paths under `.spec/workspaces/pitch/<client>/copy/`.
13. **Package identity verification is the first implementation step.** The upstream `hyperframes` npm package may live under `@hyperframes/cli`, `hyperframes`, `@heygen/hyperframes`, or another scope. Pinning the wrong identity bakes the wrong binary into `subroutines/media/render-clip.md`. The implementation pass resolves the canonical npm package name + binary name against the upstream source first, then pins the verified pair in `package.json` and `integrations/hyperframes/config.yaml`.

## Decision Framing

This planning brief locks the following forks (resolved during the AskUserQuestion intake before independent positions were drafted):

| Fork | Locked direction |
|---|---|
| Integration shape for Hyperframes | Loosen `integrations/` umbrella via a `kind: 'http-runner' | 'cli-shellout'` discriminated union at the contract/machinery layer. Product roots stay flat (`integrations/lens/`, `integrations/seo-spider/`, `integrations/hyperframes/`). **Explicit** `kind` in every checked-in config (no permanent default): `lens` and `seo-spider` migrated to declare `kind: http-runner`; `hyperframes` declares `kind: cli-shellout`. Docs split into `integrations/docs/http-runner.md` + `integrations/docs/cli-shellout.md` + `README.md` overview. `_internal/` splits into `_internal/http-runner/` and `_internal/cli-shellout/` where ownership is real; shared slug/status helpers stay at `_internal/` top level. Folder-grouping (`integrations/api/<slug>/`) rejected for v1: confuses product identity with execution shape. |
| Skill granularity | One cohesive `dev-create-pitch` skill with deep partitioned subroutines, plus sibling `write-draft-pitch-copy` for Wiebe-toned copy. No mega-skill that owns writing. |
| `admin-update-integration` | Out of scope for v1. Each integration updates natively per its own README. Re-evaluate in v2. |
| Series folder slug | `hyperframes-pitch-integration/` (strict-derivation rule from `issue-series-structure.md:36`). |
| Workspace name | `pitch/`. |
| Subroutine partition strategy | Phase-aligned existing partitions plus new `composition/` partition. |
| Voice clone path | Both UI and API in v1; operator picks via `clone_path: ui \| api` per voice config. |
| Embed default | `<hyperframes-player>` web component. |
| Re-run safety | Atomic staged publish; halt-on-render-failure quarantines staging to `<pitch-root>.failed.<ISO>/`; previous live pitch remains untouched. |
| Billable gate | Hard Y/N before first ElevenLabs synthesis, character-count estimate surfaced. |
| Co-brand visibility | Per-mode default (subfolder=`primary_only`, subdomain=`dual_brand`) + operator override per pitch. |
| Hyperframes plugin manifest | Not bundled. `SETUP.md` documents `npx skills add heygen-com/hyperframes`. |
| Deploy path | Extend `dev-cf-pages-deploy` with new pitch-mode subroutines and a *required* `deploy_mode: 'satellite' | 'pitch'` input (no default) plus a `variants:` block in the input manifest. Migrate `satellite-network.md`'s `per-site-deploy` phase to pass `deploy_mode: satellite` explicitly in the same pass. |
| Cross-skill ownership boundary | Blueprint phases dispatch sibling skills; subroutines never spawn Tasks against another skill (`.claude/workflow/skill-shape-contract.md:42-46`). `write-draft-pitch-copy` is its own blueprint phase between `outline` and `narration-synthesis`. The deploy handoff is built by `dev-create-pitch/subroutines/finalize/build-deploy-handoff.md` and dispatched by the blueprint's `deploy` phase. |
| Browser-policy enforcement | Documented exception block in `browser-default.md` is the durable audit trail. Verify no Tamdoma-authored file mentions `puppeteer`/`playwright` literally. If `framework:verify` still flags, ship a narrow, test-covered scanner allowlist keyed to `integrations/hyperframes/**` and `dev-create-pitch/subroutines/media/render-clip.md`. The allowlist test lives under `.claude/hooks/tests/`. |
| Package identity verification | Resolve canonical npm package name + binary name against the upstream `heygen-com/hyperframes` source as the first implementation step. Pin the verified pair in `package.json` and `integrations/hyperframes/config.yaml`. The Hyperframes CLI invocation in `subroutines/media/render-clip.md` matches the verified binary name. |
| robots.txt mutation | Not performed. Per-page meta + `X-Robots-Tag` header only. |
| Render concurrency | Operator-configurable; default `1` (sequential), max `4`. |
| Blueprint name | `client-pitch-presentation`. |
| Mode selection | Operator-explicit during setup phase via `AskUserQuestion`. |
| Pitch copy skill | Sibling `write-draft-pitch-copy`. Promote Wiebe methodology library + Humanizer kit to `_shared/libraries/`. Update `write-draft-landing-copy` references to the shared path; update `test-audit-backlink-portfolio` references to the shared kit. |
| Bun/Node reconciliation | Document operator dual-install in `SETUP.md`. Framework code runs via Bun; Hyperframes shellouts run via Node 22. |
| Narration synthesis order | Batch up front after the billable-boundary gate. |
| Dogfood mode | Always operator's choice; setup phase warns the operator when subfolder mode is selected but the workspace's `website/` deliverable doesn't exist (Tamdoma's current state). |
| `agent-composed` clip subroutine | Shipped in v1 as `subroutines/composition/author-bespoke-clip.md` with mandatory operator review checkpoint. |

Open decisions resolved by synthesis (formerly punted to implementation):

- **Partition naming.** Resolved: `composition/` is the new partition. Both consultants converged; documented in `_shared/subroutines/README.md` as an informative-list addendum (not a contract amendment per `.claude/workflow/skill-shape-contract.md:38`).
- **Workspace scope.** Resolved: `scope: named` matches the `website`/`seo`/`landing-pages` precedent.
- **Schema-version policy.** Resolved: `_schema_version: "0.1.0"` ships in v1; raise to `1.0.0` after the first successful dogfood run.
- **Dogfood-mode warning.** Resolved: `subroutines/prep/select-mode.md` runs `AskUserQuestion` at setup, warns when subfolder is selected but no `website/` deliverable exists, and lets the operator switch to subdomain or scaffold `website/` first.
- **Loosened doc section naming.** Resolved: `integrations/docs/README.md`'s former "Locked Config Schema" is rewritten as "Integration Shapes" with two sub-sections, "HTTP-Runner Integrations" and "CLI-Shellout Integrations", each anchored to the runtime discriminator value.

## Judge Synthesis

Both consultants converged on the architectural shape during the rebuttal exchange. The independent positions started with three substantive divergences; the rebuttal rounds resolved all three. The synthesis records each resolved fork plus the alignment confirmations.

### Resolved forks

**Fork 1 — Integration loosening scope: docs-only vs docs + runtime code.** Claude's independent position acknowledged the runtime risk under `# Risks` item 1 but left the doc rewrite as the primary deliverable. Codex's independent position correctly elevated the runtime code (`_internal/config.ts`, `_internal/types.ts`, `_internal/registry.ts`, `verify.ts`) to a first-order workstream and proposed a discriminated union. Claude's rebuttal addendum conceded and enumerated every runtime surface line-anchored. Synthesis: the runtime rewrite is part of Workstream E's primary deliverables.

**Fork 1b — Encoding the shape distinction: kind discriminator only, folder grouping, or hybrid (re-opened during synthesis review).** The user proposed during synthesis review that integrations be grouped into per-shape subfolders (`integrations/api/<slug>/`, `integrations/cli/<slug>/`) for operator discoverability. Claude's re-open addendum analyzed the tradeoff and leaned discriminator on framework-idiom and migration-footprint grounds while acknowledging operator clarity as a real win. Codex's response proposed a hybrid: keep integration roots flat at `integrations/<slug>/` (product identity is stable), but split the *contract layer* — explicit `kind` in every config (no permanent default), per-shape doc files (`docs/http-runner.md` + `docs/cli-shellout.md`), per-shape `_internal/` subfolders (`_internal/http-runner/` + `_internal/cli-shellout/`). Codex's three load-bearing reasons: (1) product identity (`lens`, `seo-spider`, `hyperframes`) is distinct from execution shape (`http-runner`, `cli-shellout`) and shouldn't be conflated in the path; (2) a future single product that grows both HTTP and CLI surfaces extends as a config-level branch, not as a folder migration; (3) the framework's idiom is "flat identity + encoded kind" (skills use prefixes, workspaces are flat). Synthesis: Codex's hybrid is the best framework-fit and is adopted. The user's intuition that the API-vs-CLI mental split needs to be visible is preserved at the contract layer (split docs + split `_internal/`) without paying the product-folder migration cost.

**Fork 2 — Loosening shape: optional HTTP fields vs `kind` discriminated union.** Claude's independent position proposed "HTTP-runner-specific fields become per-shape optional." Codex argued that optional fields accidentally recreate fallback behavior — a malformed cli-shellout config would silently fall through HTTP-runner validation. Claude's rebuttal addendum conceded and adopted `kind: 'http-runner' | 'cli-shellout'`. Codex's synthesis-review addendum further tightened this: `kind` must be *explicit* in every checked-in config, with no permanent default. A temporary parser bridge during the migration commit is acceptable; the final committed state rejects missing `kind` as a hard error. Synthesis: the discriminator is the canonical shape in both docs and code, with explicit `kind` declared on `lens`, `seo-spider`, and `hyperframes` configs.

**Fork 3 — `deploy_mode` required vs defaulted.** Claude's independent position and rebuttal addendum proposed defaulting `deploy_mode` to `'satellite'` to preserve existing call-site behavior. Codex's rebuttal addendum argued this is a compatibility shortcut that creates hidden behavior; the framework's input-manifest contract exists precisely so missing required inputs are caught at validation time, not silently defaulted. Claude's rebuttal-of-rebuttal conceded: `deploy_mode` is required, no default. The migration cost is one edit to `satellite-network.md`'s `per-site-deploy` phase. Synthesis: `deploy_mode` is a required input; the satellite-network blueprint phase is migrated in the same pass.

**Fork 4 — Cross-skill ownership: subroutine-invoke vs blueprint-phase dispatch.** Claude's independent position described `dev-create-pitch`'s composition subroutines "invoking `write-draft-pitch-copy` via the orchestrator's handoff lane" and proposed a `subroutines/invoke/dev-cf-pages-deploy.md`. Codex's independent position and rebuttal both grounded the leaf-executor rule (`.claude/workflow/skill-shape-contract.md:42-46`) — subroutines cannot spawn Tasks against sibling skills. Claude's rebuttal addendum conceded: the blueprint sequences `write-draft-pitch-copy` as its own phase and the deploy handoff is built by a `finalize/` subroutine and dispatched by the blueprint's `deploy` phase. Synthesis: phase-level dispatch is the cross-skill ownership boundary; subroutine `invoke/` is reserved for subordinate recipes/packs.

**Fork 5 — Browser-policy enforcement: prose exception vs scanner allowlist.** Claude's independent position framed the documented exception block as sufficient for `framework:verify`. Codex's independent position observed that the scanner does not consult prose programmatically. Claude's rebuttal addendum proposed a three-part approach (verify no Tamdoma source carries literals; keep exception block as audit trail; add scanner allowlist if needed). Codex's rebuttal added the "test-covered" qualifier. Synthesis: the three-part approach plus a hook-level unit test for the allowlist if one is needed.

**Fork 6 — Package identity verification: implicit pin vs explicit first step.** Codex's independent position called for resolving canonical npm package name + binary name before pinning. Claude's rebuttal addendum adopted this in full. Synthesis: package identity verification is the first implementation step in Workstream E.

### Alignment confirmations

Both consultants agreed on every other call: workspace flat shape; `pitch` workspace + `client-pitch-presentation` blueprint; sibling `write-draft-pitch-copy` skill; shared-library promotion via the "3+ consumer" rule; atomic staged publish; billable-boundary gate; no `robots.txt` mutation; schema-version `0.1.0` policy; reference-index drift as a merge gate; `composition/` partition naming; one cohesive `dev-create-pitch` skill (not a multi-skill split); Hyperframes plugin manifest not bundled; Bun + Node 22 dual-runtime documented in `SETUP.md`; co-brand visibility default by mode; voice config supports UI-clone and API-clone paths; render concurrency operator-configurable (default 1, max 4); mode selection operator-explicit per pitch.

The four load-bearing prerequisites (umbrella relax + runtime rewrite, shared-library promotion, deploy skill generalization + satellite-network migration, browser-policy exception) ship sequentially before the pitch pipeline begins. Each prerequisite has a documented fallback under `# Simpler Alternative` in case implementation drafting surfaces unexpected blast radius.

## Decision

Synthesis is complete. All forks are resolved against the rebuttal rounds; no fork requires further user arbitration unless the user wants to revisit a previously-locked decision.

The merged execution direction:

1. **Loosen `integrations/` in docs and runtime code via Codex's hybrid.** Discriminated union via `kind: 'http-runner' | 'cli-shellout'` lands in `_internal/types.ts`, `_internal/config.ts`, `_internal/registry.ts`, and `verify.ts`. Tests for both shapes ship in the same pass. Product roots stay flat (`integrations/lens/`, `integrations/seo-spider/`, `integrations/hyperframes/`); the user's folder-grouping proposal is rejected for v1 (it conflates product identity with execution shape). `kind` is **explicit** in every checked-in config: `lens` and `seo-spider` migrated to declare `kind: http-runner`; `hyperframes` declares `kind: cli-shellout`. A temporary parser bridge may default `kind` during the migration commit, but the final state has no default — missing `kind` is a hard validation error. Docs split into `integrations/docs/http-runner.md` + `integrations/docs/cli-shellout.md` + `integrations/docs/README.md` (overview). `_internal/` splits into `_internal/http-runner/` (holds the relocated `profile.ts`, `session.ts`) and `_internal/cli-shellout/` (CLI-specific helpers); shared slug/status parsing stays at `_internal/` top level.
2. **Promote shared libraries.** `kit/humanizer-contract/` → `_shared/libraries/humanizer-contract/` and `joanna-wiebe-methodology.md` → `_shared/libraries/copywriting/joanna-wiebe-methodology.md`. All resolver paths in `test-audit-backlink-portfolio` rewritten; `write-draft-landing-copy` reference rewritten; both skills' fixture suites pass after the move.
3. **Generalize `dev-cf-pages-deploy`.** Required `deploy_mode: 'satellite' | 'pitch'` input (no default); `variants:` block in the input manifest; `satellite-network.md`'s `per-site-deploy` phase migrated to pass `deploy_mode: satellite` explicitly. Satellite-network regression suite passes after migration.
4. **Document the Hyperframes browser-policy exception.** Exception block lands in `browser-default.md`. Verify no Tamdoma source carries the literal forbidden strings. Test-covered scanner allowlist ships only if `framework:verify` still flags after step 1.
5. **Author the pitch pipeline as one cohesive `dev-create-pitch` skill** with phase-aligned subroutines under `phases/`, `prep/`, `composition/`, `media/`, and `finalize/`. The `invoke/` partition is not used; cross-skill dispatch is owned by the blueprint phases.
6. **Author the sibling `write-draft-pitch-copy` skill** consuming the shared Wiebe library and shared Humanizer kit; produces TTS-friendly narration scripts and reader copy.
7. **Stand up the `.claude/workspaces/pitch/` flat workspace** with the `client-pitch-presentation` blueprint sequencing `setup` → `outline` → `pitch-copy` → `narration-synthesis` → `composition` → `render` → `assemble` → `publish` → `deploy`.
8. **Stand up `integrations/hyperframes/`** with `README.md`, `SETUP.md`, `config.yaml`, `secret-env.md`. Pin the upstream Hyperframes package only after verifying canonical npm package name and binary name against the upstream source.
9. **Update `.claude/docs/reference-index.md`** for every new, moved, renamed, or behaviorally changed file. Zero drift is the merge gate per `tamdoma-merge-issue` contract.

Status: synthesis complete; awaiting user approval to advance the issue root from `P-synth-...` to `I-draft-...` and begin implementation drafting.

## Detailed Checklist

### Workstream A — Workspace and Blueprint

- [ ] Create `.claude/workspaces/pitch/manifest.yaml` (name: pitch, scope: named, `default_artifact_root: pitch/`, `default_planning_root: .spec/workspaces/pitch/`).
- [ ] Create `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` blueprint manifest with the merged phase list (cross-skill ownership at the phase boundary per `.claude/workflow/skill-shape-contract.md:42-46`):
  ```yaml
  phases:
    - name: setup
      skill: dev-create-pitch
      scope: setup
    - name: outline
      skill: dev-create-pitch
      scope: outline
      checkpoint: true
    - name: pitch-copy
      skill: write-draft-pitch-copy
      checkpoint: true
    - name: narration-synthesis
      skill: dev-create-pitch
      scope: narration
    - name: composition
      skill: dev-create-pitch
      scope: composition
      checkpoint: true
    - name: render
      skill: dev-create-pitch
      scope: render
      checkpoint: true
    - name: assemble
      skill: dev-create-pitch
      scope: assemble
      checkpoint: true
    - name: publish
      skill: dev-create-pitch
      scope: publish
    - name: deploy
      skill: dev-cf-pages-deploy
      scope: pitch
  ```
  `write-draft-pitch-copy` and `dev-cf-pages-deploy` are dispatched by their own phases, not by subroutines inside `dev-create-pitch`. Encode parallelism only at the phase level using existing `parallelizable: true` + `parallel-with:` markers if applicable.
- [ ] Create `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` default config: all four checkpoints on, `render_concurrency: 1`, no co-brand overrides, genre enum `audit | proposal | roadmap | results`.
- [ ] Create `.claude/workspaces/pitch/schemas/pitch-outline.schema.json`.
- [ ] Create `.claude/workspaces/pitch/schemas/clip-composition.schema.json`.
- [ ] Create `.claude/workspaces/pitch/schemas/voice-config.schema.yaml`.
- [ ] Document the workspace under `.claude/docs/reference-index.md`.

### Workstream B — `dev-create-pitch` Skill

- [ ] Author `.claude/skills/dev-create-pitch/SKILL.md` with frontmatter (name, version, `_schema_version: "3.0.0"`, semantic description optimized for routing, model, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint`, full input manifest including `subroutines` optional array).
- [ ] Author the subroutine catalog in SKILL.md (`## Subroutines` table per `skill-shape-contract.md`).
- [ ] Create `kit/quickref.md` with 80/20 guidance for the end-to-end flow.
- [ ] Create each subroutine file under `subroutines/<partition>/<name>.md` per the Deliverables list (items 9-27). Item 27 is `subroutines/finalize/build-deploy-handoff.md` — a handoff-JSON builder consumed by the blueprint's `deploy` phase, NOT an `invoke/` subroutine that dispatches the deploy skill itself.
- [ ] Ensure every subroutine ID follows the two-segment `<partition>/<name>` rule.
- [ ] Confirm no subroutine spawns a Task against a sibling skill — cross-skill dispatch is owned by the blueprint phases per `.claude/workflow/skill-shape-contract.md:42-46`.
- [ ] Add `composition/` partition to `.claude/skills/_shared/subroutines/README.md` (informative-not-exhaustive list addendum).
- [ ] Validate SKILL.md against the 7+ checklist items requirement, 5-10 process steps, 3+ domain-specific checks.
- [ ] Register the skill in `.claude/docs/reference-index.md`.

### Workstream C — `write-draft-pitch-copy` Sibling Skill

- [ ] Author `.claude/skills/write-draft-pitch-copy/SKILL.md` consuming the shared Wiebe library + shared Humanizer kit, producing TTS-friendly narration text + reader-friendly section copy.
- [ ] Create `kit/quickref.md`.
- [ ] Declare `libraries.required` with `default_load: true` for the shared Wiebe methodology and the shared Humanizer rules.
- [ ] Register the skill in `.claude/docs/reference-index.md`.

### Workstream D — Shared Library + Kit Promotion

- [ ] Move `.claude/skills/write-draft-landing-copy/libraries/joanna-wiebe-methodology.md` → `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`.
- [ ] Update `write-draft-landing-copy/SKILL.md` `libraries.required.path` reference to the new shared path.
- [ ] Move `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` (all files: INDEX.md, SKILL.md, bibliography, caveat, exceptions, two-pass-audit, wikipedia-signs-of-ai-writing, heuristics/, rules/) → `.claude/skills/_shared/libraries/humanizer-contract/`.
- [ ] Update every resolver path in `test-audit-backlink-portfolio` that references `kit/humanizer-contract/...` to the new shared path (`validation/anti-ai-smell`, `validation/source-citation-check`, any fixture INDEX references).
- [ ] Run `test-audit-backlink-portfolio`'s canonical fixture suite to confirm no regression (`scripts/verify-validation-fixtures.py` per the reference-index entry).
- [ ] Update `.claude/docs/reference-index.md` to point at the new shared paths and remove the old kit row.

### Workstream E — `integrations/hyperframes/` Bridge (loaded with runtime discriminated-union work)

**Package identity verification (first step):**

- [ ] Resolve the canonical npm package name and binary name against the upstream `heygen-com/hyperframes` source. Confirm whether the package is `hyperframes`, `@hyperframes/cli`, `@heygen/hyperframes`, or another scope. Record the verified pair before pinning anything.
- [ ] Verify the exact CLI invocation shape (`npx hyperframes render` vs. `npx @hyperframes/cli render` vs. another shape). Use this verified shape in `subroutines/media/render-clip.md` and `integrations/hyperframes/SETUP.md`.

**Discriminated-union rewrite (load-bearing runtime work) — Codex hybrid:**

- [ ] Update `integrations/_internal/types.ts`: add `kind: 'http-runner' | 'cli-shellout'` discriminator to `IntegrationConfig`. Split the type into a proper discriminated union: `HttpRunnerIntegrationConfig` (carries `profiles`, `agent_api`, `app`) and `CliShelloutIntegrationConfig` (carries `cli: { package: string; binary: string; pinned_version: string; setup_doc: 'SETUP.md' }`). The exported `IntegrationConfig` is the union of both.
- [ ] Update `integrations/_internal/config.ts`'s `validateIntegrationConfig` to dispatch on **explicit** `kind`. For `kind: 'http-runner'`, run the existing `profiles` / `agent_api` validation unchanged. For `kind: 'cli-shellout'`, validate the new CLI block and skip the HTTP-runner-only fields entirely. Missing `kind` is a hard validation error after migration. (A temporary parser bridge defaulting missing `kind` to `'http-runner'` is acceptable mid-migration; remove the bridge in the final commit of this workstream.)
- [ ] Update `integrations/_internal/registry.ts`'s `loadRegistry` to dispatch on `kind`. Direct-child discovery is preserved — the walker still finds `integrations/<slug>/` directories with a `config.yaml`. For `cli-shellout`, skip the `index.ts` import and the module-shape validation; register a stub module entry (empty `commands`, empty `writeCommands`) OR pre-read `config.yaml.kind` and bypass the import branch entirely. Implementation pass picks the simpler option.
- [ ] Update `integrations/verify.ts:38-48`'s registry iteration to branch on `kind`. For `http-runner`, the existing `commands/{doctor,project,pull,resolve}.ts` + `index.ts` assertions run unchanged. For `cli-shellout`, the loop checks `README.md`, `SETUP.md`, `config.yaml`, `secret-env.md` and skips the HTTP-runner-only assertions.
- [ ] **Migrate existing configs.** Update `integrations/lens/config.yaml` to declare `kind: http-runner` explicitly at the top. Update `integrations/seo-spider/config.yaml` likewise. After this migration the parser bridge can be removed and missing-`kind` becomes a hard error.
- [ ] Update `integrations/tests/runner.test.ts` to cover both shapes and to assert that missing-`kind` fails validation.
- [ ] Add `integrations/tests/hyperframes.test.ts`: register a fixture cli-shellout config and confirm `loadIntegrationConfig`, `loadRegistry`, and `verify.ts` all pass.
- [ ] Confirm `lens` and `seo-spider` still validate after the rewrite and migration: each declares `kind: http-runner` explicitly; existing HTTP-runner validation runs unchanged.

**`_internal/` split (where ownership is real):**

- [ ] Create `integrations/_internal/http-runner/` subfolder.
- [ ] Move `integrations/_internal/profile.ts` → `integrations/_internal/http-runner/profile.ts`. Rewrite every import.
- [ ] Move `integrations/_internal/session.ts` → `integrations/_internal/http-runner/session.ts`. Rewrite every import.
- [ ] Audit `integrations/_internal/errors.ts` and `integrations/_internal/ssh.ts` and (where present) `integrations/_internal/ssh.test.ts`. If a file is HTTP-runner-specific, move it under `_internal/http-runner/`. If it is kind-agnostic (slug, status, generic error types), leave it at `_internal/` top level.
- [ ] Create `integrations/_internal/cli-shellout/` subfolder. Populate with any CLI-specific helpers that emerge during the discriminator-dispatcher implementation; for v1 it may be empty or contain only a thin validator for the `cli` config block.
- [ ] Update every import in `_runner.ts`, `lens/index.ts`, `lens/shared.ts`, `seo-spider/index.ts`, `seo-spider/shared.ts`, and all `commands/*.ts` files to point at the new `_internal/http-runner/` paths for `profile.ts` and `session.ts`.
- [ ] Update `integrations/_internal/registry.ts`'s `isIntegrationDir` allowlist if needed to skip `http-runner/` and `cli-shellout/` (they are partition folders, not product folders).

**Documentation split:**

- [ ] Rewrite `integrations/docs/README.md` as a short overview that explains the two shapes exist and links to the per-shape contract docs.
- [ ] Create `integrations/docs/http-runner.md` with the full HTTP-runner contract: required `profiles`, `agent_api.base_path`, `agent_api.required_scopes`, `commands/{doctor,project,pull,resolve}.ts`, `index.ts` shape, runner-import boundary. Anchor every claim to the live runtime code path that enforces it.
- [ ] Create `integrations/docs/cli-shellout.md` with the full CLI-shellout contract: required `cli.package`, `cli.binary`, `cli.pinned_version`, `SETUP.md`, `secret-env.md`. No `index.ts`, no `commands/`. Anchor to the live runtime code path.
- [ ] Update `integrations/docs/add-integration.md` to split the add-checklist into HTTP-runner and CLI-shellout sub-checklists with cross-links to the per-shape contract docs.

**Hyperframes bridge files:**

- [ ] Create `integrations/hyperframes/README.md`.
- [ ] Create `integrations/hyperframes/SETUP.md` documenting Node 22 alongside Bun, FFmpeg, headless Chrome, `npx skills add heygen-com/hyperframes` for the operator authoring layer, the Kokoro-cannot-clone caveat, and the operator dual-runtime expectation. Use the verified CLI invocation shape from the package-identity step.
- [ ] Create `integrations/hyperframes/config.yaml` with `integration: hyperframes`, `kind: cli-shellout` (explicit, not relying on a default), `status: active`, `cli: { package: '<verified>', binary: '<verified>', pinned_version: '<verified>' }`, `default_fallback_voice: kokoro://am_michael` (or equivalent), `render_env_mode: local`.
- [ ] Create `integrations/hyperframes/secret-env.md` documenting `TAMDOMA_ELEVENLABS_API_KEY` (framework default) and the per-client `api_key_env` override contract.
- [ ] Add pinned `<verified-package>@<verified-version>` dependency to root `package.json`.
- [ ] Confirm `bun install` succeeds.
- [ ] Confirm `bun run integrations:verify` passes against all three integrations (`lens`, `seo-spider`, `hyperframes`) with each declaring `kind` explicitly.
- [ ] Confirm `bun test integrations/tests` passes (covering both shapes and missing-`kind` rejection).
- [ ] Register the integration, the new docs (`docs/http-runner.md`, `docs/cli-shellout.md`), and the relocated `_internal/http-runner/*` files in `.claude/docs/reference-index.md`.

### Workstream F — `dev-cf-pages-deploy` Extension (with explicit satellite-network migration)

- [ ] Add `deploy_mode: 'satellite' | 'pitch'` to the skill's input manifest as a **required** input. No default. Missing-value validation is the input manifest's job.
- [ ] Add an input manifest `variants:` block: when `deploy_mode == "satellite"`, required inputs are `site_id`, `site_root`, `network_config_path`, `ledger_path`. When `deploy_mode == "pitch"`, required inputs are `pitch_id`, `pitch_root`, optional `pitch_ledger_path`.
- [ ] Add new subroutines under `subroutines/phases/per-pitch.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/pitch-preflight.md`. Reuse existing `connectors/wrangler-project` and liveness-verification subroutines where applicable.
- [ ] Update `dev-cf-pages-deploy/SKILL.md` Purpose and Subroutines catalog to document both modes and the required `deploy_mode` input.
- [ ] Update `dev-cf-pages-deploy/kit/quickref.md` to cover both modes.
- [ ] **Migrate the satellite-network call site in the same pass:** update `.claude/workspaces/seo/blueprints/satellite-network.md`'s `per-site-deploy` phase to pass `deploy_mode: satellite` explicitly (via the framework's per-phase `inputs:` override surface, whatever its exact name is in the orchestrator's phase manifest).
- [ ] Audit every other call site of `dev-cf-pages-deploy` in `.claude/workspaces/`, `.claude/skills/`, and `.claude/workflow/`. Migrate each to pass `deploy_mode` explicitly. Zero hidden defaults remain.
- [ ] Run the satellite-network regression suite (`test:cast-pbn-status-report`, `test:audit-pbn-network`, plus any blueprint-orchestration tests). Confirm all pass after the migration.
- [ ] Update `.claude/docs/reference-index.md` description for `dev-cf-pages-deploy`.

### Workstream G — Framework Documentation

- [ ] Add the Hyperframes documented exception block to `.claude/docs/browser-default.md`. Fields: `surface = '@hyperframes/engine' and 'npx hyperframes render' / 'npx hyperframes preview' shellouts originating from dev-create-pitch`; `reason = third-party rendering engine whose Puppeteer driver is internal to its implementation`; `return path = if Hyperframes upstream adds a CDP-driver attachment mode, migrate to drive through browser-core and retire the exception`; `review date = annual, anchored to Hyperframes' release cadence`.
- [ ] Verify no Tamdoma-authored skill, hook, workflow, or skill-script file mentions `puppeteer` or `playwright` literally. The Hyperframes surface Tamdoma invokes is `npx hyperframes render` — a shellout. The literal forbidden strings live only in the third-party npm package's transitive dependencies under `node_modules/`, which the scanner should not match against.
- [ ] If a Tamdoma source line carries the literal forbidden strings (e.g., in a comment explaining the integration), rewrite the wording to avoid the literal. Rely on the exception block + per-integration prose for the documented explanation.
- [ ] Run `framework:verify`. If it flags the Hyperframes surface despite the above, ship a narrow scanner-side allowlist entry keyed to `integrations/hyperframes/**` plus the Hyperframes shellout subroutine path under `.claude/skills/dev-create-pitch/subroutines/media/`. Allowlist test (see Workstream H) is mandatory if the allowlist ships.
- [ ] Update `.claude/docs/architecture.md` to describe the loosened integration umbrella and the HTTP-runner vs CLI-shellout shape distinction. Anchor to the runtime discriminator (`kind`).
- [ ] Update `.claude/docs/framework-overview.md` to mention the `pitch` workspace and the `client-pitch-presentation` blueprint.
- [ ] Audit `.claude/docs/reference-index.md` against every added / renamed / moved file. The merge pass MUST end with zero drift between the live filesystem and the index, per the `tamdoma-merge-issue` contract.

### Workstream H — Verification

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun run integrations:verify` passes against all three integrations (`lens`, `seo-spider`, `hyperframes`) after the discriminated-union rewrite.
- [ ] `bun test integrations/tests` passes — including the new `hyperframes.test.ts` covering the cli-shellout shape.
- [ ] `bun run framework:verify` passes after the browser-policy exception is recorded and (if needed) the test-covered scanner allowlist ships.
- [ ] If a scanner allowlist entry was added, the matching hook-level unit test under `.claude/hooks/tests/` asserts the allowlist matches exactly the Hyperframes-specific surface (`integrations/hyperframes/**` and the Hyperframes shellout subroutine path) and rejects an unrelated forbidden-pattern occurrence in a fixture path.
- [ ] `test-audit-backlink-portfolio` fixture suite (`scripts/verify-validation-fixtures.py`) still passes after the humanizer-kit move and resolver-path rewrites.
- [ ] `write-draft-landing-copy` continues to load the Wiebe library at its new shared path (`context_loading: legacy_full` mode must still resolve).
- [ ] Satellite-network regression suite (`test:cast-pbn-status-report`, `test:audit-pbn-network`, plus any blueprint-orchestration tests) passes after the `satellite-network.md` `per-site-deploy` phase migration to `deploy_mode: satellite`.
- [ ] First dogfood run: subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` (or operator-named subdomain). Produces a deployed page with three valid clips, all four checkpoints fire by default, billable-boundary gate fires once.
- [ ] Re-run the same dogfood: previous URL overwritten cleanly; failed simulated mid-render leaves the previous successful pitch live and quarantines staging to `<pitch-root>.failed.<ISO>/`.

## Acceptance Criteria

0. `bun run integrations:verify` passes against `lens`, `seo-spider`, and `hyperframes` after the discriminated-union rewrite. Each config declares `kind` explicitly (`kind: http-runner` for `lens` and `seo-spider`; `kind: cli-shellout` for `hyperframes`). Missing `kind` fails validation. `bun test integrations/tests` covers both shapes and the missing-`kind` rejection path.
0a. `integrations/docs/http-runner.md` and `integrations/docs/cli-shellout.md` exist and are linked from `integrations/docs/README.md`. Each anchors its contract claims to a live runtime code path. `integrations/docs/add-integration.md` carries split per-shape add-checklists.
0b. `integrations/_internal/http-runner/profile.ts` and `integrations/_internal/http-runner/session.ts` exist at their new paths. Every import inside `integrations/` that previously pointed at `_internal/profile.ts` or `_internal/session.ts` is rewritten to the new path. The `lens` and `seo-spider` integrations continue to function (their command suites pass their own integration tests).
00. `deploy_mode` is a required input on `dev-cf-pages-deploy` with no default. Every call site in `.claude/workspaces/` passes `deploy_mode` explicitly. The satellite-network regression suite passes after the `satellite-network.md` `per-site-deploy` phase migration to `deploy_mode: satellite`.
000. The `client-pitch-presentation` blueprint sequences `write-draft-pitch-copy` as its own phase between `outline` and `narration-synthesis`. No subroutine inside `dev-create-pitch` spawns a Task against `write-draft-pitch-copy` or `dev-cf-pages-deploy`. The deploy handoff is built by `dev-create-pitch/subroutines/finalize/build-deploy-handoff.md` during the post-assembly `publish` phase and dispatched by the blueprint's `deploy` phase.
1. Running `client-pitch-presentation` with genre `audit` against a fixture client produces a deployed `/audit/` page reachable at either subfolder or subdomain URL, with all clips playable inline via `<hyperframes-player>`.
2. Every clip on the page matches the project design system (colors, typography, spacing) sourced from the configured design-token deliverable.
3. Narration is generated via ElevenLabs using the per-client `voice_id` resolved through the hybrid key resolver. Kokoro fallback voice is used only when neither per-client nor framework default ElevenLabs config resolves; operator logs record the fallback.
4. The first ElevenLabs synthesis call is gated by a hard operator Y/N showing character-count estimate and dollar cost.
5. The pitch URL subtree returns `noindex, nofollow` via per-page `<meta>` and `X-Robots-Tag: noindex, nofollow` header. `robots.txt` is not modified.
6. All four checkpoints (outline / per-clip composition / rendered clips / full assembly) fire by default. Disabling all four in `client-pitch-presentation-config.json` produces a fully-autonomous run that ships the same deliverable.
7. Re-running the same genre against the same client overwrites the existing URL atomically. A simulated mid-render failure leaves the previous successful pitch live and quarantines the failed staging tree to `<pitch-root>.failed.<ISO>/`.
8. `integrations/hyperframes/SETUP.md` documents Node 22 alongside Bun, FFmpeg, headless Chrome, the Kokoro-cannot-clone caveat, and the `npx skills add heygen-com/hyperframes` operator step.
9. `integrations/docs/README.md` declares the loosened umbrella schema and explicitly distinguishes HTTP-runner and CLI-shellout shapes.
10. `.claude/docs/browser-default.md` carries the Hyperframes documented exception block.
11. `.claude/docs/reference-index.md` is current against every added / renamed / moved file with zero drift.
12. `write-draft-landing-copy` and `test-audit-backlink-portfolio` reference the promoted shared library and shared kit, and both skills' acceptance fixtures still pass.
13. Co-brand visibility default is `primary_only` in subfolder mode and `dual_brand` in subdomain mode; operator override at `client-pitch-presentation-config.json` is honored.
14. `dev-create-pitch` and `write-draft-pitch-copy` pass `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` and appear in the catalog.
15. Setup-phase mode selection halts and warns the operator when subfolder mode is chosen but the project has no `website/` workspace deliverable to host the pitch under.

## Done Means

- Every checklist item in the Detailed Checklist passes.
- Every Acceptance Criteria item is verified by an automated or operator check listed in Workstream H.
- The planning consultants' rebuttal addendums have been written and synthesized; the user has approved the synthesized plan.
- The issue advances to `I-draft-...` and implementation planning begins.

## Addendum Log

- 2026-05-12: Imported from seed `issues/P-draft-hyperframes-pitch-integration.md`. Locked the forks listed under `## Decision Framing` during the AskUserQuestion intake before independent positions were drafted.
- 2026-05-12: Claude and Codex independent planning positions drafted (`planning/claude.md`, `planning/codex.md`).
- 2026-05-12: Claude planning rebuttal addendum written. Conceded Codex's three strongest corrections: runtime discriminated-union dispatch in `_internal/config.ts`/`_internal/registry.ts`/`verify.ts`; blueprint-level (not subroutine-level) sequencing of `write-draft-pitch-copy`; explicit package-identity verification as first implementation step.
- 2026-05-12: Codex planning rebuttal addendum written. Raised one new fork — `deploy_mode` required vs defaulted. Sharpened browser-policy framing with "test-covered" qualifier for scanner allowlist.
- 2026-05-12: Claude planning rebuttal-of-rebuttal written at user request. Conceded `deploy_mode` required (no default) with explicit `satellite-network.md` migration in the same pass. Adopted "test-covered" qualifier for the scanner allowlist hook test.
- 2026-05-12: Planning synthesis pass: `plan.md` rewritten as the merged execution brief. All six forks resolved. `## Judge Synthesis` and `## Decision` sections added. Workstreams A, B, E, F, G, H updated to reflect the merged direction. No fork requires further user arbitration. Issue root advanced from `P-draft-hyperframes-pitch-integration/` to `P-synth-hyperframes-pitch-integration/` (rename staged in both main checkout and active worktree). Awaiting user approval to advance to `I-draft-...`.
- 2026-05-12: User re-opened Fork 1 during synthesis review by proposing folder-grouped integration shapes (`integrations/api/<slug>/`, `integrations/cli/<slug>/`). Claude's addendum in `planning/claude.md` analyzed the tradeoff and recommended the discriminator. Codex's response addendum in `planning/codex.md` proposed a hybrid: keep product roots flat at `integrations/<slug>/`, but split the *contract layer* via explicit `kind` (no default), per-shape doc files (`docs/http-runner.md`, `docs/cli-shellout.md`), and per-shape `_internal/` subfolders (`_internal/http-runner/`, `_internal/cli-shellout/`). Synthesis adopts Codex's hybrid on three grounds: (1) product identity (lens/seo-spider/hyperframes) is distinct from execution shape and shouldn't be conflated in the path; (2) future products may grow both surfaces; (3) the framework's idiom is flat identity + encoded kind. `plan.md` updated to reflect the hybrid: explicit `kind` migration of `lens` and `seo-spider` configs added; docs split into `docs/http-runner.md` + `docs/cli-shellout.md`; `_internal/profile.ts` and `_internal/session.ts` relocated under `_internal/http-runner/`; new `_internal/cli-shellout/` subfolder created. All forks now resolved. Awaiting user approval to advance to `I-draft-...`.
