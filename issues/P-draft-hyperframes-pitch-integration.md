# Seeded Framework Issue

## User Intent Snapshot

Add a Hyperframes integration to the Tamdoma framework as the rendering engine behind a new `marketing` workspace whose first blueprint produces a client-facing pitch deliverable. The deliverable is a polished one-page Astro report (deployed under the client's existing site or a standalone subdomain Astro site) that interleaves textual sections with short Hyperframes-rendered video clips. Voice narration is provided by ElevenLabs via a hybrid per-client / framework-default key resolver. Pitches are one-off (not a temporal reporting system); a second run on the same genre overwrites the same URL.

Tamdoma is itself the first client project: the framework will be used to produce Tamdoma's own outbound pitches, which doubles as a dogfooded reference implementation that white-label clients later adopt.

Hyperframes (https://github.com/heygen-com/hyperframes) is HeyGen's open-source HTML-based video rendering framework — write HTML compositions, render to MP4 via headless Chrome + FFmpeg. It's Apache-2.0 licensed, ships its own Claude Code plugin manifest, and is built for AI-agent authoring. Tamdoma's existing skill conventions, design-system tokens, and Cloudflare-Pages deploy pipeline align cleanly with Hyperframes' authoring + render model.

## Observed Symptom

- The framework has no skill, blueprint, workspace, or convention for producing pitch / proposal / audit-walkthrough video deliverables. Operators who want to ship a client-facing pitch must hand-author HTML, hand-record narration, hand-edit video, and hand-deploy — exactly the repeated assembly the framework abstracts elsewhere.
- The `cast-` skill family covers Discord broadcast and a read-only HTML status report, but neither produces a video-bearing client-facing deliverable.
- The `design-` family produces design tokens, mockups, and components, but stops short of motion / video.
- The `dev-` family builds Astro sites but does not produce sites that embed framework-rendered video.
- There is no narration / TTS / voice-clone primitive of any kind in the framework. ElevenLabs (and Hyperframes' Kokoro TTS) are completely absent.
- There is no `integrations/` entry for a video-rendering external tool, even though the bridge pattern is already established by `integrations/lens/`.
- There is no universal pattern for "keep an external integration up-to-date as the upstream repo releases new versions." `admin-fetchmerge` and `admin-apply-framework-update` cover framework-to-project updates, not integration-to-framework updates.

## Expected Behavior

A new `marketing` workspace at `.claude/workspaces/marketing/`, alongside `website/` and `satellite-network/`, that ships a blueprint named `marketing-pitch-video` (working title) which:

1. Setup phase: picks one pitch genre from a fixed enum — `sales-pitch` → `/proposal/`, `report-walkthrough` → `/audit/`, `hybrid` → `/roadmap/`, `case-study` → `/results/`. The genre choice deterministically derives the URL slug on the client's site.
2. Setup phase: picks one of two output modes per project: **subfolder mode** (the project already has a `website/` workspace; report lands under `/<slug>/` of that site, reusing its Astro project + design system) or **subdomain mode** (no main website yet; scaffold a standalone Astro site deployed to `reports.<client-domain>` via `dev-cf-pages-deploy`).
3. Setup phase: discovers source artifacts the pitch will consume — uses `AskUserQuestion` to surface existing deliverables across all workspaces (e.g., `technical-seo-audit/`, `backlink-portfolio-audit/`, `arch-create-ia/` outputs, mockup gallery) and lets the operator curate which artifacts feed which sections.
4. Setup phase: confirms voice config — resolves ElevenLabs key (per-client first, framework default fallback) and per-client `voice_id`. Halts setup if neither resolves and no Kokoro fallback voice is configured.
5. Setup phase: confirms brand stack — primary brand (end-client) + secondary brand (Tamdoma, as auditor / consultant) — both read from `.spec/shared/deliverables/design/brand-tokens/`. Configurable per pitch.
6. Outline phase: drafts a section-by-section pitch outline (titles, narration script per section, clip-type assignment per section). **Checkpoint:** operator approves outline before any video render.
7. Composition phase: for each clip slot in the outline, authors a Hyperframes HTML composition consuming design-system tokens via a generated Tailwind v4 CSS token block injected into the composition `<head>`. **Checkpoint:** operator approves per-clip compositions before render.
8. Narration phase: synthesizes ElevenLabs audio per clip from the outline scripts, using the resolved `voice_id`. Stores audio under workspace deliverables.
9. Render phase: locally renders each Hyperframes composition + audio to MP4 via `npx hyperframes render`. Halts on per-clip render failure. **Checkpoint:** operator reviews rendered clips before assembly.
10. Assembly phase: assembles the final Astro page on the existing `website/` (subfolder mode) or scaffolds a new Astro project (subdomain mode). Embeds the MP4s inline. Applies `noindex, nofollow` to the entire pitch URL subtree via robots + meta. **Checkpoint:** operator reviews end-to-end before publish.
11. Deploy phase: invokes the existing `dev-cf-pages-deploy` skill to publish.
12. Re-runs: a second invocation against the same genre for the same client overwrites the same URL (`/<slug>/`). One-off pitches, not a temporal stream.

Plus a new bridge integration at `integrations/hyperframes/` (config + setup docs only — the actual `hyperframes` npm dependency lives in root `package.json` and is operator-installed).

Plus a new universal admin skill `admin-update-integration` that takes an integration name as a parameter (`--hyperframes`, future integrations: `--lens`, etc.) and bumps the pinned version, re-runs any installer (`npx skills add ... --update`), and appends a changelog entry to the integration's audit log.

## Violated Framework Intent

Tamdoma promises composable primitives so production workflows can be assembled without ad-hoc scripts. Pitching is one of the highest-leverage workflows an agency runs — a great pitch is the difference between winning and losing a six-figure account — and yet the framework has zero coverage of it today. Operators producing pitches outside the framework lose every framework guarantee: design-system consistency, deterministic outputs, audit logs, per-client brand isolation, checkpoint approvals, redeployable artifacts.

The deeper missing primitive is **external-tool integration as a first-class framework citizen**: a way to wrap a heavyweight external CLI tool (with its own dependencies, its own update cadence, its own configuration surface) inside the framework such that skills can compose against it, blueprints can orchestrate it, and operators can update it without bespoke per-tool maintenance scripts. Today the framework has exactly one integration (`integrations/lens/`) and it predates any standardized update mechanism. This seed both adds the second integration and formalizes the missing maintenance pattern.

## Why This Is Framework-Owned

- The pitch workflow is generic across industries and white-label clients. The same blueprint produces an HVAC pitch and a SaaS pitch; only the input artifacts and brand tokens differ. Operator-specific glue per pitch would duplicate exactly the same orchestration ten times over.
- The design-token-to-Tailwind-v4-CSS bridge is reusable beyond pitches: any future framework feature that authors Hyperframes compositions, Reveal.js decks, PDF reports, or other token-themed external artifacts needs the same bridge.
- The ElevenLabs key-resolution pattern (per-client first, framework default fallback) is the canonical white-label monetization pattern and should be standardized at framework level so every future paid-API integration follows it.
- The `admin-update-integration` universal skill is by definition framework-owned: it operates across every integration in the framework, not against any single one.
- Hyperframes itself ships a Claude Code plugin manifest expecting to live alongside framework skills; ad-hoc per-project installs would mean each Tamdoma project re-derives the same setup steps.

## Broken Systemic Contract

The framework guarantees that workflows ship as composable primitives with declared inputs, declared outputs, and replayable execution. It does not yet guarantee an **integration-bridge primitive**: a documented contract for what `integrations/<tool>/` looks like (config schema, setup doc, secret-env declarations, update entry-point), what depends on the framework's `package.json`, and what the universal update flow looks like. `integrations/lens/` exists but is a one-off shape with no standardized peers. This seed proposes adding that primitive class, with Hyperframes as the second instance (forcing the abstraction to actually generalize) and a universal `admin-update-integration` skill as the maintenance surface.

## Scope Of The Framework Problem

In scope:

- New `marketing` workspace at `.claude/workspaces/marketing/` with a single blueprint `marketing-pitch-video`.
- New `integrations/hyperframes/` bridge layer: `config.yaml` (pinned `hyperframes` npm version, default voice fallback, render-env mode), `SETUP.md` (Node 22, FFmpeg, headless Chrome prereqs), `secret-env.md` (per-client and framework-default ElevenLabs key contract).
- Root `package.json`: pinned `hyperframes` dependency.
- New skill `dev-build-client-report` (in the `dev-` family) with partitioned subroutines for outline drafting, narration scripting, clip composition authoring, design-token-to-Tailwind bridging, local Hyperframes render orchestration, and Astro page assembly.
- New shared deliverable convention `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml` carrying `voice_id`, `voice_name`, `sample_uploaded_at`, optional per-client `api_key_env`.
- New shared deliverable convention `.spec/shared/deliverables/pitch-assets/<client-slug>/images/` for operator-uploaded static assets (e.g., SEO ranking screenshots) consumed by clip compositions.
- Six day-1 clip-type composition templates (hook intro, CTA outro, data viz, site walkthrough, talking-points reveal, before/after comparison) plus an open "agent-composed" clip subroutine for one-off compositions the agent invents.
- Tailwind v4 CSS token-block generator subroutine that reads any design-system deliverable and emits a `<style>` block for Hyperframes composition heads.
- Modular checkpoint configuration in the blueprint manifest: all four checkpoints (outline / per-clip composition / rendered clips / full assembly) on by default, individually toggleable in `marketing-pitch-video-config.json`.
- Universal new admin skill `admin-update-integration` accepting an integration name as the primary positional (or flag) parameter; ships with `--hyperframes` working day one, and the same surface immediately works against `--lens` (the seed acceptance verifies both).
- `noindex, nofollow` enforcement for all pitch URL subtrees, via both `<meta>` and `robots.txt` augmentation in the assembly phase.

Out of scope (explicit):

- HeyGen talking-head avatars. v1 is pure Hyperframes compositions + ElevenLabs narration. Avatar support is a v2 catalog addition.
- Remote / hosted rendering. v1 ships local-render only (operator's machine). The narration + render contracts are architected so a remote backend (Coolify / VPS / GitHub Actions / HeyGen hosted) can plug in later behind the same interface.
- A temporal client reporting system. The pitch overwrites the same URL on every re-run. A future "reporting" workspace will handle dated reports separately.
- Voice cloning of operator audio samples via Kokoro. Kokoro does not support voice cloning; the seed routes voice cloning to ElevenLabs and explicitly documents the Kokoro limitation.
- Multi-genre pitches in a single run. Each run picks exactly one genre / slug. Multi-genre composition is a future extension.
- Cross-client pitch sharing. Each client has its own pitches at its own URLs; no portfolio-style aggregation across clients.

## Dependency Order

Foundation work (workspace + integration bridge + Tailwind-token bridge + admin-update-integration skeleton) ships first and sequentially. The composition / narration / render / assembly skills are parallelizable once the foundation lands. The orchestrator blueprint wires every leaf together last.

Tamdoma's own pitch is the first end-to-end run. Recommended: dogfood with a low-stakes internal pitch genre (`/audit/`) before customer-facing white-label runs.

## Marketing Workspace Layout

```
.claude/workspaces/marketing/
  blueprints/
    marketing-pitch-video/
      blueprint.md                        # phase manifest
      marketing-pitch-video-config.json   # checkpoint toggles, slug enum, default voice fallback
      schemas/
        pitch-outline.schema.json         # validates outline-phase output
        clip-composition.schema.json      # validates per-clip authoring output
        voice-config.schema.yaml          # per-client voice contract
  README.md
```

## Integration Bridge Layout (`integrations/hyperframes/`)

```
integrations/hyperframes/
  README.md                  # what this integration does, when to use it
  SETUP.md                   # operator setup (Node 22, FFmpeg, Chrome, npm install)
  config.yaml                # pinned hyperframes version, default Kokoro fallback voice, render-env mode (local | remote-future)
  secret-env.md              # documents TAMDOMA_ELEVENLABS_API_KEY and per-client override contract
  CHANGELOG.md               # appended by admin-update-integration on every successful bump
```

The actual `hyperframes` npm package is a regular dependency in repo-root `package.json`, version-pinned. Hyperframes' own Claude Code plugin manifest is NOT bundled (per scope decision); operators install Hyperframes' authoring skills via `npx skills add heygen-com/hyperframes` per the upstream README, documented in `SETUP.md`.

## Pitch URL Convention

| Genre              | URL slug      |
| ------------------ | ------------- |
| Sales pitch        | `/proposal/`  |
| Report walkthrough | `/audit/`     |
| Hybrid             | `/roadmap/`   |
| Case study         | `/results/`   |

The slug is derived deterministically from the genre. Re-runs of the same genre for the same client overwrite the same URL.

**Subfolder mode** (preferred when the project already has a `website/` workspace): the URL lives at `https://<client-domain>/<slug>/` on the existing site.

**Subdomain mode**: the URL lives at `https://reports.<client-domain>/<slug>/` on a new standalone Astro project scaffolded into `reports/<client-slug>/` at repo root, deployed via `dev-cf-pages-deploy`.

Whole `/proposal/`, `/audit/`, `/roadmap/`, `/results/` subtrees (or the entire `reports.<domain>` subdomain in subdomain mode) ship `noindex, nofollow` via both `<meta name="robots">` on every page and an explicit `Disallow:` block in `robots.txt`.

## Voice / ElevenLabs Contract

**Per-client config** at `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml`:

```yaml
voice_id: <ElevenLabs voice ID for the client's cloned voice>
voice_name: <human-readable label>
sample_uploaded_at: <ISO timestamp when the operator created the clone in the ElevenLabs UI>
api_key_env: <optional; env var name if this client brings their own API key>
```

**Resolution order at narration time:**

1. If `api_key_env` is set on the client's voice config → use `process.env[api_key_env]`.
2. Else → use `process.env.TAMDOMA_ELEVENLABS_API_KEY` (framework default).
3. If neither resolves → halt with a structured `MISSING_ELEVENLABS_KEY` error.

**Voice ID resolution at narration time:**

1. `voice_id` from `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml`.
2. Else → fallback to a documented Kokoro bundled voice ID configured at `integrations/hyperframes/config.yaml` (`default_fallback_voice: kokoro://am_michael` or similar).

The fallback explicitly does NOT clone the operator's voice. Kokoro has no voice-cloning capability; the seed documents this limitation prominently in `SETUP.md` and in the voice config schema's `description:` field so future operators do not waste time providing audio samples for Kokoro.

## Clip Catalog & Composition Contract

Day-1 clip types, each implemented as a partitioned subroutine of `dev-build-client-report`:

- `clip/hook-intro` — 15s opening: brand logo reveal + headline + 1–2 sentence narrated value-prop. Always present, runs first.
- `clip/cta-outro` — 10s closing: CTA + contact info + brand outro. Always present, runs last.
- `clip/data-viz` — animated chart from audit data (bar chart, counter, keyword reveal). Themed via Hyperframes' `data-chart` block, re-skinned with project design tokens.
- `clip/site-walkthrough` — animated walkthrough of existing site or proposed mockup; consumes wireframe / mockup deliverables.
- `clip/talking-points-reveal` — sequential bullet-point reveal with per-bullet narration. The workhorse for audit findings walkthroughs.
- `clip/before-after-comparison` — split-screen or wipe before/after; consumes operator-uploaded static images from `.spec/shared/deliverables/pitch-assets/<client-slug>/images/`.

Plus `clip/agent-composed` — an open subroutine where the agent authors a one-off Hyperframes composition for a section that does not fit any catalog entry. The composition still conforms to the design-token contract and must include narration script + duration.

Every clip subroutine writes to `.spec/workspaces/marketing/deliverables/<run-slug>/clips/<clip-id>/` with `composition.html`, `narration.txt`, `narration.mp3`, and (after render) `clip.mp4`.

## Design Token → Tailwind v4 CSS Bridge

A subroutine `subroutines/design-tokens-to-tailwind-css.md` consumes any design-system deliverable (either the project's workspace-level deliverable at `.spec/workspaces/<ws>/deliverables/design/` or a shared deliverable at `.spec/shared/deliverables/design/brand-tokens/`) and emits a `<style>` block containing:

- CSS custom properties for every token (color, typography, spacing, radii).
- Tailwind v4 browser-runtime `@theme` block aliasing the CSS variables into Tailwind utility classes.
- A small reset preserving Hyperframes' `data-composition-id` stage semantics.

The block is injected into every Hyperframes composition's `<head>` by the composition-authoring subroutines. Compositions use either CSS variables directly or Tailwind utility classes; either way, the visual result matches the project's site design.

Co-brand handling: the subroutine accepts a `primary_brand` and `secondary_brand` input. End-client tokens populate `--brand-primary-*` and Tailwind's `primary-*` classes; Tamdoma's auditor-brand tokens populate `--brand-secondary-*` and Tailwind's `secondary-*` classes. Compositions reference whichever brand slot is appropriate (e.g., the hook intro uses primary, an "audited by Tamdoma" end-card uses secondary).

## Checkpoint Configuration

`marketing-pitch-video-config.json` ships with:

```json
{
  "checkpoints": {
    "after_outline": true,
    "after_per_clip_composition": true,
    "after_rendered_clips": true,
    "after_full_assembly": true
  }
}
```

All four on by default. Each is individually toggleable per project by editing the config file. Future checkpoint additions plug in by extending the schema.

## Universal Update Mechanism (`admin-update-integration`)

New admin skill at `.claude/skills/admin-update-integration/` that accepts an integration name as a parameter (e.g., `/admin-update-integration --hyperframes`). For each invocation:

1. Reads `integrations/<name>/config.yaml` to discover the pinned version, npm dependency name, and any side-installer hooks (e.g., `npx skills add heygen-com/hyperframes`).
2. Resolves the latest upstream release (npm registry for npm-backed integrations; documented per-integration release endpoint otherwise).
3. Bumps the pinned version in `package.json` and `integrations/<name>/config.yaml`.
4. Runs `bun install`.
5. Re-runs any documented side-installer.
6. Appends an entry to `integrations/<name>/CHANGELOG.md` with timestamp, old version, new version, side-installer status.
7. Halts on any sub-step failure; does NOT auto-rollback (operator must explicitly revert via git).

Day-1 acceptance verifies both `--hyperframes` (this seed) and `--lens` (existing integration) work against the same skill, forcing the abstraction to actually generalize.

## Recommended Direction (Series Breakdown)

Implement as a parallel-batched issue series under `issues/marketing-hyperframes/` per the structure documented in `issue-series-structure.md`. Six batches, 9 leaf issues.

### `01-foundation/` — sequential, runs first

#### `P-draft-marketing-workspace-foundation.md`

- Purpose: stand up the `marketing` workspace, define directory conventions, register the genre→slug enum, define the checkpoint config schema, write the blueprint manifest stub. Reuses `meta-create-blueprint`.
- Outputs: `.claude/workspaces/marketing/`, blueprint manifest stub, `marketing-pitch-video-config.json` schema and default, schemas for outline / clip / voice config.
- Reuse status: composes `meta-create-blueprint`.
- Open decisions: subfolder vs subdomain mode auto-detection vs operator-explicit per pitch.
- Acceptance: `meta-create-blueprint` against this folder succeeds; the manifest validates; the default config validates.
- Dependencies: none.

#### `P-draft-hyperframes-integration-bridge.md`

- Purpose: stand up `integrations/hyperframes/` with `config.yaml`, `SETUP.md`, `secret-env.md`, `CHANGELOG.md`; pin the `hyperframes` npm dependency in root `package.json`; document operator prereqs (Node 22, FFmpeg, headless Chrome).
- Outputs: the integration folder, root `package.json` diff, documented setup flow.
- Reuse status: mirrors `integrations/lens/` shape but formalizes the bridge contract for future integrations.
- Open decisions: whether to bundle Hyperframes' Claude Code plugin manifest (seed says no, but reaffirm during planning); pinned version baseline.
- Acceptance: `bun install` succeeds; `npx hyperframes --version` reports the pinned version on a clean checkout following `SETUP.md`.
- Dependencies: none (can land in parallel with workspace foundation).

### `02-skills-narration/` — parallel batch

#### `P-draft-elevenlabs-voice-resolution.md`

- Purpose: implement the hybrid voice + key resolver: per-client `voice_id` + optional per-client API key, fall back to framework default for both; Kokoro fallback voice as last resort.
- Outputs: subroutine `subroutines/resolve-narration-engine.md`, voice-config schema, secret-env declaration.
- Reuse status: net-new subroutine; reuses no existing framework code.
- Open decisions: where exactly the secret-env name is stored (per-client config vs `.env` vs a `secrets.yaml` shared deliverable); whether to validate the API key with a cheap ElevenLabs call at setup time or defer to first narration call.
- Acceptance: given three fixture configs (per-client key set, framework default only, neither set), the resolver returns the correct engine + key + voice_id or halts with the documented structured error.
- Dependencies: foundation.

#### `P-draft-pitch-narration-script-authoring.md`

- Purpose: subroutine that consumes the approved outline + per-section source artifacts and emits per-clip narration scripts (TTS-friendly text, no SSML in v1).
- Outputs: subroutine `subroutines/author-narration-scripts.md`, narration text per clip under `clips/<clip-id>/narration.txt`.
- Reuse status: net-new.
- Open decisions: tone-of-voice contract (do we accept a per-client persona override, or always default to a documented "warm professional advisor" tone); duration budget per clip type.
- Acceptance: feeding a fixture outline + fixture audit findings produces narration scripts whose total runtime is within the duration budget.
- Dependencies: foundation.

### `03-skills-composition/` — parallel batch

#### `P-draft-design-tokens-to-tailwind-bridge.md`

- Purpose: subroutine that reads a design-system deliverable and emits a Tailwind v4 `<style>` block ready to inject into a Hyperframes composition head. Supports co-brand (primary + secondary brand slots).
- Outputs: subroutine `subroutines/design-tokens-to-tailwind-css.md`; canonical fixture pair (mock end-client tokens + Tamdoma tokens) verifying co-brand output.
- Reuse status: net-new; downstream consumers include the clip catalog subroutines.
- Open decisions: whether to also emit a small JS shim for design tokens that need runtime resolution (e.g., dark-mode swaps); inclusion / exclusion of full Tailwind v4 reset.
- Acceptance: a Hyperframes composition embedding the generated block renders with the expected colors, typography, and spacing on `npx hyperframes preview`.
- Dependencies: foundation.

#### `P-draft-pitch-clip-catalog.md`

- Purpose: implement six day-1 clip-type composition subroutines (hook-intro, cta-outro, data-viz, site-walkthrough, talking-points-reveal, before-after-comparison) plus the open `clip/agent-composed` subroutine. Each subroutine authors valid Hyperframes HTML with the design-token bridge applied.
- Outputs: six subroutine files under `subroutines/clip/`; canonical fixture inputs + expected composition outputs per type.
- Reuse status: composes the design-token bridge; composes Hyperframes' catalog blocks where applicable (`hyperframes add data-chart`, etc.).
- Open decisions: how heavily to lean on `hyperframes add` for catalog blocks vs author from scratch; GSAP timeline patterns vs CSS-animation patterns per clip; clip duration caps per type.
- Acceptance: invoking each subroutine with its fixture input produces a composition that previews correctly in `npx hyperframes preview` and renders to a valid MP4 in `npx hyperframes render`.
- Dependencies: foundation, design-token bridge.

#### `P-draft-pitch-asset-discovery.md`

- Purpose: setup-phase subroutine that discovers source artifacts across all workspaces and the shared deliverables tree, then uses `AskUserQuestion` to surface candidate artifacts to the operator and let them curate which artifacts feed which sections of the pitch outline.
- Outputs: subroutine `subroutines/discover-pitch-sources.md`; structured map of operator-selected artifacts per outline section.
- Reuse status: net-new; reads from existing workspace deliverables; reads from `.spec/shared/deliverables/pitch-assets/<client-slug>/images/`.
- Open decisions: how to score / rank artifact suggestions when many candidates exist; whether to expose a re-discovery loop if the operator changes their mind.
- Acceptance: given fixture workspaces containing a `technical-seo-audit` deliverable, a `backlink-portfolio-audit` deliverable, and a `pitch-assets/<client>/images/` folder, the subroutine surfaces all three and lets the operator pick.
- Dependencies: foundation.

### `04-skills-render-assemble/` — parallel batch

#### `P-draft-hyperframes-local-renderer.md`

- Purpose: local-render orchestrator: prereq doctor (Node 22, FFmpeg, headless Chrome detection); per-clip `npx hyperframes render` shellout; MP4 output to workspace deliverables; halt-on-failure with structured error codes.
- Outputs: subroutine `subroutines/render/local-hyperframes.md`; per-clip `clip.mp4` deliverable.
- Reuse status: composes the Hyperframes CLI as a callable; no fork.
- Open decisions: concurrency policy (render clips sequentially vs in parallel with a worker pool); render artifact retention vs cleanup; how to surface render progress to the operator during long renders.
- Acceptance: given a fixture set of three composition+audio pairs, the renderer produces three valid MP4s and halts cleanly on a deliberately-broken composition.
- Dependencies: foundation, integration bridge.

#### `P-draft-pitch-astro-assembler.md`

- Purpose: assemble the final Astro page. In subfolder mode, write a new route into the existing `website/` Astro project. In subdomain mode, scaffold a new standalone Astro project under `reports/<client-slug>/`. Embed the rendered MP4s inline. Apply `noindex, nofollow` to the URL subtree.
- Outputs: assembled Astro page(s), updated `robots.txt`, embedded `<video>` (or `<hyperframes-player>` web component) tags per clip, integration with `dev-cf-pages-deploy`.
- Reuse status: composes `dev-build-astro` and `dev-cf-pages-deploy`; no fork.
- Open decisions: native `<video>` vs `<hyperframes-player>` web component (the latter ships with Hyperframes and supports advanced playback features); whether to base64-inline videos for offline-bundle mode or always link to deployed assets.
- Acceptance: end-to-end: a pitch with three rendered clips assembles into a published `/audit/` page on the existing Astro site, all three clips playable, page returns `X-Robots-Tag: noindex` and includes the meta tag.
- Dependencies: foundation, clip catalog, local renderer.

### `05-meta-skills/` — parallel batch

#### `P-draft-admin-update-integration.md`

- Purpose: implement the universal `admin-update-integration` admin skill: accepts an integration name parameter, reads `integrations/<name>/config.yaml`, resolves latest upstream release, bumps the pin, runs `bun install`, re-runs documented side-installers, appends to the integration changelog, halts on failure.
- Outputs: new skill folder `.claude/skills/admin-update-integration/`; updated `.claude/docs/reference-index.md` entry.
- Reuse status: net-new admin skill.
- Open decisions: how to handle integrations that are not npm-backed (none today, but the abstraction should anticipate it); whether to support a `--check-only` mode that reports drift without bumping; auto-rollback policy on failure.
- Acceptance: `admin-update-integration --hyperframes` bumps the pin from a stale fixture version to the latest, runs `bun install`, runs `npx skills add heygen-com/hyperframes --update`, appends to `integrations/hyperframes/CHANGELOG.md`. Same skill invoked with `--lens` against a fixture stale-pin succeeds.
- Dependencies: integration bridge (so there's at least one bridged integration to update).

### `06-integration/` — sequential, runs last

#### `P-draft-marketing-pitch-blueprint-orchestrator.md`

- Purpose: wire every leaf skill / subroutine into the `marketing-pitch-video` blueprint manifest. Implement setup-phase genre / slug / mode / brand / source-artifact / voice / checkpoint discovery via `AskUserQuestion`. Implement outline → composition → narration → render → assembly → deploy flow with the four configurable checkpoints. End-to-end run on Tamdoma's own first pitch (genre `audit`, subfolder mode against a stub Tamdoma `website/` workspace).
- Outputs: complete blueprint manifest, runnable orchestrator, dogfooded reference run.
- Reuse status: composes the existing orchestrator runtime, every leaf subroutine, `dev-build-astro`, `dev-cf-pages-deploy`.
- Open decisions: operator command surface (`/marketing-pitch` vs natural-language); whether to surface a `--dry-run` mode that stops short of render to validate the outline only; the exact handoff schema to `dev-cf-pages-deploy`.
- Acceptance: an end-to-end run on a fixture client produces a deployed `/audit/` page on the fixture site. All four checkpoints fire in order. Disabling all four checkpoints in config produces a fully-autonomous run that still produces the same deployed deliverable.
- Dependencies: every other issue in the series.

## Cross-Cutting Open Decisions

- Subfolder vs subdomain mode: explicit per-project setup-phase choice (current seed default) vs auto-detect from project state. Operator-explicit is safer and forces the operator to think about co-brand placement.
- Whether to bundle Hyperframes' Claude Code plugin manifest (`/hyperframes`, `/hyperframes-cli`, `/hyperframes-media` slash commands) so operators can also author compositions interactively, or leave Hyperframes' authoring skills as a separate operator install. Bundling improves developer ergonomics; not bundling keeps the integration bridge minimal.
- Whether `<hyperframes-player>` web component or native `<video>` is the embed default. Player supports advanced features (chapter markers, scrub, captions sync); native `<video>` is simpler and works without the Hyperframes runtime.
- Whether per-clip narration is generated up front in one batch or just-in-time per clip during render. Batch is cheaper (one ElevenLabs round-trip per clip); JIT enables clip-by-clip operator review.
- Whether the integration bridge config schema should be standardized across all `integrations/<name>/config.yaml` files now, or evolve organically. The `admin-update-integration` skill arguably forces standardization; consider lifting a `.claude/schemas/integration-bridge.schema.yaml`.

## Acceptance Criteria

- Running `marketing-pitch-video` with genre `audit` and a fixture end-client produces a deployed `https://<client-domain>/audit/` page (subfolder mode) or `https://reports.<client-domain>/audit/` page (subdomain mode), reachable, with all clips playable inline.
- Every clip on the page matches the project design system: colors, typography, spacing from `.spec/shared/deliverables/design/brand-tokens/` (or workspace-level design-system deliverable when present).
- Narration is generated via ElevenLabs using the per-client `voice_id` resolved through the hybrid key resolver. If no per-client voice is configured, the framework's default Kokoro bundled voice is used and the page is marked accordingly in operator logs.
- The pitch URL subtree returns `noindex, nofollow` via both meta tag and `robots.txt`. A live `gsap`-driven page load timing audit is out of scope for v1.
- All four checkpoints fire by default. Disabling all four in config produces a fully-autonomous run with identical deliverable.
- Re-running the same genre against the same client overwrites the existing URL with the new pitch. Previous content is not preserved.
- `admin-update-integration --hyperframes` bumps the pinned `hyperframes` version, re-runs side installers, appends to the changelog, and `npx hyperframes --version` reports the new version on the next render.
- `admin-update-integration --lens` works against the existing `integrations/lens/` directory, proving the universal abstraction.
- The `integrations/hyperframes/SETUP.md` documents exactly the Kokoro-cannot-clone-voices reality so future operators do not waste time providing audio samples expecting Kokoro to consume them.

## Constraints And Exclusions

- This integration ships v1 with local-render only. Remote render backends (Coolify, GitHub Actions, HeyGen hosted) are explicit v2 work.
- No HeyGen avatars in v1. The clip catalog has six day-1 types; `clip/avatar` is a v2 catalog addition.
- No temporal reporting system. Pitches overwrite the same URL on re-run. Dated reports belong to a future `reporting` workspace.
- No multi-genre pitches in a single run. One genre per run.
- No public-facing operator surface beyond the existing orchestrator. The skill is invoked via the standard blueprint flow.
- ElevenLabs is the v1 paid narration engine. Kokoro is the v1 free fallback. Other engines (XTTS-v2 for local voice cloning, OpenAI TTS, etc.) are explicit v2 work.

## Sanitized Evidence Summary

The framework has no pitch / proposal / audit-walkthrough video workflow today; operators producing such deliverables lose every framework guarantee (design consistency, deterministic outputs, audit logs, per-client brand isolation, checkpoint approvals). Hyperframes (https://github.com/heygen-com/hyperframes) — Apache-2.0 licensed, HTML-native, agent-first, deterministic — is a natural fit as the rendering engine. The seed proposes a new `marketing` workspace with a `marketing-pitch-video` blueprint orchestrating a new `dev-build-client-report` skill that authors Hyperframes compositions, narrates via ElevenLabs (hybrid per-client / framework-default key resolver), renders locally, and assembles a deployed Astro page. The seed adds the second framework integration (`integrations/hyperframes/`, after `integrations/lens/`), forcing the integration-bridge abstraction to actually generalize, and ships a new universal `admin-update-integration` admin skill so every present and future framework integration has the same maintenance surface.
