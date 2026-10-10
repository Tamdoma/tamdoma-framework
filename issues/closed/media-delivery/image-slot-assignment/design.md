# Design: image-slot-assignment

## Binding decisions, verbatim

### media-delivery/forks/media-copy.md (Public media copy)

#### Taken
Operator 2026-10-06: "1a | 2a - but this all goes into src/public right? | 3a | 4a"

Reason (operator): ship only what pages use, from one folder, with photos picked early and copied once.

Clarification of the operator question: Astro's static folder is `<site root>/public/` (sibling of `src/`, e.g. `website/public/`), copied byte-for-byte into dist. `src/assets/` is Astro's processed-image path, which re-encodes; it is not used, because reviewed derivatives must ship as the same bytes (bundle Taken). Offers keep `public/offers/<slug>/`.

- One publisher (1a, 4a) in data-extraction-finalize, after component and extraction work, before page assembly. It copies the resolved reference set once: all composed and template-instantiated pages, video groups (video, poster, captions, linked alternative), CSS/script references, chrome and SEO assets. Same bytes get one destination. It replaces the full mirror in media-asset-preparation, auto resolution and supplied-manifest prep (media-asset-integration.md:108-113) and composition wiring (image-prop-wiring.md:84-89). Manifest-wins and needs_photography writes (media-asset-integration.md:226-241) never override reviewed assignments. Reuse checks hash and revision, not existence. It owns its destinations and replaces only its previous set after validation.
- Known carried dependencies get planned destinations before component conversion (assetUrl(), component-build.md:128). Components never copy binaries. Gate 1 (fidelity-gate.md:54-60) allows only URL changes proven by the adapter map.
- Layout (2a): `public/media/{photos,brand,videos/<use-and-revision>}/`, offers `public/offers/<slug>/media/`. Names from verified identities. One declared favicon URL. /images/ assumptions migrate together (resolve-assets.md:52-57,222-225). Returns a source-identity-to-URL map used by props, chrome, SEO, CSS and JS.
- Assignment (3a): every declared image slot is resolved before the composition audit. Mockup pages keep reviewed assignments. Pages without mockups pick from the optimized pool with map revision recorded. Templates bind to an assignment manifest per real page, section and slot, with no single sample photo reused across entities. Suggestions never satisfy a slot. The audit fails singular and plural gaps per slot, with per-finding triage. Compose batch create and repair reads gain the assignment handoff (design-compose-batch SKILL.md:21-57). Singular `image` normalizes to plural `images` before extraction. Every instantiated slot is rechecked before assembly; absent requiresImage, optional galleries, empty pool or late base-variant selection never hide a gap.
- #161: video comes from the typed video lane; raw uploads are never scanned or copied.
- Stopsol leftovers need an explicit migration inventory, never a blind delete. Satellite out of scope. #174 stays with verifier-boundaries.
- Done-criteria: two pages share one image; CSS background reachable; unreferenced large original absent; pool rerun leaves reviewed bytes unchanged; conflicting basenames; logo variants; caption and offer URLs; singular suggestion-only, empty plural, one missing card of four, template entity without assignment, empty pool with required hero all fail.

Foreclosed: optimized-pool mirror (1b); split images/video roots (2b); build-time assignment (3b); copy at development prep (4b); src/assets processing for reviewed media.

### phase-outcomes/forks/accepted-residue.md (Operator-accepted residue)

#### Taken
Operator 2026-10-06: "1a | 2 - I'm leaning more towards B, but this needs to be automated. I'm not gonna go through every single checker myself. In fact, what I want to do is I want the orchestrator to tell me where the mistake was and then I just answer whether it's good enough so we can go or whether we should fix it. The orchestrator should just suggest to me whether the fix is worth anything or if the whole thing is harmless. | 3a |"
Follow-up 2026-10-06: "1b" (checker complaints are acceptable per occurrence, T4-wide).

Reason (operator): no manual checker review; the orchestrator triages, the operator decides, and a wrong checker never traps the project.

Binding decisions:
- Q1-1a: accepted residue is its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. It never impersonates `Coverage: complete` and never skips unrelated gates.
- Q3-3a: recording the acceptance and attempting the allowed transition happen in one checked operation under the state boundary.
- Q2 triage (T1, T2): when a step ends with problems, the orchestrator reports every problem in plain words: what failed, where (artifact path, checker id or residue line), what it affects downstream, and a recommendation of "fix" or "harmless" with the evidence and uncertainty behind it. Unproven harmlessness means recommending a fix. Only the operator's per-problem answer ("good enough" or "fix") creates acceptance; the recommendation is recorded beside it. Batched replies map to listed problems and ambiguous ones stay open. Fix routes to the normal repair or rerun path.
- Q2 scope (T4-wide): both worker-reported leftovers and failed checker complaints are acceptable per occurrence. No per-checker acceptability flag. An accepted checker complaint is recorded as operator-accepted, never as passed. Requires per-finding gate identity (the singleton gate record replaced on write, hook-state-tracking.ts:900-911, becomes per-finding) and an operator-accepted gate/repair branch consulted by Skill admission and close (verification-gate-failure.ts:26-46, advance-phase.ts:347-388).
- Hard breaks (T3, B F1): classified in code from structured facts recorded at their originating boundary (contract or input validity, context delivery, execution, effort), never inferred from checker names or stderr wording, and never offered as acceptable.
- Completeness (B F2): triage keeps every observed problem before compression; the gate runner no longer stops at the first failure or truncates evidence before triage (skill-completion.ts:510-517, 728-741). Checks that did not run are reported as unknown, never as passed.
- Freshness (B F3): each problem has a saved identity and evidence revision. Acceptance rechecks walk, entry, attempt, requirements and artifacts under the state boundary, and a changed artifact or re-entry voids it.
- Unchanged from the round (T5): skipped required checks run against the accepted revision before close; one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement.

Foreclosed: residue stays invalid (1b); leftovers-only acceptance (T4-B); per-checker acceptability flags; orchestrator-created acceptance without an operator answer.

Exclusions from these decisions:
- media-copy 1a, 2a, 4a, layout, the publisher and #161 belong to site-media-publisher. This leaf owns Assignment (3a).
- accepted-residue in full belongs to residue-triage. This leaf raises one triage problem per slot gap.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface.
- #151 is a bug fix: show the passing empty slot before and the failure after.
- The audit and recheck are proven at their CLI boundary on fixture compositions and manifests. Compose batch reads are proven through the real batch read validator.
- Audit owner (A,B): the HEAD audit is `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`. Its image rows (:66-67) pass when `image` or `images` is present and when an `images[]` entry has a `media_path`, so a suggestion-only singular slot and an empty plural pass today. Its Unit Derivation (:80-82) builds the `missing_slots` repair reads. This leaf owns both, calls one shared slot checker from the audit, and adds the assignment handoff to the derived repair reads.
- Model stages (A,B): the audit checklist and the design-compose-batch create and repair reads are model-read instructions. This leaf records one real audit run and one real compose repair run with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only, so these runs prove the audit and repair behavior themselves. Property: the audit reports each gap through the shared checker, and the repair worker fills the slot from the assignment handoff. Replay: recordings replayed in the blocking selftest through the real checker and recheck. A later change to the audit or compose instructions triggers re-recording. Recordings are never hand-patched.
- The audit is group-size dependent (a card grid of four): tested at real target size with a full pool (must pass) and with one card missing (must fail).
- Negative cases are the done-criteria themselves, each a gap that would ship a page without its image.
- Chain: consumes the pool map and family membership produced by other leaves. Their code runs real. This leaf owns the assignment stage of the media spine (the media chain spine below), and its manifest is site-media-publisher's input (A,B).

## Leaf architecture
Owned surfaces:
- Assignment manifest `{page, section, slot, assigned: {source_identity, derivative_hash, pool_revision} }[]` written before the composition audit, under the project's composition outputs.
- Composition slot audit `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (image rows and Unit Derivation repair reads) and the shared slot checker it calls (A,B).
- Pre-assembly recheck in the dev-build-astro checkers, calling the same slot checker (A,B).
- `.claude/skills/design-compose-batch/SKILL.md:21-57` create and repair reads.
- Singular-to-plural normalization before extraction.

Exclusions: public copy and URLs (site-media-publisher), pool creation (photo-intake-optimizer), family membership (family-membership-resolver), triage mechanics (residue-triage).

Dependencies: photo-intake-optimizer, residue-triage, family-membership-resolver.

## Media chain spine (A,B, G1 review F6)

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
