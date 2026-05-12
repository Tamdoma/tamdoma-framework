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
- Loosened `integrations/` contract. `integrations/docs/README.md` is rewritten so the umbrella's required schema is reduced to `integration:` slug, `status:`, and a README. HTTP-runner-specific fields (`profiles`, `agent_api`, `required_scopes`, `base_url`) move under an optional kind-specific section. The Locked Config Schema becomes a per-shape contract documented per integration, not a single rigid schema.
- New `integrations/hyperframes/` carrying `README.md`, `SETUP.md` (Node 22 + Bun reconciliation, FFmpeg, headless Chrome, `npx skills add heygen-com/hyperframes` operator step), `config.yaml` (minimal: `integration: hyperframes`, `status: active`, pinned npm version, default fallback voice), `secret-env.md`. No `index.ts` / `commands/` (no HTTP runner needed). Hyperframes' Claude Code plugin manifest is NOT bundled; operators install it separately per upstream.
- Root `package.json` gains pinned `hyperframes` dependency.
- Promotion of `kit/humanizer-contract/` (currently inside `test-audit-backlink-portfolio/kit/`) to `.claude/skills/_shared/libraries/humanizer-contract/`. Promotion of `libraries/joanna-wiebe-methodology.md` (currently inside `write-draft-landing-copy/libraries/`) to `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`. References inside `write-draft-landing-copy` and (formerly) `test-audit-backlink-portfolio` are updated to the shared path. This honors the framework's '3+ consumer → shared' rule (already 2 consumers; pitch is the 3rd).
- Extension of `dev-cf-pages-deploy` with new subroutines that accept a non-satellite-network handoff shape (e.g., `phases/per-pitch`, `prep/pick-pitch-hosting-account`, `validation/pitch-preflight`). Inputs gain variants — current required keys (`site_id`, `site_root`, `network_config_path`, `ledger_path`) become satellite-network-mode-required; pitch mode requires `pitch_id`, `pitch_root`, optional ledger.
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
27. `.claude/skills/dev-create-pitch/subroutines/invoke/dev-cf-pages-deploy.md` (handoff builder targeting the new pitch-mode subroutine on the deploy skill)
28. `.claude/skills/write-draft-pitch-copy/SKILL.md` + `kit/quickref.md` (consumes shared Wiebe library; produces TTS-friendly narration text + reader-friendly section copy)
29. `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` (promoted from `write-draft-landing-copy/libraries/`)
30. `.claude/skills/_shared/libraries/humanizer-contract/` (promoted from `test-audit-backlink-portfolio/kit/humanizer-contract/`, including all rules, heuristics, exceptions, two-pass-audit, bibliography)
31. Updated `write-draft-landing-copy` references pointing at the shared library
32. Updated `test-audit-backlink-portfolio` references pointing at the shared kit; resolver paths in `validation/anti-ai-smell` and `validation/source-citation-check` adjusted; canonical fixtures continue to validate
33. `integrations/hyperframes/README.md`
34. `integrations/hyperframes/SETUP.md`
35. `integrations/hyperframes/config.yaml`
36. `integrations/hyperframes/secret-env.md`
37. Loosened `integrations/docs/README.md` (Locked Config Schema reduced; per-shape contract notes added)
38. Updated `integrations/docs/add-integration.md` (separates HTTP-runner add-checklist from CLI-shellout add-checklist)
39. Root `package.json` with pinned `hyperframes` version
40. New subroutines under `dev-cf-pages-deploy/subroutines/phases/per-pitch.md` etc. (extending the existing skill with a pitch-mode lane; input manifest gains variants discriminated on `deploy_mode: satellite | pitch`)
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

- **`integrations/docs/README.md` "Locked Config Schema" vs the seed's required Hyperframes shape.** The doc declares the schema is locked across all integrations; Hyperframes has no `profiles`, no `agent_api`, no `base_url`. Resolution: loosen the umbrella so the required fields are only `integration:` and `status:`, with per-shape sections documented separately. The doc must be updated in the same pass that adds `integrations/hyperframes/`.
- **`integrations/docs/add-integration.md:7-11` "Files To Add" required list (`index.ts`, `commands/`, `<app>:*` scripts).** This is HTTP-runner-shaped. Resolution: split the checklist into HTTP-runner and CLI-shellout sub-checklists.
- **`browser-default.md:30-34` Tier-3 forbidden patterns (inline `puppeteer`/`playwright` outside `browser-core/`).** Hyperframes' `@hyperframes/engine` drives Puppeteer internally and is exactly the pattern this rule forbids. The doc's `## Documented Exceptions` section at lines 51-60 defines the exception-block shape (surface / reason / return path / review date). Resolution: add a documented exception in the same pass; `framework:verify` must continue to pass.
- **`naming-convention.md:21-31` skill prefix list does not include `marketing` or `pitch`.** The list constrains skill names. Workspace names are not bound by it (`global`, `landing-pages`, `seo`, `website` are all valid workspaces with no matching skill prefix). Resolution: workspace `pitch/` is valid; skill names (`dev-create-pitch`, `write-draft-pitch-copy`) use existing controlled prefixes and verbs.
- **`naming-convention.md` controlled verbs.** `create` is the controlled verb for "make new"; `draft` is the controlled verb for "write content". Resolution: `dev-create-pitch` (correct: `create` is the verb) and `write-draft-pitch-copy` (correct: `draft` is the verb).
- **`skill-shape-contract.md:36-38` two-segment subroutine ID rule.** The seed mixed one-segment shorthand (`subroutines/resolve-narration-engine.md`) with two-segment forms. Resolution: every subroutine in this plan uses `<partition>/<name>`; partitions chosen from the existing informative list (`phases`, `prep`, `composition` (new), `media`, `finalize`, `invoke`). `composition` is added as a new partition under the informative-not-exhaustive rule at lines 38; this is a `_shared/subroutines/README.md` update, not a contract amendment.
- **Workspace folder structure: flat (existing `seo/`) vs nested per-blueprint folders (seed proposed).** Resolution: conform to the existing flat shape. `.claude/workspaces/pitch/manifest.yaml` plus `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` plus `.claude/workspaces/pitch/schemas/*.json` at workspace root. The seed's per-blueprint nested folder is rejected; the schemas folder lives at workspace root, not per-blueprint.
- **`dev-cf-pages-deploy` required inputs scoped to satellite-network (`site_root: seo/satellite-network/<network_id>/<site_id>`).** Resolution: add a `deploy_mode: satellite | pitch` input discriminator and a variant block in the input manifest. Pitch mode requires `pitch_root`, `pitch_id`, optional `pitch_ledger_path`. Satellite mode is unchanged. The skill's SKILL.md and `kit/quickref.md` are updated to document both modes. The framework's deploy contract is generalized.

## Findings

1. **The seed's biggest architectural ask isn't Hyperframes — it's loosening `integrations/`.** Without the loosening, no future external dependency that isn't an HTTP API can be brought under the framework umbrella. The umbrella is currently authored exclusively for HTTP-runner-shaped tools (lens, seo-spider). Hyperframes is the forcing function but the umbrella relax benefits every future tool of the same shape.
2. **The seed's `admin-update-integration` proposal was framework over-reach for v1.** Each integration has a different upstream cadence and update mechanism. Codifying a single update flow across both HTTP-runner and CLI-shellout shapes — and forcing day-1 acceptance against both `--hyperframes` and `--lens` — would force premature abstraction. The cleaner v1 surface is that each integration documents its own update procedure in its README and the framework offers no generic admin command. Reconsider in v2 if and only if a third integration appears whose update flow overlaps both kinds.
3. **The seed's mega-skill `dev-build-client-report` proposal collides with framework granularity guidance, but the pitch pipeline still fits as one cohesive skill.** Backlink-audit and CF-pages-deploy both precedent one heavyweight skill with deep subroutine trees; the pitch pipeline is similarly cohesive (state flows linearly outline → narration → composition → render → assemble → deploy). The lesson is not to split the pipeline but to name the skill correctly (`dev-create-pitch`, 3 tokens) and to honor the two-segment subroutine ID contract.
4. **Wiebe-toned writing belongs in a `write-*` skill.** Naming-convention.md's controlled verb is `draft` for writing; the precedent is `write-draft-landing-copy`. Authoring pitch copy as `write-draft-pitch-copy` (sibling) is the framework-aligned choice, and promoting the Wiebe library + Humanizer kit to `_shared/` is forced by the third-consumer rule.
5. **Atomic staged publish is the only safe re-run model.** Halt-on-failure mid-render with no atomicity contract risks publishing a partially-broken pitch over a previously-successful one. Staging → swap mirrors the framework's existing fail-quarantine pattern (`08-audit.failed.event-<N>/`).
6. **Billable-boundary gate is non-negotiable.** ElevenLabs is per-character paid. The framework has one precedent (`dev-cf-domain-purchase`'s hard Y/N before live registration); pitch synthesis must mirror it. A misconfigured re-run loop could produce real dollar losses; the gate eliminates that class of failure.
7. **Co-brand visibility by mode is the safe white-label default.** Subfolder mode publishes on the end-client's own domain; defaulting to `primary_only` prevents accidental Tamdoma branding on a white-label client's site. Subdomain mode publishes on a Tamdoma-managed subdomain; `dual_brand` is the honest default there.
8. **robots.txt mutation is unnecessary for v1.** Per-page `<meta name="robots" content="noindex, nofollow">` plus `X-Robots-Tag` in the CF Pages `_headers` file is the simpler, safer enforcement. Mutating an end-client's `robots.txt` is a class of operation the framework should not perform without explicit authorization, and v1 doesn't need it.
9. **The Hyperframes browser exception must be recorded in `browser-default.md`.** Without the recorded exception, `framework:verify` would flag the integration as a Tier-3 violation. The seed claims an exception is authorized; the doc must actually carry it.
10. **The reference-index.md update is mandatory per `tamdoma-merge-issue` contract.** Every added file, every promotion, every renamed surface must land in `reference-index.md` in the same merge pass.

## Decision Framing

This planning brief locks the following forks (resolved during the AskUserQuestion intake before independent positions were drafted):

| Fork | Locked direction |
|---|---|
| Integration shape for Hyperframes | Loosen `integrations/` umbrella to bare-minimum required fields (`integration:`, `status:`, README); HTTP-runner fields become per-shape optional. |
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
| Deploy path | Extend `dev-cf-pages-deploy` with new pitch-mode subroutines and a `deploy_mode` variant in the input manifest. |
| robots.txt mutation | Not performed. Per-page meta + `X-Robots-Tag` header only. |
| Render concurrency | Operator-configurable; default `1` (sequential), max `4`. |
| Blueprint name | `client-pitch-presentation`. |
| Mode selection | Operator-explicit during setup phase via `AskUserQuestion`. |
| Pitch copy skill | Sibling `write-draft-pitch-copy`. Promote Wiebe methodology library + Humanizer kit to `_shared/libraries/`. Update `write-draft-landing-copy` references to the shared path; update `test-audit-backlink-portfolio` references to the shared kit. |
| Bun/Node reconciliation | Document operator dual-install in `SETUP.md`. Framework code runs via Bun; Hyperframes shellouts run via Node 22. |
| Narration synthesis order | Batch up front after the billable-boundary gate. |
| Dogfood mode | Always operator's choice; setup phase warns the operator when subfolder mode is selected but the workspace's `website/` deliverable doesn't exist (Tamdoma's current state). |
| `agent-composed` clip subroutine | Shipped in v1 as `subroutines/composition/author-bespoke-clip.md` with mandatory operator review checkpoint. |

Open decisions remaining for synthesis to resolve (or punt to implementation):

- Exact partition naming for the new `composition/` partition vs reusing `targeted/`. The existing `_shared/subroutines/README.md` partition list does not include `composition/`; adding it is a small addendum. Alternative: reuse `targeted/` per `naming-convention.md`. Synthesis pass picks.
- Whether the framework's `manifest.yaml` for the new `pitch` workspace needs `scope: named` or a different scope value, given that one pitch is per-client (named) but the workspace folder is generic. The existing `website`, `seo`, `landing-pages` all use `scope: named`; pitch follows.
- Schema-version policy for the new schemas (`pitch-outline`, `clip-composition`, `voice-config`). Default: ship `_schema_version: "0.1.0"` (pre-1.0); raise to `1.0.0` after first dogfood run.
- How to surface the dogfood-mode warning. Default: `AskUserQuestion` during setup phase notes that Tamdoma has no `website/` workspace deliverable and explicitly asks the operator to confirm subdomain mode (or to scaffold a `website/` first).
- The exact name and path of the loosened "Locked Config Schema" replacement section in `integrations/docs/README.md`. Default: rename to "Minimum Integration Contract" with two sub-sections, "HTTP-Runner Integrations" and "CLI-Shellout Integrations".

## Detailed Checklist

### Workstream A — Workspace and Blueprint

- [ ] Create `.claude/workspaces/pitch/manifest.yaml` (name: pitch, scope: named, `default_artifact_root: pitch/`, `default_planning_root: .spec/workspaces/pitch/`).
- [ ] Create `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` blueprint manifest with phases: `setup`, `outline` (checkpoint: true), `narration-script` (no checkpoint, gated by billable Y/N), `composition` (checkpoint: true per clip), `render` (checkpoint: true after all clips), `assemble` (checkpoint: true), `deploy`. Encode parallelism only at the phase level using existing `parallelizable: true` + `parallel-with:` markers if applicable.
- [ ] Create `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json` default config: all four checkpoints on, `render_concurrency: 1`, no co-brand overrides, genre enum `audit | proposal | roadmap | results`.
- [ ] Create `.claude/workspaces/pitch/schemas/pitch-outline.schema.json`.
- [ ] Create `.claude/workspaces/pitch/schemas/clip-composition.schema.json`.
- [ ] Create `.claude/workspaces/pitch/schemas/voice-config.schema.yaml`.
- [ ] Document the workspace under `.claude/docs/reference-index.md`.

### Workstream B — `dev-create-pitch` Skill

- [ ] Author `.claude/skills/dev-create-pitch/SKILL.md` with frontmatter (name, version, `_schema_version: "3.0.0"`, semantic description optimized for routing, model, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint`, full input manifest including `subroutines` optional array).
- [ ] Author the subroutine catalog in SKILL.md (`## Subroutines` table per `skill-shape-contract.md`).
- [ ] Create `kit/quickref.md` with 80/20 guidance for the end-to-end flow.
- [ ] Create each subroutine file under `subroutines/<partition>/<name>.md` per the Deliverables list (items 9-27).
- [ ] Ensure every subroutine ID follows the two-segment `<partition>/<name>` rule.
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

### Workstream E — `integrations/hyperframes/` Bridge

- [ ] Loosen `integrations/docs/README.md` so the required schema is reduced to `integration:`, `status:`, plus a README per integration. Move HTTP-runner-specific fields under an explicit per-shape sub-section.
- [ ] Update `integrations/docs/add-integration.md` to split the add-checklist into HTTP-runner and CLI-shellout sub-checklists.
- [ ] Create `integrations/hyperframes/README.md`.
- [ ] Create `integrations/hyperframes/SETUP.md` documenting Node 22 alongside Bun, FFmpeg, headless Chrome, `npx skills add heygen-com/hyperframes` for the operator authoring layer, the Kokoro-cannot-clone caveat, and the operator dual-runtime expectation.
- [ ] Create `integrations/hyperframes/config.yaml` with `integration: hyperframes`, `status: active`, pinned `hyperframes` npm version, `default_fallback_voice: kokoro://am_michael` (or equivalent), `render_env_mode: local`.
- [ ] Create `integrations/hyperframes/secret-env.md` documenting `TAMDOMA_ELEVENLABS_API_KEY` (framework default) and the per-client `api_key_env` override contract.
- [ ] Add pinned `hyperframes` dependency to root `package.json`.
- [ ] Confirm `bun install` succeeds.
- [ ] Confirm `bun run integrations:verify` still passes (the verifier's behavior may need a small change to skip kind-incompatible checks for non-HTTP-runner integrations).
- [ ] Register the integration in `.claude/docs/reference-index.md`.

### Workstream F — `dev-cf-pages-deploy` Extension

- [ ] Add `deploy_mode: satellite | pitch` to the skill's input manifest as a required input.
- [ ] Add an input manifest `variants:` block: when `deploy_mode == "pitch"`, required inputs become `pitch_id`, `pitch_root`, optional `pitch_ledger_path`; satellite-mode required keys are not required.
- [ ] Add new subroutines under `subroutines/phases/per-pitch.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/pitch-preflight.md` (or reuse the satellite versions where applicable; pick reuse path during planning synthesis).
- [ ] Update `dev-cf-pages-deploy/SKILL.md` Purpose and Subroutines catalog to document both modes.
- [ ] Update `dev-cf-pages-deploy/kit/quickref.md` to cover both modes.
- [ ] Update `.claude/docs/reference-index.md` description for `dev-cf-pages-deploy`.

### Workstream G — Framework Documentation

- [ ] Add the Hyperframes documented exception block to `.claude/docs/browser-default.md` (surface, reason, return path, review date).
- [ ] Update `.claude/docs/architecture.md` to describe the loosened integration umbrella and the HTTP-runner vs CLI-shellout shape distinction.
- [ ] Update `.claude/docs/framework-overview.md` to mention the `pitch` workspace and the `client-pitch-presentation` blueprint.
- [ ] Audit `.claude/docs/reference-index.md` against every added / renamed / moved file. The merge pass MUST end with zero drift between the live filesystem and the index, per the `tamdoma-merge-issue` contract.

### Workstream H — Verification

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun run integrations:verify` passes (with whatever schema relaxations are required).
- [ ] `bun run framework:verify` passes (with the Hyperframes browser exception recorded).
- [ ] `bun test integrations/tests` passes.
- [ ] `test-audit-backlink-portfolio` fixture suite still passes after the humanizer-kit move.
- [ ] First dogfood run: subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` (or operator-named subdomain). Produces a deployed page with three valid clips, all four checkpoints fire by default, billable-boundary gate fires once.
- [ ] Re-run the same dogfood: previous URL overwritten cleanly; failed simulated mid-render leaves the previous successful pitch live and quarantines staging.

## Acceptance Criteria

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
