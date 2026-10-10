# Brief 2: dev-build-astro docs — map/publish subroutines, route wiring, /media migration (leaf site-media-publisher, unit U2a)

## 1. Goal

Implement plan D5–D11 for the dev-build-astro surface: two new subroutine docs, SKILL.md route/input/catalogue edits, subroutine doc edits, kit layout favicon/logo changes, and the `/images/`→`/media/` doc migration inside this skill. No code changes; no test changes; no schema changes.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` exists: frontmatter `name: phases/site-media-map`, `parent_skill: dev-build-astro`, `version: "1.0.0"`, `type` absent (phases), inputs `output_path` (required path_class workspace-artifact-root), optional `bundle_path`, `composition_maps_path`, `offer_slug`, `site_media_map_path`; runs `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map --project-path <output_path> --spec-root <repo root> [--bundle-root <bundle_path>] [--compositions <composition_maps_path>] [--offer-slug <offer_slug>]`; documents the map file shape contract and the "planned destinations before component conversion" rule.
2. `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` exists: same frontmatter pattern, inputs add `data_files_path`; runs `site-media-publisher.ts publish ...` after `phases/media-asset-integration` and before `phases/image-prop-wiring`; documents destination layout, hash-verified reuse, owner-only sweep, `SITE_MEDIA_*` error table, and the `check` command's use by Gate 1.
3. `SKILL.md`: `data-extraction-prep` route list gains `phases/site-media-map` between `phases/content-collections` and `prep/shared-data-prepass`; `data-extraction-finalize` gains `phases/site-media-publish` between `phases/media-asset-integration` and `phases/image-prop-wiring`; `subroutineLibraries` gains both rows (`libraries: []`); catalogue rows for both new subroutines; `phases/media-asset-integration` catalogue row inputs drop `media_path`-only provisioning wording and gain `site_media_map_path`; inputs section gains optional `bundle_path` and `site_media_map_path`; `media_manifest_mode` enum loses `auto` (values `[require, skip]`) in SKILL.md inputs and any doc table that lists it.
4. `subroutines/phases/media-asset-integration.md`: delete Step 1A (resolve-assets invoke), Step 1B (prep provision), Step 1C (brand copy to `public/images/brand/`), the Step 2.1 `public/images/` diagnostic, and the existence half of Step 6 (the publisher now owns existence; keep the non-specific-provenance WARN). Update the condition table: `auto` becomes `skip` behavior with an INFO line; `require` unchanged; supplied manifest `src`/`hero`/`gallery` values are documented as `source_identity` strings resolved at publish, not literal `/images/` paths. `needs_photography`/`manifest-wins` semantics (Step 4) unchanged.
5. `subroutines/phases/image-prop-wiring.md`: replace the "Website And Landing-Page Adapter" delegation block with a map-lookup rule — `media_path`/manifest-derived values resolve to `site_media_map.json` `url`s; keep the satellite adapter untouched; HALT codes unchanged.
6. `subroutines/phases/component-build.md`: `assetUrl()` rule gains "the site-root-relative path comes from `site-media-map.json` url values (planned destinations), never a hand-derived `/images/` or `assets/` literal".
7. `subroutines/phases/fidelity-gate.md`: Gate 1 gains a URL-rule bullet — with `site_media_map_path` bound, run `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts check --project-path <project> --map-path <map>`; an unproven local URL change fails the gate.
8. `subroutines/prep/shared-data-prepass.md`: `logo.src` and favicon resolve through the map (`media/brand/<basename>`), not `public/images/brand/`; brand-lane wording updated; `src/data/shared/` unchanged otherwise.
9. `kit/contracts.md`: SectionImage `src` documented as publisher-mapped URL; the `source` enum gains `site-media-map`; media-manifest value semantics updated.
10. `kit/pattern-layout-template.astro` and `kit/emdash/pattern-emdash-layout.astro`: hardcoded `/favicon.*` and `/images/brand/` favicon references replaced by a documented `favicon` prop/`favicon_url` map value (one declared URL).
11. Doc-wide: every `/images/` and `public/images/` literal inside `.claude/skills/dev-build-astro/` docs (`libraries/content-collections-guide.md`, `libraries/content-separation-patterns.md`, `libraries/prohibitions.md`, `libraries/seo-structured-data.md`, `subroutines/phases/team-data-integration.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/targeted/apply-site-annotations.md`, `subroutines/finalize/coverage.md`, `kit/pattern-optimized-image-template.astro` comments) migrates to the `/media/` form (or `/offers/<slug>/media/` in offer-scoped examples) — except the literal satellite-lane wording in `image-prop-wiring.md` (kept as `public/images/` because the satellite adapter still stages there) and any historical quote.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (full file — Steps 1A/1B/1C/2.1/3/4-6)
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (adapter section, Step 6)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `phases/fidelity-gate.md`, `phases/team-data-integration.md`, `phases/whole-skill-default.md`, `subroutines/prep/shared-data-prepass.md`, `subroutines/finalize/coverage.md`, `subroutines/targeted/apply-site-annotations.md`
- `.claude/skills/dev-build-astro/SKILL.md` (inputs :15-110, subroutineLibraries :190-218, route map :259-286, catalogue :348-371)
- `.claude/skills/dev-build-astro/kit/contracts.md` (:255-340), `kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro`, `kit/pattern-optimized-image-template.astro`
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` (subroutine doc frontmatter shape to copy)
- The publisher contract section of brief-1 (map shape, CLI, error names) — treat it as binding; if a doc detail conflicts, return a mismatch.
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

All files under §2. The publisher module lands concurrently in U1; docs cite its CLI and error names exactly as brief-1 specifies (`site-media-publisher.ts map|publish|check`, `site-media-map.json`, `SITE_MEDIA_DERIVATIVE_MISSING`, `SITE_MEDIA_MAP_STALE`, `SITE_MEDIA_MAP_MISSING`, `SITE_MEDIA_URL_UNPROVEN`). No handoff-shape changes beyond the new input keys.

## 5. Do-not

- Do not edit `verify-*.js`/`*.ts` scripts, `verification-gates.json`, `state-machine.json`, or any test — schema/gate diffs belong to other units; return a mismatch if a doc implies code change.
- Do not change the satellite `image-manifest-v1`/`06-images/` lane semantics.
- Do not change `needs_photography`, `manifest-wins`, or `confidence` semantics — only provisioning/copy language.
- Do not rename `media_manifest_path`/`media_manifest_mode` keys (external contract).
- Reasons restated: code/schema changes live in U1/U3; satellite is out of scope per design; public input keys are a stable handoff contract.

## 6. Ordered steps

1. Write `site-media-map.md` and `site-media-publish.md`.
2. Edit SKILL.md routes/libraries/inputs/catalogue.
3. Edit `media-asset-integration.md` (gut provisioning), `image-prop-wiring.md` (map lookup), `component-build.md` (assetUrl rule), `fidelity-gate.md` (URL check), `shared-data-prepass.md` (map-resolved brand URLs).
4. Kit edits (`contracts.md`, both layout patterns, optimized-image template comments).
5. `/images/`→`/media/` sweep across the remaining listed docs; leave satellite-lane literals.
6. Self-check: `grep -rn "public/images\|/images/" .claude/skills/dev-build-astro/` — review each remaining hit and leave only the documented exceptions (satellite lane, historical/mockup fixtures) with a one-line note in the report.

Advisory size: ~15 files, under 80 turns.

## 7. Commands

`AKROGON_BASE=93951b58933ee704b2cac3b52a10f48e8ba7d1c4` then:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Docs-only changed-test equivalent: the `contracts:verify` leg above is the schema/subroutine contract check.

## 8. Done-when, evidence and report

- `contracts:verify` passes with the new subroutine docs registered.
- `grep -rn "public/images\|/images/" .claude/skills/dev-build-astro/` returns only documented exceptions.
- Report lists every file touched and each remaining `/images/` literal with its reason.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
