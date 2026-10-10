# U2a report: dev-build-astro docs — site-media publisher subroutines + /media migration

Commit: 5a4414948 `docs(dev-build-astro): site-media publisher subroutines + /media migration (U2a)` on detached HEAD at AKROGON_BASE 93951b589.

## Changed files and reasons

New:
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — map subroutine: `site-media-publisher.ts map` CLI, site-media-map-v1 shape contract, "planned destinations before component conversion" rule.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` — publish subroutine: `publish` CLI, destination layout (`media/photos`, `media/videos/<use_id>-<hash8>/`, `media/brand`), hash-verified reuse, owner-only sweep, `SITE_MEDIA_*` error table, `check` command's Gate 1 role, `data_files_path` input.

Edited:
- `SKILL.md` — routes `data-extraction-prep` (+`phases/site-media-map` after `phases/content-collections`), `data-extraction-finalize` (+`phases/site-media-publish` between media-asset-integration and image-prop-wiring); `context_loading.targets` rows for both with `libraries: []`; catalogue rows for both; `media-asset-integration` catalogue inputs updated; `media_manifest_mode` enum `[require, skip]`; `media_path` description; added `bundle_path` and `site_media_map_path` optional inputs.
- `subroutines/phases/media-asset-integration.md` — deleted Step 1A (resolve-assets), Step 1B (prep provision), Step 1C (brand copy), Step 2.1 diagnostic; condition table `auto` row removed, `skip` is default, `require` unchanged; Step 3 now permits safe identity strings; Step 6 is provenance WARN only (existence owned by publisher); manifest values documented as `source_identity` strings; offer-scoped block and validation checklist updated.
- `subroutines/phases/image-prop-wiring.md` — Website/Landing-Page adapter replaced by site-media-map.json lookup rule; `site_media_map_path` input; SectionImage `src` rule + example `/media/photos/…`; HALT-code preamble re-points existence to `SITE_MEDIA_DERIVATIVE_MISSING`; satellite adapter untouched.
- `subroutines/phases/component-build.md` — `assetUrl()` rule + checklist now require map `url` values.
- `subroutines/phases/fidelity-gate.md` — `site_media_map_path` input; Gate 1 media URL rule runs `site-media-publisher.ts check`; `SITE_MEDIA_URL_UNPROVEN` fails the gate.
- `subroutines/prep/shared-data-prepass.md` — `site_media_map_path` input; `logo.src` examples `/media/brand/`; logo resolution through the map; favicon note (layouts take map `favicon_url`).
- `subroutines/phases/whole-skill-default.md` — `media_manifest_mode` enum/Phase 4D table updated (auto row removed, default `skip`); existence-validation bullet becomes provenance WARN; new Phase 4D.4 site-media-publish; Phase 4D.5 responsibilities updated; `/images/team/` example → `/media/photos/team/`.
- `subroutines/phases/content-extraction.md` — stale `auto` enum row/table + auto-mode resolver prose in Step 5 updated (doc listed the enum; consistent with §2.3).
- `subroutines/phases/team-data-integration.md` — `/images/team/` example → `/media/photos/team/`.
- `subroutines/finalize/coverage.md` — offer-scoped checklist: brand delivery → `public/offers/<slug>/media/`, `public/` byte-identical.
- `subroutines/targeted/apply-site-annotations.md` — example literals → `/media/photos/…`.
- `subroutines/targeted/{failing-checks,missing-fields,rendered-review}.md` — mirrored `media_manifest_mode` frontmatter enums + `media_path` descriptions updated for consistency with the SKILL.md contract.
- `kit/contracts.md` — `SectionImage.src` documented as publisher-mapped URL; `source` enum gains `"site-media-map"`; media-manifest value semantics documented as identities; HALT preamble re-pointed.
- `kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro` — hardcoded favicon links replaced by a documented `favicon` prop bound to the map's `favicon_url`.
- `kit/emdash/pattern-emdash-astro-config.mjs` — comment noting `[FAVICON_PATH]` substitutes `favicon_url`.
- `kit/pattern-optimized-image-template.astro`, `kit/pattern-page-data.template.json` — `/images/` examples/placeholders → `/media/photos/…`.
- `libraries/{content-collections-guide,content-separation-patterns,prohibitions,seo-structured-data}.md` — `/images/` examples → `/media/…` (`/media/brand/` for logo/og assets).

## Tests run

- `flock … bun install --frozen-lockfile` — 619 packages, clean.
- `bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (warnings in `test-audit-backlink-portfolio` are pre-existing on HEAD, unrelated).
- `bun run skills:scan` — `dev-build-astro: COMPLIANT`; summary compliant=92, failures=0.

## Remaining /images/ literals and reasons

Docs (allowed exceptions / negative citations):
- `subroutines/phases/image-prop-wiring.md` — satellite lane wording kept as `public/images/` per brief; plus negative rule ("never a hand-derived `/images/` … literal").
- `subroutines/phases/whole-skill-default.md` — satellite `public/images/` staging clause.
- `subroutines/phases/media-asset-integration.md`, `subroutines/phases/site-media-{map,publish}.md`, `kit/contracts.md`, `kit/pattern-layout-template.astro`, `subroutines/phases/component-build.md`, `subroutines/prep/shared-data-prepass.md` — negative/prohibition citations ("never literal `/images/`") documenting the rule.

Not docs (untouched by design):
- `scripts/verify-mockup-prefix.js:50` — script asserting `/images/` in mockup fixture output; scripts are do-not-edit.
- `scripts/fixtures/mockup-prefix/*` — mockup-prefix fixtures (historical/mockup fixtures).
- `test/**` — test fixtures and the emdash-kit test site still carry `/images/` expectations; tests are do-not-edit and belong to other units.

## Known limitations

- `offer-data-extraction-prep` route does not gain `phases/site-media-map` — brief §2.3 names only `data-extraction-prep`; flagging for plan author since offer lanes call `publish` with `--offer-slug` and would need a scoped map.
- `site_media_map_path` on the map subroutine is documented as the committed-map location for downstream binding, not a `map` CLI flag; brief-1 documents `--map-path` only for `check`/`publish`.
- `publish`'s `data_files_path` documented as the rewrite-pass root; brief-1 does not spell out a flag name for it.
- No `ponytail.md` exists in this skill folder or the repo; the read-first item could not be satisfied.
- `check`/`publish` flag set for `publish` inferred from brief-1 (`--map-path` cited for both; same source flags as `map`).

## Unverified criteria

- New subroutine docs registered — verified via `skills:scan` surjection (COMPLIANT) and `contracts:verify` ok; `contracts:verify` itself does not deep-check subroutine frontmatter content beyond inputs/outputs_written shape.
- Publisher CLI invocations in docs are contract citations; the script itself lands in U1 and was not runnable here.
- Test/fixture `/images/` literals remain stale against the new map semantics by design (tests are do-not-edit; U1/U3 own them) — flagged, not verified compatible.
