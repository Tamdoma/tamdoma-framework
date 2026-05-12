# Position

The planning brief at `planning/plan.md` locks the right architectural calls. The seed reads like a "ship Hyperframes" issue but is actually four issues braided together: (1) a framework-contract loosening of `integrations/`; (2) a shared-discipline promotion (Joanna Wiebe methodology + Humanizer kit to `_shared/libraries/`) that touches two existing skills; (3) a deploy-skill generalization (`dev-cf-pages-deploy` extended out of its satellite-network-only inputs); and (4) a new pitch pipeline. Treating them as one merged issue is fine — the user explicitly chose this shape — as long as the implementation phase orders the load-bearing changes (the umbrella relax, the shared-library promotion, the deploy-skill generalization, the documented browser exception) before the pitch pipeline depends on them.

The seed's working names (`marketing` workspace, `marketing-pitch-video` blueprint, `dev-build-client-report` mega-skill) are all retired. The final shape:

- Workspace `.claude/workspaces/pitch/` (flat shape matching `seo/`, `website/`, `landing-pages/`).
- Blueprint `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — the deliverable is an HTML presentation that interleaves Wiebe-toned text with Hyperframes clips, not "just a video".
- Skill `.claude/skills/dev-create-pitch/` (one cohesive end-to-end skill, partitioned subroutines).
- Sibling `.claude/skills/write-draft-pitch-copy/` (Wiebe + VOC + Humanizer discipline; produces both narration scripts and reader copy).
- `integrations/hyperframes/` (CLI-shellout shape: `config.yaml`, `README.md`, `SETUP.md`, `secret-env.md`. No `index.ts`, no `commands/`, no HTTP runner.)
- `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` (promoted from `write-draft-landing-copy/libraries/`).
- `.claude/skills/_shared/libraries/humanizer-contract/` (promoted from `test-audit-backlink-portfolio/kit/humanizer-contract/`).

The seed's `admin-update-integration` proposal is removed entirely from v1 per user direction — each integration updates natively per its own README; the framework does not own a generic update flow. The seed's `robots.txt` mutation is removed entirely from v1 — per-page `<meta name="robots">` + CF Pages `_headers` `X-Robots-Tag` enforce noindex without touching the end-client's robots.txt. The seed's per-blueprint nested folder structure is rejected in favor of the existing flat workspace shape. The seed's mixed one-segment and two-segment subroutine IDs are corrected to mandatory two-segment IDs per `.claude/workflow/skill-shape-contract.md:36-38`.

The seed claims the Hyperframes browser exception is "authorized per `browser-default.md:49-60`" — but those lines describe the *exception-block shape*, not an actual recorded exception. The exception is forward-looking; it must be written into `.claude/docs/browser-default.md` in the same pass that adds `integrations/hyperframes/`, otherwise `framework:verify`'s `default-browser-policy` scan will flag the integration as a Tier-3 violation.

The pitch deliverable is fundamentally a written artifact with embedded motion — not the reverse. The framework's writing discipline (`write-draft-landing-copy`'s Joanna Wiebe methodology, `test-audit-backlink-portfolio`'s Humanizer two-pass-audit) is the load-bearing primitive; the Hyperframes engine is the rendering layer below it. Treating the writing as a first-class sibling skill (`write-draft-pitch-copy`) rather than a subroutine inside `dev-create-pitch` is the framework-aligned shape.

# Recommended Direction

## Order the work so contract changes land before consumer changes

The implementation has four load-bearing prerequisites that ship sequentially before the pitch pipeline begins:

1. **Loosen the `integrations/` umbrella schema.** `integrations/docs/README.md`'s Locked Config Schema is reduced to `integration:` + `status:` + a per-integration README. HTTP-runner-specific fields (`profiles`, `agent_api`, `required_scopes`, `base_url`) move under an explicit optional sub-section labelled "HTTP-Runner Integrations". A second sub-section labels "CLI-Shellout Integrations" and specifies the bare minimum (pinned version + SETUP.md + secret-env declaration). `integrations/docs/add-integration.md` splits its checklist into the two shapes. `integrations/verify.ts` is relaxed so the absence of HTTP-runner fields is no longer a hard failure for integrations that declare a CLI-shellout shape.

2. **Promote the writing-discipline libraries to `_shared/`.** `kit/humanizer-contract/` moves from `.claude/skills/test-audit-backlink-portfolio/kit/` to `.claude/skills/_shared/libraries/humanizer-contract/` (every file: INDEX.md, SKILL.md, bibliography, caveat, exceptions, two-pass-audit, wikipedia-signs-of-ai-writing, heuristics/, rules/). `libraries/joanna-wiebe-methodology.md` moves from `.claude/skills/write-draft-landing-copy/libraries/` to `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`. Every resolver path inside `test-audit-backlink-portfolio` that points at `kit/humanizer-contract/...` is rewritten to the new shared path (`validation/anti-ai-smell`, `validation/source-citation-check`, fixture INDEX references). `write-draft-landing-copy/SKILL.md`'s `libraries.required` reference is rewritten. Both skills' canonical fixture suites run after the move; zero regression is the gate. (`.claude/docs/creating-components.md:248-249` — "3+ consumer → shared" rule. Pitch is the third consumer; the rule is satisfied.)

3. **Generalize `dev-cf-pages-deploy`.** Add a `deploy_mode: satellite | pitch` input discriminator and a `variants:` block to the input manifest at `.claude/skills/dev-cf-pages-deploy/SKILL.md:14-27`. Satellite mode continues to require `site_id`, `site_root`, `network_config_path`, `ledger_path`. Pitch mode requires `pitch_id`, `pitch_root`, optionally `pitch_ledger_path`. New subroutines `subroutines/phases/per-pitch.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/pitch-preflight.md` are added; existing `connectors/wrangler-project` and liveness-verification subroutines are reused. SKILL.md Purpose and Subroutines catalog document both modes. The framework's deploy contract is generalized without a second deploy skill, satisfying the user's "extend with new subroutines + update framework docs" direction.

4. **Document the Hyperframes browser-policy exception.** Add an exception block to `.claude/docs/browser-default.md` (surface = `@hyperframes/engine` and `npx hyperframes render` / `npx hyperframes preview` shellouts originating from `dev-create-pitch`; reason = third-party rendering engine whose Puppeteer driver is internal to its implementation; return path = if Hyperframes upstream adds a CDP-driver attachment mode, migrate to drive through `browser-core` and retire the exception; review date = annual, anchored to Hyperframes' release cadence). `framework:verify`'s `default-browser-policy` scan and `browser-default-chain` proof must continue to pass after the exception lands.

Only after these four land does the pitch pipeline become safe to add.

## Implement the pitch pipeline as one cohesive skill following the heavyweight-pipeline precedent

`dev-create-pitch` is the framework-aligned shape per user direction. The precedents are `test-audit-backlink-portfolio` (one skill, dozens of subroutines across `prep/`, `analysis/`, `validation/`, `report/`, `finalize/`) and `dev-cf-pages-deploy` (one skill, `phases/per-site`, `prep/`, `validation/`, `connectors/`, `verification/`, `finalize/`). The pitch pipeline is comparably cohesive — state flows linearly through outline → narration scripting → composition authoring → narration synthesis → render → assemble → deploy with checkpoint pauses. Splitting it across `arch-`, `design-`, `dev-` skills would add orchestration ceremony without enabling reuse, because none of the per-phase outputs are consumed outside this pipeline.

Subroutine partitions use the existing informative-not-exhaustive list from `.claude/workflow/skill-shape-contract.md:38`, plus a new `composition/` partition added via a `.claude/skills/_shared/subroutines/README.md` addendum (the contract permits this as informative). The subroutine tree:

- `subroutines/phases/per-pitch.md` — end-to-end orchestrator subroutine (matches `dev-cf-pages-deploy`'s `phases/per-site` pattern).
- `subroutines/prep/select-mode.md` — subfolder vs subdomain choice via `AskUserQuestion`. Warns when subfolder is selected but no `website/` deliverable exists.
- `subroutines/prep/resolve-voice-engine.md` — hybrid resolver: per-client `api_key_env` → `TAMDOMA_ELEVENLABS_API_KEY` → Kokoro fallback voice. Halts with `MISSING_ELEVENLABS_KEY` only when no chain resolves.
- `subroutines/prep/discover-pitch-sources.md` — cross-workspace artifact discovery using `AskUserQuestion` to let the operator curate which deliverables feed which sections.
- `subroutines/prep/estimate-narration-cost.md` — character-count estimator across the approved outline; surfaces dollar cost; halts unless operator confirms Y/N before any ElevenLabs synthesis call fires.
- `subroutines/prep/check-runtime-prereqs.md` — Node 22 detection, FFmpeg detection, headless Chrome detection. Halts pointing at `integrations/hyperframes/SETUP.md` on missing prereqs.
- `subroutines/composition/draft-pitch-outline.md` — outline draft including section structure and clip assignment. Consumes operator-curated artifacts. Operator approves before any clip authoring.
- `subroutines/composition/emit-tailwind-token-block.md` — design-token → Tailwind v4 `<style>` block emitter with co-brand slots (`--brand-primary-*`, `--brand-secondary-*`). Injected into every Hyperframes composition's `<head>`.
- `subroutines/composition/clip-hook-intro.md`, `clip-cta-outro.md`, `clip-data-viz.md`, `clip-site-walkthrough.md`, `clip-talking-points-reveal.md`, `clip-before-after-comparison.md` — six day-1 clip-type composition templates.
- `subroutines/composition/author-bespoke-clip.md` — open agent-composed clip for sections that don't fit the catalog. Mandatory operator review checkpoint.
- `subroutines/media/synthesize-narration.md` — batched ElevenLabs synthesis after the billable-boundary gate. Writes `clips/<clip-id>/narration.mp3`. Stores `clone_path: ui` clones as a one-time operator action; `clone_path: api` invokes `POST /v1/voices/add` programmatically when given a consent-confirmed sample.
- `subroutines/media/render-clip.md` — per-clip `npx hyperframes render` shellout. Operator-configurable concurrency via `client-pitch-presentation-config.json`'s `render_concurrency` field (default `1`, max `4`). Halt-on-failure quarantines `<pitch-root>.staging/` to `<pitch-root>.failed.<ISO>/`.
- `subroutines/finalize/assemble-pitch-page.md` — Astro page assembly. Embeds `<hyperframes-player>` per clip. Applies per-page `<meta name="robots" content="noindex, nofollow">`. Emits CF Pages `_headers` rule for `X-Robots-Tag: noindex, nofollow` on the pitch URL subtree.
- `subroutines/finalize/atomic-publish.md` — atomic-swap staged Astro project into live URL. Previous successful pitch is preserved if staging swap fails.
- `subroutines/invoke/dev-cf-pages-deploy.md` — handoff builder targeting the deploy skill's new `phases/per-pitch` subroutine with `deploy_mode: pitch`.

Every subroutine ID is exactly two segments (`<partition>/<name>`) per `skill-shape-contract.md:36-38`.

## Treat pitch copywriting as a first-class write- sibling skill

`write-draft-pitch-copy` lives as a sibling to `write-draft-landing-copy`. Both consume the shared Joanna Wiebe methodology library and the shared Humanizer kit:

```yaml
libraries:
  required:
    - path: _shared/libraries/copywriting/joanna-wiebe-methodology.md
      default_load: true
    - path: _shared/libraries/humanizer-contract/INDEX.md
      default_load: true
```

The skill produces two output types from one outline:

- **Narration scripts** — TTS-friendly text per clip, no SSML in v1. Conservative duration budget per clip type (`hook-intro: 15s`, `cta-outro: 10s`, `data-viz: 30s`, `site-walkthrough: 45s`, `talking-points-reveal: 60s`, `before-after-comparison: 30s`). The Humanizer two-pass-audit runs on every narration script before synthesis.
- **Reader copy** — section copy for the Astro page surrounding each clip. Wiebe's PAS, Rule of One, 7 Sweeps applied per section. Aimed at non-technical clients.

The narration script and reader copy can differ within a section: the narration is the spoken story arc; the reader copy is the scannable summary. Wiebe's "Rule of One" anchors both to a single conversion focus.

`dev-create-pitch`'s composition subroutines invoke `write-draft-pitch-copy` via the orchestrator's handoff lane, not by reading text files directly. The Wiebe + Humanizer disciplines are owned by the write- skill; the dev- skill consumes its outputs.

## Enforce atomicity and the billable-boundary gate

These are non-negotiable safety primitives for v1:

- **Atomic staged publish.** All clip renders write to `<pitch-root>.staging/`. The assembler only atomic-swaps into `/<slug>/` after every clip succeeded and the operator approved the full-assembly checkpoint. Halts quarantine the staging tree to `<pitch-root>.failed.<ISO>/`. Previous successful pitches are never overwritten by a failed run. This mirrors satellite-network's `08-audit.failed.event-<N>/` and `dev-anonymize-dom`'s `dist.failed.<ISO>/` precedents (both visible in `reference-index.md`).
- **Billable-boundary gate.** Before the first ElevenLabs `POST /v1/text-to-speech` call, `subroutines/prep/estimate-narration-cost.md` estimates character count across all approved-outline narration scripts, surfaces a dollar estimate, and requires explicit operator Y/N. This mirrors `dev-cf-domain-purchase`'s hard Y/N before any paid registration call. Without this gate, a misconfigured re-run loop produces real dollar losses.

## Enforce noindex per page, not via robots.txt

The framework should not mutate end-client `robots.txt` files. Per-page `<meta name="robots" content="noindex, nofollow">` plus a CF Pages `_headers` rule emitting `X-Robots-Tag: noindex, nofollow` for the pitch URL subtree is the simpler, safer enforcement. Subfolder mode publishes on the end-client's own domain; the framework is a guest on that domain and should leave its robots.txt alone.

## Co-brand visibility default by mode

Subfolder mode publishes on the end-client's own domain. Default to `primary_only` — Tamdoma's secondary-brand tokens are not rendered. This prevents the framework from accidentally publishing Tamdoma branding on a white-label client's site.

Subdomain mode publishes on a Tamdoma-managed subdomain. Default to `dual_brand` — Tamdoma's auditor-brand tokens render as "audited by Tamdoma" attributions.

Operator overrides both defaults per pitch via `client-pitch-presentation-config.json`:

```json
{
  "co_brand": "primary_only" | "dual_brand"
}
```

## Voice config supports both UI-clone and API-clone paths

`.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml` carries `clone_path: ui | api`. Operator picks at setup. `ui` path means the operator clones via ElevenLabs' UI and drops the `voice_id` into the YAML manually. `api` path means a setup subroutine calls `POST /v1/voices/add` with a consent-confirmed audio sample. Both paths land at the same downstream contract: `voice_id` resolves at synthesis time.

The Kokoro-cannot-clone caveat is documented prominently in `integrations/hyperframes/SETUP.md` and in the voice config schema's `description:` field, so operators do not waste time providing audio samples expecting Kokoro to consume them.

## Hyperframes plugin manifest is not bundled

`integrations/hyperframes/SETUP.md` instructs the operator to run `npx skills add heygen-com/hyperframes` separately. Hyperframes' authoring slash commands (`/hyperframes`, `/hyperframes-cli`, `/hyperframes-media`) become available to the operator without being bundled into the framework's plugin layer. This keeps the integration bridge minimal and decouples Tamdoma's release cadence from Hyperframes' plugin-manifest cadence.

## Mode selection is operator-explicit per pitch

`subroutines/prep/select-mode.md` always asks the operator via `AskUserQuestion`. No auto-detection. Forces co-brand placement and white-label visibility to be a conscious decision per pitch. When subfolder is selected but the project has no `website/` workspace deliverable to host the pitch under, the subroutine warns the operator and lets them either switch to subdomain or scaffold a `website/` workspace first.

## Dogfood mode

Tamdoma's first pitch is the dogfood. The operator chooses the mode; the framework warns if the prerequisites for the chosen mode are absent (no `website/` deliverable for subfolder mode; no `reports.tamdoma.<tld>` zone for subdomain mode). The framework does not pick the mode for the operator. Genre `audit` is the recommended low-stakes first run.

## Schema-version policy

`pitch-outline.schema.json`, `clip-composition.schema.json`, `voice-config.schema.yaml` ship with `_schema_version: "0.1.0"` (pre-1.0). Raised to `1.0.0` after the first successful dogfood run. Future schema changes follow the existing `_schema_version` semantic-versioning pattern used elsewhere (e.g., `pbn-network-config.schema.json` ships `_schema_version: 0.3.0` per the reference-index entry on `test-audit-pbn-network`).

## Reference-index.md update is a hard merge gate

`tamdoma-merge-issue` halts on `.claude/docs/reference-index.md` drift. The implementation plans the index update in the same edit pass that adds, moves, or renames any file under `.claude/skills/`, `.claude/docs/`, `.claude/workspaces/`, `integrations/`, or root artifacts. This is not optional and is not a follow-up.

# Risks

1. **`integrations/verify.ts` may hard-validate against the existing HTTP-shaped schema.** The loosening must update the verifier to either skip kind-incompatible checks or to validate per declared shape. Mitigation: read `integrations/verify.ts` early in implementation drafting; relax the verifier alongside the schema; add a regression test that runs lens + seo-spider + hyperframes through the verifier and confirms all three pass.

2. **Promoting the Humanizer kit moves the canonical resolver path used by `test-audit-backlink-portfolio`'s `validation/anti-ai-smell` and `validation/source-citation-check`.** The reference-index entry for that skill mentions `kit/humanizer-contract/INDEX.md` resolver chains explicitly. Every internal path reference must move with the kit; the canonical fixture suite (`scripts/verify-validation-fixtures.py`) must pass after the move. Mitigation: do the move in one commit; run the verifier; ship a small follow-up if anything breaks.

3. **The seed's claim that the Hyperframes browser exception is "authorized" is forward-looking, not retrospective.** Without the exception block actually written into `browser-default.md`, `framework:verify`'s `default-browser-policy` scan will treat the new Hyperframes shellout as a Tier-3 violation. Mitigation: write the exception block in the same PR that adds `integrations/hyperframes/`.

4. **`dev-cf-pages-deploy` extension may regress satellite-network deploys.** Adding a `deploy_mode` discriminator and variant inputs to an existing input manifest changes the validator's behavior on every existing call site. The satellite-network blueprint already invokes `dev-cf-pages-deploy` extensively. Mitigation: default `deploy_mode` to `satellite`; existing call sites that don't pass `deploy_mode` continue to behave identically; run the existing satellite-network fixture suite (per the reference-index entry on `dev-cf-pages-deploy` and the `test:cast-pbn-status-report` / `test:audit-pbn-network` framework scripts) after the change.

5. **Operator dual-runtime (Bun + Node 22) is a new setup burden.** The framework's existing operators install Bun only. Adding Node 22 alongside is reasonable but must be documented prominently. Mitigation: `subroutines/prep/check-runtime-prereqs.md` halts with a structured error pointing at `integrations/hyperframes/SETUP.md` if Node 22 / FFmpeg / headless Chrome are missing.

6. **`<hyperframes-player>` web component is a runtime dependency on Hyperframes' frontend bundle.** Every pitch page loads it. If the bundle is large or changes shape across Hyperframes versions, pitch page performance regresses. Mitigation: pin the player version in `integrations/hyperframes/config.yaml`; the assembler subroutine validates the player tag against the pinned version and halts if drift detected. Native `<video>` fallback remains available via per-pitch config override.

7. **Render concurrency operator-configurable adds a per-pitch tunable surface.** Operators may set `render_concurrency: 4` on machines that can't sustain it, producing FFmpeg / Chrome resource starvation. Mitigation: cap at 4 in the schema; default to 1; document the concurrency-vs-resources trade-off in `SETUP.md`.

8. **Dogfood mode: Tamdoma's first pitch must use subdomain mode because the framework repo has no `website/` workspace deliverable.** The seed implies the first dogfood is genre `audit` against Tamdoma itself. Subfolder mode is unavailable until Tamdoma builds its own marketing site under the `website/` workspace. Mitigation: `subroutines/prep/select-mode.md` warns the operator when subfolder is selected without a `website/` deliverable; subdomain mode is recommended for the dogfood. The framework does not auto-switch.

9. **Co-brand `primary_only` default in subfolder mode silently drops Tamdoma branding from the dogfood.** If Tamdoma runs its own first pitch in subdomain mode (likely, per risk 8), `dual_brand` applies and Tamdoma branding is visible. But if a future Tamdoma-on-Tamdoma pitch lands in subfolder mode (e.g., Tamdoma's own website ships and the audit lives at `tamdoma.<tld>/audit/`), the default would hide Tamdoma branding on Tamdoma's own site. Mitigation: the override is operator-explicit per pitch in config; document the default in the blueprint manifest's section that introduces co-brand.

10. **Atomic publish staging path must be deterministic and concurrency-safe.** Two concurrent pitch runs against the same client+genre racing on `<pitch-root>.staging/` produce undefined behavior. Mitigation: lockfile under `<pitch-root>.lock` per the satellite-network precedent (admin-pbn-network-teardown's lockfile pattern visible in reference-index); halt with `PITCH_LOCK_HELD` if another run holds the lock.

11. **Humanizer kit + Wiebe library promotion to `_shared/libraries/copywriting/` introduces a new `copywriting/` partition under `_shared/libraries/`.** Existing `_shared/libraries/` does not have a `copywriting/` partition. Mitigation: document the new partition in `_shared/libraries/README.md` if one exists; otherwise the partition is created implicitly by the file move.

12. **`write-draft-landing-copy` ships `context_loading: legacy_full` mode per its frontmatter.** Moving the Wiebe library to `_shared/libraries/copywriting/` may affect that legacy-full loading behavior. Mitigation: verify the legacy_full mode still loads from the new shared path; if not, raise the issue during implementation drafting and either update `context_loading` semantics or absorb the legacy-full file under the shared path.

# Simpler Alternative

**Skip the `integrations/` loosening entirely and place Hyperframes elsewhere.**

If the umbrella relax balloons during implementation drafting (because `integrations/verify.ts` is widely depended on, or the runner contract turns out to be implicitly enforced across many tests), the smallest v1 surface is:

- Keep `integrations/` untouched. lens and seo-spider continue to use the existing Locked Config Schema.
- Place Hyperframes setup notes under `.claude/skills/dev-create-pitch/integration/hyperframes/SETUP.md` (skill-internal, not under root `integrations/`).
- The framework gains a pitch pipeline but does not formalize a second integration shape.

This alternative is rejected by user direction ("hold them inside of the /integrations/ folder"). It is recorded here so that if the umbrella relax balloons during implementation, this is the documented fallback that protects the rest of the work.

**Defer the `dev-cf-pages-deploy` extension; shell out to `npx wrangler pages deploy` directly.**

If the deploy skill's variant-input changes prove regressive against satellite-network deploys, the pitch pipeline can deploy via direct `npx wrangler pages deploy` from `subroutines/finalize/deploy-pitch.md` without involving the deploy skill at all. This loses the framework's deploy-evidence + liveness-verification contract but ships v1 faster. The user explicitly chose extension; this alternative is recorded only as a fallback if extension proves unsafe.

**Absorb pitch copy as a subroutine inside `dev-create-pitch` instead of a sibling write- skill.**

If the shared-library promotion turns out to be heavier than expected (e.g., `test-audit-backlink-portfolio`'s fixture suite regresses and the fix is non-trivial), the v1 fallback is to absorb pitch copywriting as `subroutines/composition/draft-section-copy.md` inside `dev-create-pitch`, referencing the libraries by their existing in-skill paths. This loses the discoverable write- skill pattern and forces `dev-create-pitch` to own writing discipline. The user explicitly chose sibling skill + promotion; this alternative is recorded only as a fallback.

# Checklist

The detailed execution checklist lives in `planning/plan.md` under `## Detailed Checklist` (Workstreams A through H). The high-leverage prerequisites Claude considers load-bearing before the pitch pipeline begins implementation:

- [ ] Loosen `integrations/docs/README.md` Locked Config Schema; split `integrations/docs/add-integration.md` checklist into HTTP-runner and CLI-shellout shapes; update `integrations/verify.ts` to accept the loosened schema; confirm lens + seo-spider + a fixture hyperframes config all pass the verifier.
- [ ] Promote `kit/humanizer-contract/` to `.claude/skills/_shared/libraries/humanizer-contract/`; rewrite every resolver path in `test-audit-backlink-portfolio`; run `scripts/verify-validation-fixtures.py`; confirm zero regression.
- [ ] Promote `libraries/joanna-wiebe-methodology.md` to `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`; update `write-draft-landing-copy/SKILL.md` reference; confirm `context_loading: legacy_full` still works against the new path.
- [ ] Add the Hyperframes documented exception block to `.claude/docs/browser-default.md` (surface / reason / return path / review date); confirm `framework:verify` still passes.
- [ ] Generalize `dev-cf-pages-deploy/SKILL.md` with `deploy_mode: satellite | pitch` discriminator + `variants:` block; add `subroutines/phases/per-pitch.md` and supporting subroutines; confirm satellite-network regression suite passes.
- [ ] Author `.claude/skills/dev-create-pitch/` end-to-end with phase-aligned subroutines under `phases/`, `prep/`, `composition/`, `media/`, `finalize/`, `invoke/`. Every subroutine ID is two-segment.
- [ ] Author `.claude/skills/write-draft-pitch-copy/` consuming both shared libraries; producing TTS narration scripts + reader copy.
- [ ] Stand up `.claude/workspaces/pitch/` (flat shape: workspace-root `manifest.yaml` + `blueprints/client-pitch-presentation.md` + workspace-root `schemas/`).
- [ ] Stand up `integrations/hyperframes/` with `README.md`, `SETUP.md`, `config.yaml`, `secret-env.md`. Pin `hyperframes` in root `package.json`.
- [ ] Update `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/reference-index.md` for every new / moved / renamed file. Zero drift is the merge gate.
- [ ] First dogfood: subdomain mode (because Tamdoma has no `website/` deliverable), genre `audit`, against Tamdoma's chosen subdomain. Verify all four checkpoints fire, billable gate fires once, atomic staged publish lands cleanly, re-run overwrites atomically, simulated mid-render failure quarantines staging without disturbing the previous live pitch, `<hyperframes-player>` embeds work in modern browsers, narration synthesizes via ElevenLabs UI-cloned voice or Kokoro fallback as configured.

## Rebuttal Addendum

Pending rebuttal addendum. Claude writes this after reading `planning/codex.md`'s independent position; Claude must not read Codex's rebuttal addendum before drafting this one.

## Addendum Log

- 2026-05-12: Independent planning position drafted. Locked forks resolved during AskUserQuestion intake are captured in `planning/plan.md` under `## Decision Framing`; this consultant file:
  - retires the seed's working names (`marketing`, `marketing-pitch-video`, `dev-build-client-report`) in favor of the user-chosen final shape (`pitch`, `client-pitch-presentation`, `dev-create-pitch` + sibling `write-draft-pitch-copy`)
  - frames the deliverable explicitly as a Wiebe-toned HTML presentation with embedded Hyperframes clips (not "just a video")
  - removes `admin-update-integration` (v2) and `robots.txt` mutation (per-page meta only) entirely from v1
  - sequences four load-bearing prerequisites (integrations umbrella relax, shared-library promotion, deploy skill generalization, documented browser exception) ahead of the pitch pipeline
  - grounds every recommended call in framework anchors (`test-audit-backlink-portfolio`, `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `write-draft-landing-copy`, `creating-components.md` shared-promotion rule, `skill-shape-contract.md` two-segment-ID rule, `browser-default.md` exception slot)
  - records simpler-alternative fallbacks for each load-bearing prerequisite so the implementation phase has a documented escape if any prerequisite balloons in cost.
