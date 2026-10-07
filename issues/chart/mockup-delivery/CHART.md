# Chart: mockup-delivery

## Destination
A mockup, built from the variant batch or directly, reaches the client in Lens with every photo, font and allowed media file loading from the same reviewed bytes, and its motion checks judge real reveal mechanisms. Photos and videos are optimized automatically at intake, Lens accepts video up to 25 MiB with WebVTT captions, and any count of designs is built in blueprint or mini-blueprint walks.

## Handoff tree

Destination repo: framework epic `mockup-delivery` plus one lens issue. Leaves are written prerequisites first, state.yaml last.

- Epic `mockup-delivery`, framework (sources #123, #126, #127, #129, #145 on every leaf):
  - Issue `media-intake`:
    - `photo-intake-optimizer`, blocked-by phase-outcomes `residue-triage`
    - `video-intake-optimizer`, blocked-by `photo-intake-optimizer`, `mockup-type-authority`, phase-outcomes `residue-triage`
  - Issue `lens-mockup-delivery`:
    - `mockup-type-authority`, blocked-by none
    - `lens-review-hub-publish`, blocked-by phase-outcomes `selection-active-set`
  - Issue `mockup-build`:
    - `mockup-asset-bundle`, blocked-by `photo-intake-optimizer`
    - `mockup-video-delivery`, blocked-by `video-intake-optimizer`, `mockup-asset-bundle`, `mockup-type-authority`
    - `variant-count-and-briefs`, blocked-by phase-outcomes `selection-active-set`
    - `motion-coverage-probes`, blocked-by phase-outcomes `selection-active-set`
- Issue `lens-mockup-admission`, lens repo (no sources, the GitHub identities belong to the framework epic):
  - `mockup-limits-and-types`, blocked-by none
- Cross-repo order (operator O1a 2026-10-06): `mockup-type-authority`, `video-intake-optimizer`, `mockup-video-delivery` and media-delivery `site-media-publisher` carry readiness input `LENS_MOCKUP_TYPES_REVISION`, set to the deployed Lens commit after `mockup-limits-and-types` deploys. `akrogon next` refuses them until it is present.
- Lens proofs run on the retained project "Lens Upload Verification" (operator 2026-10-07), owner operator, remove_by 2027-01-31, cleanup by exact path.

## Spine

### Media chain spine (A,B, G1 review F6)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched.

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Photo intake: supplied originals to the managed pool and its map | photo-intake-optimizer | real |
| 2. Video intake: role per use, project-local ffmpeg encode, map entry, listening-review record | video-intake-optimizer | real ffmpeg. The quality judgment replays a recorded real run. |
| 3. Assignment: composition slot audit, then slot checker and assignment manifest | image-slot-assignment | Compose and audit replay recorded real runs. The slot checker and manifest run real. |
| 4. Mockup bundle: builder and assembler, then delivery folders and the build adapter | mockup-asset-bundle | Builder and assembler replay a recorded real walk. Prep staging, provenance map, bundle and adapter run real. |
| 5. Video group: builder output for video uses, then the typed video group through staging and the adapter | mockup-video-delivery | Builder replays a recorded real run. The extension of staging and the adapter runs real. |
| 6. Site publisher: assignment manifest and pool to `public/`, then a fixture Astro build that consumes the URLs | site-media-publisher | real |

Until a stage lands, a committed fixture in the owner's output format stands in and is labelled hand-written.

Rule owners:
- photo-intake-optimizer owns the photo recipe and the pool map format.
- video-intake-optimizer owns the video roles, recipes, map fields and the listening-review rule.
- image-slot-assignment owns the slot audit and the assignment manifest.
- mockup-asset-bundle owns the delivery folder layout and the build adapter interface.
- mockup-video-delivery owns the typed video group in staging and the adapter.
- site-media-publisher owns publishing to `public/`. A newer pool revision never substitutes for the manifest's.

## Forks taken
- [What the client sees in Lens](forks/lens-review-set.md): route restored to default with a publish check; Lens shows the active set; one stable hub link (1a); relayed pick saved at relay (2a).
- [Mockup asset bundle](forks/bundle.md): self-contained mockup folder (1a); photos staged before build (2a); photos optimized to WebP q80, max 1920 px, inside info-gathering before approval, originals untouched.
- [Video as a supported asset](forks/video.md): background and content video allowed, shrunk at intake to H.264 MP4 per role; 25 MiB per file end to end (O2); WebVTT caption files (2a); missing captions wait for operator or client (3a); automated playback probe (4a).
- [One allowed-extension list](forks/extension-authority.md): Lens owns the type list (1a); framework keeps one copy pinned to a Lens revision with a release check (2a); publish checks live Lens types and limits before upload (3a).
- [Direct single-mockup build](forks/direct-route.md): any count of designs inside the blueprint's existing phases (1a); own briefs kept verbatim, planner fills the rest (2a); targeted edits need no reference site (3a); direct mode runs as a mini-blueprint (9b 1a).
- [Motion coverage recognition](forks/motion-analysis.md): script types per HTML spec; static checker covers declared data-animate only (1a); rendered probes check every required content item becomes visible (2a).

## Open forks
None.

## Fog
None.

## Off route
- Restoring retired connector entry points (B X08).
Handed off 2026-10-07
