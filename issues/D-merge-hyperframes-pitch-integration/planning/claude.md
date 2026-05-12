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

Codex's independent position is largely compatible with the brief and with this consultant file. The areas of genuine agreement are wide: workspace-plus-blueprint shape, `pitch` workspace + `client-pitch-presentation` blueprint, sibling `write-draft-pitch-copy` skill, shared-library promotion via the "3+ consumer" rule, atomic staged publish, billable-boundary gate, `deploy_mode` discriminator on `dev-cf-pages-deploy`, no `robots.txt` mutation, schema-version `0.1.0` policy, and reference-index drift as a merge gate. Where Codex pushes back, he is mostly right in ways that strengthen the plan; one push-back needs a partial re-framing rather than full adoption. The substantive responses follow.

### Codex is right that loosening the docs is not enough — the integration runtime code must change in the same pass

Codex's strongest correction is that `integrations/docs/README.md` is downstream of code that hard-enforces the HTTP-runner shape. Grounded against the live surfaces:

- `integrations/_internal/config.ts:55-59` calls `ensureObject(config.profiles, 'profiles')` and throws `if (profileEntries.length === 0)`. `profiles` is non-optional; a Hyperframes `config.yaml` without `profiles` rejects at load time.
- `integrations/_internal/config.ts:69` calls `ensureObject(config.agent_api, 'agent_api')`. `agent_api` is non-optional.
- `integrations/_internal/config.ts:77-78` calls `ensureString(agentApi.base_path, ...)` and `ensureStringArray(agentApi.required_scopes, ...)`. Both non-optional.
- `integrations/_internal/registry.ts:74-85` walks every directory under `integrations/` that has a `config.yaml`, then unconditionally `import`s `integrations/<slug>/index.ts`. A Hyperframes folder without `index.ts` throws inside `loadRegistry` before any consumer runs.
- `integrations/_internal/registry.ts:42-54` validates `commands`, `writeCommands`, `buildExchangePayload` on the imported module. These are HTTP-runner-shaped.
- `integrations/verify.ts:38-48` iterates every registry entry and asserts the presence of `commands/{doctor,project,pull,resolve}.ts` plus `index.ts`. A docs-only Hyperframes folder fails `bun run integrations:verify` at this loop.

Claude's independent position acknowledged this risk at `# Risks` item 1, but Codex correctly upgrades it from "may need a verifier tweak" to a first-order workstream. **Synthesis must absorb the following changes into Workstream E ("`integrations/hyperframes/` Bridge") and surface them as load-bearing implementation steps:**

- Add a `kind: 'http-runner' | 'cli-shellout'` discriminator to `IntegrationConfig` in `integrations/_internal/types.ts`. Default `kind: 'http-runner'` when absent so `lens` and `seo-spider` continue to validate without migration; add the explicit `kind: cli-shellout` line to `integrations/hyperframes/config.yaml`.
- Make `validateIntegrationConfig` in `integrations/_internal/config.ts` a discriminated union. For `kind: 'http-runner'`, the existing `profiles` / `agent_api` validation runs. For `kind: 'cli-shellout'`, validate a minimal CLI-shellout block (e.g., `cli: { package: string; binary: string; pinned_version: string; setup_doc: 'SETUP.md' }`) and skip the HTTP-runner-only fields entirely. Codex's "loose optional object" objection is correctly addressed by the discriminated union — optional HTTP fields would let a malformed CLI integration silently fall through; the discriminator forces a deterministic dispatch.
- Make `loadRegistry` in `integrations/_internal/registry.ts` dispatch on `kind`. For `cli-shellout`, skip the `index.ts` import and skip the module-shape validation; either register a stub module entry whose `commands` is empty and whose `writeCommands` is `[]`, or pre-read `config.yaml.kind` and never enter the import-and-validate branch for non-HTTP-runner integrations. Pick the simpler option during implementation drafting.
- Update `integrations/verify.ts:38-48`: when iterating the registry, branch on `kind`. For `http-runner` the existing assertions run unchanged. For `cli-shellout` the loop checks `README.md`, `SETUP.md`, `config.yaml`, `secret-env.md` and skips the `commands/` and `index.ts` checks.
- Update `integrations/tests/runner.test.ts` and add an `integrations/tests/hyperframes.test.ts` that registers a fixture cli-shellout config and confirms `loadIntegrationConfig`, `loadRegistry`, and the verifier all pass.

Codex's checklist items 1-4 are adopted in full. The discriminator pattern is materially safer than "make HTTP fields optional," and the implementation pass must own both the loosened docs and the loosened runtime in one commit window.

### Codex is right that the blueprint, not `dev-create-pitch`, sequences `write-draft-pitch-copy`

Claude's independent position phrased the writing-to-rendering boundary as "`dev-create-pitch`'s composition subroutines invoke `write-draft-pitch-copy` via the orchestrator's handoff lane." Re-grounded against `.claude/workflow/skill-shape-contract.md:42-46` — "Subroutines must not: dispatch to a sibling subroutine [or] spawn another `Task`/`Agent` against another skill" — Codex is correct that a dev-skill subroutine cannot dispatch a Task to a sibling write-skill, regardless of the phrasing. The framework's leaf-executor rule (`#subroutine-as-execution-procedure`) forbids it at three layers: platform, permission posture, and contract.

The framework-correct pattern is visible in `.claude/workspaces/seo/blueprints/satellite-network.md:40-71`: writing skills are sequenced as their own blueprint phases (`per-site-content-weave` invokes `write-pbn-content`) ahead of build phases (`per-site-build` invokes `dev-build-astro`), and the deploy skill is a separate phase (`per-site-deploy` invokes `dev-cf-pages-deploy`). The orchestrator dispatches each skill via its phase. **Synthesis must rewrite the pitch blueprint phase list to sequence `write-draft-pitch-copy` as its own phase** between `outline` and `composition`:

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
  - name: deploy
    skill: dev-cf-pages-deploy
    scope: pitch
```

`dev-create-pitch`'s composition subroutines consume the approved copy/narration artifacts at known paths under `.spec/workspaces/pitch/<client>/copy/` (analogous to how `dev-build-astro` consumes `write-pbn-content`'s artifacts). The composition subroutines themselves never spawn a Task against `write-draft-pitch-copy`.

The same correction applies to Claude's earlier `subroutines/invoke/dev-cf-pages-deploy.md` framing. The `invoke/` partition's existing precedent (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`) invokes a subordinate browser-pack recipe through `connectors/browser-automation`, not a sibling skill. **Replace `subroutines/invoke/dev-cf-pages-deploy.md` with `subroutines/finalize/build-deploy-handoff.md`** that emits the handoff JSON the orchestrator carries into the `deploy` phase. The phase, not the subroutine, dispatches the skill. Deliverables list item 27 in `plan.md` must be renamed accordingly.

### Codex's discriminated-union choice is materially better than "make HTTP fields optional"

Claude's independent position framed the loosening as "the required schema is reduced to `integration:` + `status:` + a README; HTTP-runner-specific fields move under an explicit optional sub-section." Codex correctly observes that "optional fields that accidentally recreate fallback behavior" is the trap pattern: a malformed cli-shellout integration that drops `profiles` would silently be accepted as HTTP-runner-with-missing-profiles unless the verifier carries a side-channel signal. A `kind:` discriminator forces deterministic dispatch in both `validateIntegrationConfig` and `verify.ts`. **Synthesis adopts the discriminator pattern in full.** The naming `kind: 'http-runner' | 'cli-shellout'` is preferred over `shape:` because `kind` is the conventional discriminator name in TypeScript discriminated unions and reads cleanly in the YAML config.

### Codex's browser-policy concern is partially correct — the exception block alone may not be sufficient

Codex notes that "the default browser scanner does not treat a prose exception as an automatic allowlist." `.claude/docs/browser-default.md:51-60` defines the documented-exception shape, but the scanner that enforces Tier-3 patterns decides what to allow on the basis of file paths and pattern matches, not on the basis of prose elsewhere in `browser-default.md`.

Three responses:

1. **Where the implementation should land Hyperframes' Puppeteer surface.** The Tier-3 forbidden pattern is inline `puppeteer` / `playwright` outside `browser-core/`. The Hyperframes surface that Tamdoma invokes is `npx hyperframes render` — a shellout. The string `puppeteer` does not appear in any Tamdoma-authored file; it lives inside the third-party `hyperframes` npm package's transitive dependencies. The scanner should not match against `node_modules/`. **Verify during implementation drafting** that no Tamdoma-authored skill, hook, or workflow file mentions `puppeteer` or `playwright` literally; if any does (e.g., in a comment explaining the integration), rewrite the wording to avoid the literal string and rely on the documented exception block plus per-integration prose.
2. **The exception block remains valuable.** It exists as the audit trail and the return-path declaration even when the scanner does not consult it programmatically. The `surface / reason / return path / review date` shape is the framework's institutional memory.
3. **If `framework:verify` flags the integration despite the above, the fix is a scanner-side allowlist entry** pointing at `integrations/hyperframes/` plus `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md` — implemented in the same workstream as the loosened verifier, not as a follow-up. Synthesis should add this as a verification step in Workstream H, gated on the actual scanner behavior observed during implementation drafting.

Codex's checklist item on browser-policy is reframed: the synthesis owns confirming that no Tamdoma-authored source line literally contains `puppeteer`/`playwright`, plus the scanner allowlist if needed.

### Codex's package-identity verification step is adopted

Codex's checklist item 9: "Verify package identity and exact Hyperframes CLI command before pinning the dependency or documenting operator setup." Claude's plan pinned a `hyperframes` npm package without verifying upstream identity. The registry may host the package under `@hyperframes/cli`, `hyperframes`, `@heygen/hyperframes`, or another scope. **Synthesis must add an explicit first implementation step**: resolve the canonical npm package name and binary name against the upstream `heygen-com/hyperframes` repository (or operator-confirmed source), then pin the exact name + version in `package.json` and `integrations/hyperframes/config.yaml`. The Hyperframes CLI invocation in `subroutines/media/render-clip.md` must match the verified binary name (`npx hyperframes render` vs. `npx @hyperframes/cli render` vs. another shape).

### Codex's simpler alternative is compatible with Claude's simpler alternatives

Codex proposes "cut only the deployment extension from v1: produce a verified local Astro pitch artifact... add the `dev-cf-pages-deploy` pitch lane as a follow-up issue." This is a different fallback from Claude's three simpler alternatives (skip the `integrations/` loosening; defer the deploy extension via direct `npx wrangler pages deploy`; absorb pitch copy into `dev-create-pitch`). The two sets are non-overlapping protections: Codex protects v1 against deploy-extension regression on satellite-network; Claude protects v1 against runtime-loosening blast radius and against shared-library promotion regressing the backlink-audit fixture suite. **Synthesis records both fallback sets in the merged Simpler Alternative section** so the implementation phase has documented escape hatches for each load-bearing prerequisite independently. The first-choice path remains the full plan.

### Minor divergences synthesis must arbitrate

- **`composition/` partition naming.** Both consultants land on `composition/<name>` as the new partition and on documenting it in `_shared/subroutines/README.md`. The brief's open decision (composition vs. targeted) is closed in favor of `composition/`. Codex agrees explicitly in his Recommended Direction item 4.
- **Subroutine-level invoke vs. blueprint-phase dispatch for `dev-cf-pages-deploy`.** Resolved above in favor of blueprint-phase dispatch (Codex correct). The `invoke/` partition is reserved for invoking subordinate recipes/packs, not sibling skills.
- **Integration-runtime workstream ordering.** Claude's four-prerequisite ordering (umbrella relax → library promotion → deploy generalization → browser exception) is preserved, with the umbrella-relax prerequisite now explicitly including the runtime-code discriminated-union work as its first sub-step. Codex's emphasis on "promote the integration-code changes from a possible verification tweak to a first-order workstream" is honored by elevating the runtime changes into Workstream E's primary deliverables.

### Net position

Synthesis should adopt Codex's three strongest corrections — runtime discriminated union, blueprint-level sequencing of `write-draft-pitch-copy`, and package-identity verification — and merge them into the brief's existing structure. None of Codex's corrections shrink the user-facing goal; all three tighten contracts that Claude's independent position underspecified. The merged plan ships the same deliverable with stronger boundaries between integration shapes, between skill ownership, and between the framework's writing and rendering disciplines.

## Rebuttal-of-Rebuttal

Written after reading `planning/codex.md`'s `## Rebuttal Addendum`. The user explicitly requested a second-order round; per `## Synthesis Rule` item 7, extra rebuttal rounds happen only when the user opts in.

The two consultant positions have substantially converged. Codex's rebuttal raises four points; three of them are already addressed by Claude's `## Rebuttal Addendum` (which Codex did not read before drafting his rebuttal, per the workflow's leaf-rebuttal rule), and one is a genuine new fork worth conceding.

### Item 1 (integration-code blast radius) — already conceded; alignment confirmed

Codex notes that Claude "names `integrations/verify.ts`, but the current runtime also hard-requires HTTP-runner structure in `integrations/_internal/config.ts` and `integrations/_internal/registry.ts`." This is framed against Claude's *independent position*'s `# Risks` item 1, which only named `verify.ts`. Claude's rebuttal addendum (which Codex did not read) already enumerated every runtime surface Codex names — `_internal/config.ts:55-59`, `_internal/config.ts:69`, `_internal/registry.ts:74-85`, `_internal/registry.ts:42-54`, `verify.ts:38-48` — and proposed the discriminated-union pattern as the resolution. Synthesis carries this forward without further argument; the two positions are aligned.

### Item 2 (`deploy_mode` default) — Codex is right; concede

This is the one genuinely new fork in Codex's rebuttal, and it is the right call. Claude's `# Risks` item 4 proposed "default `deploy_mode` to `satellite`; existing call sites that don't pass `deploy_mode` continue to behave identically." Codex correctly identifies this as a "compatibility shortcut" that "creates hidden behavior in a newly generalized deploy contract."

The framework's input-manifest contract exists precisely so the orchestrator and hooks can reject missing required inputs at validation time rather than silently default. A hidden `deploy_mode: satellite` fallback violates that contract's spirit: every existing call site would carry an implicit assumption that a casual reader couldn't see, and a future audit of `dev-cf-pages-deploy`'s call sites couldn't distinguish "intentional satellite mode" from "forgot to set the mode." The migration cost is small and bounded:

- One change to `.claude/workspaces/seo/blueprints/satellite-network.md`'s `per-site-deploy` phase to carry `inputs: { deploy_mode: satellite }` (or whatever the framework's per-phase input-override surface is).
- Any handoff-construction surface inside `dev-cf-pages-deploy` itself (or its callers) that builds a Task envelope from phase metadata must emit `deploy_mode` explicitly.
- The skill's input manifest declares `deploy_mode` required with no default.

**Synthesis adopts Codex's position**: `deploy_mode` is a required input with no default. Workstream F gains an explicit migration step for the `satellite-network.md` blueprint phase, and the implementation pass verifies that the satellite-network regression suite still passes after the migration.

This concession also strengthens the `dev-cf-pages-deploy` extension story for `tamdoma-check-issue` and `tamdoma-merge-issue` review: the deploy contract is now genuinely generalized with no legacy default magic, not "extended with a compatibility shim."

### Item 3 (cross-skill ownership / leaf-executor rule) — already conceded; alignment confirmed

Codex repeats the leaf-executor concern about Claude's "composition subroutines invoke `write-draft-pitch-copy`" language. Claude's rebuttal addendum already conceded this in full, cited `.claude/workflow/skill-shape-contract.md:42-46`, provided the corrected blueprint phase YAML (`pitch-copy` as its own phase between `outline` and `narration-synthesis`), and replaced the planned `subroutines/invoke/dev-cf-pages-deploy.md` with `subroutines/finalize/build-deploy-handoff.md`. Synthesis carries this forward without further argument.

### Item 4 (browser-policy scanner specifics) — partially addressed; adopt Codex's "test-covered" qualifier

Codex sharpens the scanner concern with the specific observation that "the live scanner skips `.claude/docs/**` and still scans skill markdown, hooks, workflow files, and skill scripts." Claude's rebuttal addendum already covered:
1. Verify no Tamdoma-authored skill, hook, or workflow file literally mentions `puppeteer`/`playwright`.
2. Keep the `browser-default.md` exception block as durable audit trail.
3. Add a scanner-side allowlist entry gated on observed scanner behavior.

Codex adds one element worth adopting: the scanner extension should be "narrow" and "test-covered." Claude's rebuttal said "gated on the actual scanner behavior observed during implementation drafting" but did not require a test alongside the allowlist. **Synthesis adopts Codex's tightening**: if a scanner allowlist entry is required, it ships with a hook-level unit test that asserts the allowlist matches exactly the Hyperframes-specific surface (`integrations/hyperframes/**` and the Hyperframes shellout subroutine path under `dev-create-pitch/subroutines/media/`) and rejects an unrelated forbidden-pattern occurrence. The test surface is `.claude/hooks/tests/` per the framework's existing hook-test placement.

### Item 5 (simpler alternatives stay out of the primary plan) — alignment in framing

Codex notes that "synthesis should keep [the fallback alternatives] out of the primary plan" and asks for risk reduction via "ordering and verification, not by pre-authorizing a smaller architecture." Claude's independent position and rebuttal addendum both placed the simpler alternatives under `# Simpler Alternative`, which is by definition the documented fallback section, not the primary plan. The primary plan is the brief at `planning/plan.md` plus the merged `## Recommended Direction` in both consultant files. **No drift here.** Synthesis preserves the `# Simpler Alternative` section in the merged brief as a residual-risk capture surface for the implementation phase, exactly as Codex describes ("emergency cuts"), not as alternatives that compete with the primary plan.

### Updated net position after the second-order round

Synthesis now has exactly one remaining decision that this round changed: **`deploy_mode` is required, not defaulted.** Every other point in Codex's rebuttal is either already in Claude's rebuttal or a sharpening that synthesis can absorb without further deliberation. The merged plan:

1. Loosens `integrations/` via the `kind: 'http-runner' | 'cli-shellout'` discriminator in `_internal/config.ts`, `_internal/types.ts`, `_internal/registry.ts`, and `verify.ts`. Tests for both shapes ship in the same pass.
2. Promotes `kit/humanizer-contract/` and `joanna-wiebe-methodology.md` to `_shared/libraries/` with full reference migration and zero-regression fixture verification.
3. Generalizes `dev-cf-pages-deploy` with a required `deploy_mode: satellite | pitch` input. `satellite-network.md`'s `per-site-deploy` phase is migrated in the same pass to pass `deploy_mode: satellite` explicitly. No hidden default.
4. Adds the Hyperframes browser-policy exception to `browser-default.md`, verifies no Tamdoma-authored source line carries the literal forbidden patterns, and ships a test-covered scanner-side allowlist if `framework:verify` still flags after step 1's verification pass.
5. Sequences the pitch pipeline through blueprint phases (`setup` → `outline` → `pitch-copy` → `narration-synthesis` → `composition` → `render` → `assemble` → `deploy`), with `write-draft-pitch-copy` and `dev-cf-pages-deploy` as orchestrator-dispatched skill phases, not subroutine-invoked targets.
6. Pins the upstream Hyperframes package only after operator-verified package identity and binary-name resolution.

The synthesis pass can finalize `plan.md` against these merged calls. No further forks require user arbitration unless the user wants to revisit a previously-locked decision.

## Addendum: Folder-Grouped Integration Shapes (Fork 1 Re-Open Proposal)

Written at user request after synthesis. The user has proposed an alternative to the synthesized Fork 1 direction. This addendum restates the proposal precisely, analyzes it honestly against the live repo surfaces, and lands on a recommendation that Codex can rebut.

### The user's proposal

Instead of distinguishing integration shapes via a `kind: 'http-runner' | 'cli-shellout'` discriminator inside a flat `integrations/` folder, group integrations into per-shape subfolders. Two sibling subfolders carry the kind distinction in the path itself; each holds the integrations of its shape; each may carry its own `docs/` and (optionally) its own slice of `_internal/`.

```
   Synthesized direction               User's proposal
   (kind discriminator)                (folder grouping)
   ════════════════════                ═══════════════════════════
   integrations/                       integrations/
   ├─ _internal/                       ├─ _internal/
   │  ├─ config.ts (dispatches on     │  ├─ shared.ts (slug, status
   │  │   `kind`)                     │  │   parsers used by both)
   │  ├─ registry.ts                  │  ├─ api/
   │  │   (dispatches on `kind`)      │  │   ├─ config.ts
   │  └─ types.ts                     │  │   ├─ registry.ts
   │      (discriminated union)       │  │   └─ types.ts
   ├─ docs/                           │  └─ cli/
   ├─ lens/                           │      ├─ config.ts
   │  └─ config.yaml                  │      ├─ registry.ts
   │      (kind defaults to api)      │      └─ types.ts
   ├─ seo-spider/                     ├─ docs/
   │  └─ config.yaml                  │   ├─ README.md (overview)
   ├─ hyperframes/                    │   ├─ api-shape.md
   │  └─ config.yaml                  │   └─ cli-shape.md
   │      (kind: cli-shellout)        ├─ api/
   ├─ verify.ts                       │   ├─ lens/
   ├─ _runner.ts                      │   ├─ seo-spider/
   └─ tests/                          │   ├─ _runner.ts
                                      │   ├─ verify.ts
                                      │   └─ tests/
                                      └─ cli/
                                          ├─ hyperframes/
                                          ├─ verify.ts
                                          └─ tests/
```

### Is this technically possible?

**Yes.** Nothing in the framework's contracts forbids it. The discriminator and the subfolder grouping are two valid encodings of the same underlying fact ("this integration is HTTP-runner-shaped vs CLI-shellout-shaped"). The choice is purely about which encoding the framework's contracts and runtime express.

### What changes if we go this way

The grounded surfaces from the synthesized direction still need work, just in different ways:

- `integrations/_internal/config.ts:43-45` — `getIntegrationConfigPath` returns `path.join(repoRoot, 'integrations', integration, 'config.yaml')`. This single-level assumption gets a kind parameter: `getIntegrationConfigPath(repoRoot, kind, integration)` returns `path.join(repoRoot, 'integrations', kind, integration, 'config.yaml')`. Every caller is updated.
- `integrations/_internal/registry.ts:67-108` — `loadRegistry` walks `integrations/` direct children today. In the folder-grouped world it walks `integrations/api/` and `integrations/cli/` separately, tags each discovered slug with its kind, and dispatches the module-shape validation only for `api/` entries. `isIntegrationDir`'s `entry.name !== 'docs' && entry.name !== 'tests'` exclusion becomes a per-kind walk.
- `integrations/verify.ts:15-25` — `assertImportBoundary`'s regex `${integration}/([^'"\\n]+)` becomes `(api|cli)/${integration}/...`. The runner's import pattern shifts to `integrations/api/<integration>/index` (CLI integrations don't import anything; the boundary check just skips them).
- `integrations/verify.ts:38-48` — the per-entry assertion loop branches on kind (same as the discriminator approach), but the path prefix changes from `integrations/<slug>/...` to `integrations/<kind>/<slug>/...`.
- **Existing integrations migrate.** `integrations/lens/` → `integrations/api/lens/`. `integrations/seo-spider/` → `integrations/api/seo-spider/`. Every internal path reference (commands, shared helpers, the runner's import boundary, the verifier, root `package.json` scripts, hooks, skill resolvers, and the `.claude/docs/reference-index.md` entries) is rewritten.

### Pros of the folder-grouped approach

1. **The kind distinction is visible in the path.** An operator browsing the repo sees `integrations/api/` and `integrations/cli/` and immediately knows what's where. With the discriminator, they have to open `config.yaml` and read the `kind:` field to know which shape applies.
2. **Per-kind documentation has a natural home.** `integrations/docs/api-shape.md` and `integrations/docs/cli-shape.md` can be physically separate documents instead of two sub-sections of one document. The add-integration checklist already needs to split into two by either encoding; the folder structure makes the split feel less awkward.
3. **Per-kind `_internal/` machinery is cleaner.** Today's HTTP-runner-specific code in `_internal/profile.ts`, `_internal/session.ts`, `_internal/ssh.ts` is genuinely HTTP-only. Moving it under `_internal/api/` clarifies that those files are not part of the CLI shape's runtime. The CLI shape gets its own (tiny) `_internal/cli/` with whatever helpers it needs.
4. **Per-kind tests are co-located with their shape.** `integrations/api/tests/` exercises HTTP-runner integrations; `integrations/cli/tests/` exercises CLI-shellout integrations. Today's `integrations/tests/` is implicitly HTTP-only.
5. **No backwards-compat default magic.** The discriminator approach uses `kind: 'http-runner'` as a default-when-absent so `lens` and `seo-spider` don't have to migrate their config. The folder-grouped approach makes the migration explicit (move two folders) and then there's nothing to default — the path IS the kind. This mirrors the same argument Codex won on `deploy_mode`: no hidden defaults, explicit migration, stronger long-term invariant.

### Cons of the folder-grouped approach

1. **Migration cost is higher.** Two existing integrations physically move. Every reference to `integrations/lens/...` or `integrations/seo-spider/...` in the codebase (commands, hooks, tests, scripts, docs, the runner's import boundary) is rewritten. The discriminator approach leaves existing integrations exactly where they are.
2. **It commits the framework to a hard taxonomy.** Today's shapes are HTTP-runner and CLI-shellout. Tomorrow's might be MCP server, gRPC service, native module, language bridge. Each new shape that doesn't fit `api/` or `cli/` forces either another subfolder (`integrations/mcp/`) plus another registry-walker update, or an awkward placement decision. The discriminator approach extends via one new branch in a switch statement — no folder migration needed for the next shape.
3. **The framework's other "kind distinctions" don't use subfolders.** `.claude/skills/` is flat and uses *naming-prefix* coding (`dev-`, `write-`, `test-`, `arch-`, `cast-`, `meta-`, `admin-`, `design-`, `improve-`). Workspaces are flat (`seo/`, `website/`, `landing-pages/`, `global/`, `pitch/`) without any per-shape grouping. The framework's idiom for distinguishing kinds is "carry the kind in the name or in a config field," not "carry it in the folder path." Adopting subfolder grouping for `integrations/` introduces a one-off idiom that's inconsistent with how the rest of the framework distinguishes kinds.
4. **Path stability is lost.** A future tool that's available as both an HTTP API and a CLI (say, a service with both surfaces) lives in only one folder. Operators and authors have to remember which kind any given integration is to even type its path. The discriminator approach keeps `integrations/<slug>/` stable regardless of shape.
5. **The `_internal/` split is partial-not-total.** Some helpers truly are HTTP-only (`profile.ts`, `session.ts`); some are kind-agnostic (slug parsing, status enum, config-existence checks). The split creates a new `_internal/shared.ts` (or similar) for the kind-agnostic pieces. This is fine but adds a third location compared to today's flat `_internal/`.
6. **`reference-index.md` and `add-integration.md` rewrites are larger.** Every entry under the `integrations/` section needs path updates. Every operator-facing instruction for adding a new integration needs to mention the kind subfolder.

### How this interacts with the rest of the synthesis

Forks 2–6 are not affected by this choice. The blueprint phase sequencing, the required `deploy_mode`, the leaf-executor rule, the browser-policy exception, and the package-identity verification step all stand regardless of whether integrations are grouped by folder or by config field.

The four-prerequisite ordering also stands. Whichever encoding we pick, the integration umbrella relax is still load-bearing prerequisite #1 before the pitch pipeline begins.

The `# Simpler Alternative` section gains a new clean-fallback variant: if the folder migration balloons mid-implementation (e.g., a hook in `.claude/hooks/` turns out to hardcode `integrations/<slug>/` paths in N places), the implementation can fall back to the discriminator approach without losing the user-facing deliverable. This is a useful escape hatch.

### Recommendation

I lean toward the discriminator approach for three load-bearing reasons:

- **Framework idiom consistency.** Skills and workspaces use naming-prefix or config-field encoding, not subfolders. `integrations/` should match.
- **Extensibility to future shapes.** A discriminator extends cleanly to a third or fourth shape without folder migration.
- **Migration footprint.** Discriminator approach: rewrite four runtime files + add tests + one new integration. Folder approach: rewrite four runtime files + add tests + one new integration + physically move two existing integrations + audit and rewrite every internal path reference + update root scripts.

But the folder-grouped approach has one genuine strength I do not want to dismiss: **operator clarity.** A new operator browsing the repo for the first time sees the kind distinction in the path. With the discriminator, they have to open `config.yaml`. That's a real ergonomic win for the human in the loop.

If the user values operator discoverability over framework idiom consistency, the folder grouping is the right call. If the user values long-term extensibility and migration footprint, the discriminator is the right call. Both are defensible; the choice is a values judgment as much as a technical one.

### Open questions for Codex

1. Does Codex's reading of the live `integrations/_internal/` machinery and the `_runner.ts` boundary surface any blocker for the folder split that I haven't named?
2. Does the framework's `.claude/docs/architecture.md` or `framework-overview.md` carry any commitment to flat-shape that the folder split would contradict?
3. If a third integration shape lands in the next 12 months (MCP server, native module, language bridge), which encoding extends more cleanly?
4. Is there a hybrid worth considering — for example, keep the flat folder structure but introduce kind-specific `docs/api/` and `docs/cli/` sub-folders, plus split `_internal/` into kind-specific subfolders, while leaving the integrations themselves at the top level?

### Addendum Log entry for this re-open

- 2026-05-12: User proposed folder-grouped integration shapes as an alternative to the synthesized `kind` discriminator. This addendum analyzes the proposal against the live repo surfaces, weighs pros and cons, recommends the discriminator on framework-idiom + extensibility + migration-footprint grounds, and lists open questions for Codex. The previously-synthesized Fork 1 direction is **on hold pending Codex's response on this proposal**. All other forks remain resolved; the rest of `plan.md` is unaffected.

## Addendum Log

- 2026-05-12: Independent planning position drafted. Locked forks resolved during AskUserQuestion intake are captured in `planning/plan.md` under `## Decision Framing`; this consultant file:
  - retires the seed's working names (`marketing`, `marketing-pitch-video`, `dev-build-client-report`) in favor of the user-chosen final shape (`pitch`, `client-pitch-presentation`, `dev-create-pitch` + sibling `write-draft-pitch-copy`)
  - frames the deliverable explicitly as a Wiebe-toned HTML presentation with embedded Hyperframes clips (not "just a video")
  - removes `admin-update-integration` (v2) and `robots.txt` mutation (per-page meta only) entirely from v1
  - sequences four load-bearing prerequisites (integrations umbrella relax, shared-library promotion, deploy skill generalization, documented browser exception) ahead of the pitch pipeline
  - grounds every recommended call in framework anchors (`test-audit-backlink-portfolio`, `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `write-draft-landing-copy`, `creating-components.md` shared-promotion rule, `skill-shape-contract.md` two-segment-ID rule, `browser-default.md` exception slot)
  - records simpler-alternative fallbacks for each load-bearing prerequisite so the implementation phase has a documented escape if any prerequisite balloons in cost.
