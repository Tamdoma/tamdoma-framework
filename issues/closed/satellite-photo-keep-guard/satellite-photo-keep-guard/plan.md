# Plan: satellite-photo-keep-guard

Direct synthesis (`debate: "no"`), from brief.md and design.md. No live,
outside or model call is under test; every criterion is proven by
`dev-render-satellite`'s own `bun:test` tests calling the real `runPhotoGate`
over the fixture network in a temporary root.

## Decisions

- D1: An inline placement is an entry whose `target` matches
  `/^(\d+):(before|after)$/` (design: targets, not the `placement` field).
  `photo-image.ts` exports its existing `INLINE_TARGET_RE` (one-line export,
  no third copy); `photo-gate.ts` imports it. `render-page.ts` keeps its own
  copy and is not touched (frozen bundle source).
- D2: The keep guard runs inside `runPhotoGate` at reply time, after the
  existing done-omission pre-pass and before the `buildPhotosDoc` loop, so
  every affected site is checked before any `photos.json` write and a refusal
  leaves every `photos.json` byte-identical. For each affected site it reads
  the existing `photos.json`, collects the slugs of pages holding inline
  targets, and a slug is a violation when its recorded `_content_hashes`
  entry is absent or differs from `sha256Hex` of the current
  post-frontmatter body (the same body source `buildPhotosDoc` hashes).
- D3: A new `readExistingPhotos(siteRoot)` helper returns
  `{ entries, hashes }` with `{ [], {} }` for a missing or unparseable
  `photos.json`. `replyEntries`'s keep leg is reimplemented on it (entries
  only; no behavior change); the guard consumes `hashes`. This resolves the
  design's open question: the empty-set rule needs no change — a missing or
  unparseable `photos.json` holds no entries, so the guard cannot fire.
- D4: Violations throw one `PhotoGateHalt` with new code
  `PHOTO_BODY_CHANGED`, `siteId` = first violating site, and a message
  listing every violating `site <id> page <url_path>` pair followed by the
  route sentence naming `--reply done --placements` (url_path matches the
  `site-dist.ts` stale-placement message style tests already assert).
- D5: `keep` still rewrites `_content_hashes` for pages whose placements are
  non-inline (`hero`, data-section id) and for no-inline sites generally;
  only pages holding an inline target are guarded. `renderSites` /
  `site-dist.ts` consumers are untouched: a passing keep produces the same
  doc it produces on the base.
- D6: Three doc surfaces restate the rule: the `photo-gate.ts` header `keep`
  sentence, `subroutines/phases/photo-gate.md` step 6, and the two `keep`
  sentences in `workspaces/seo/satellite-network/runbook.md` (:66, :110).
- D7 (note for review): the header/doc wording "after a content-review
  rerun" stays as motivation but `keep` is no longer the repair for changed
  inline-placed bodies — `done --placements` is. Brief and design agree;
  no conflict.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` —
  `replyEntries` (:362), `buildPhotosDoc` (:293), reply section of
  `runPhotoGate` (:615+), header comment (:17).
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts` —
  `INLINE_TARGET_RE` (:45), `PhotoEntry`, `PhotoHalt`.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — the
  `photo gate keep reply` describe (helpers `placeThenEditBody`,
  `photosDoc`, `bodyHash`, `webpVp8Bytes`, `jpegBytes`, `ALL4`).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` :555-640 —
  build-side `PHOTO_PLACEMENT_STALE` contract the guard protects.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`
  step 6; `.claude/workspaces/seo/satellite-network/runbook.md` :66, :110.

## Interfaces

- `export const INLINE_TARGET_RE` in `photo-image.ts` (existing const,
  exported). Imported by `photo-gate.ts`.
- `function readExistingPhotos(siteRoot: string): { entries: PhotoEntry[]; hashes: Record<string, string> }`
  — private to `photo-gate.ts`.
- New halt code `PHOTO_BODY_CHANGED` on `PhotoGateHalt` (no class change).

## Checklist

Wave 1 — independent units, disjoint owned paths, no shared test resource:

| Unit | Owns | Lands first |
|------|------|-------------|
| U1 | `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (header sentence, `readExistingPhotos`, `replyEntries`, keep guard, `INLINE_TARGET_RE` import), `.claude/skills/dev-render-satellite/scripts/photo-image.ts` (export) | — |
| U2 | `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` step 6, `.claude/workspaces/seo/satellite-network/runbook.md` `keep` sentences (:66, :110) | — |

Docs: agent doc `subroutines/phases/photo-gate.md` and human doc
`workspaces/seo/satellite-network/runbook.md` are affected, one `keep`
rule restatement each; the `photo-gate.ts` header comment is updated with
U1. No other agent or human doc is affected.

## Tests written at plan.synthesis (committed before product code)

All in `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`,
inside the existing `photo gate keep reply` describe; the shared fixture
network builds once per file run:

- `placeThenEditBody` splits into `placeInline` (done with hero + inline
  entries on site-2, returns slug) and `editBody` (appends a body
  sentence); `photosFile(id)` reads `photos.json` bytes or null.
- C1+C4 test: `placeInline` → `editBody` → `keep` halts `PHOTO_BODY_CHANGED`
  naming site-2, `/<slug>` and `--reply done --placements`; all four sites'
  `photos.json` bytes (or absence) identical after the halt; then
  `done --placements` with the same entries completes and records
  `bodyHash(slug)`.
- C2 test: `placeInline` → delete `slug` from `_content_hashes` → `keep`
  halts `PHOTO_BODY_CHANGED` naming site-2 and `/<slug>`.
- C3 leg 1 test: `placeInline` with no body edit → `keep` completes and
  `photos.json` bytes equal the `done` output.
- C3 leg 2 test (rewrites the old re-record test): hero (+ section-background
  when the page exposes a section id) on site-2 → `editBody` → `keep`
  completes and records the new `bodyHash`.
- Build-leg test (rewrites the old render test): `placeInline` →
  `editBody` → `renderSites` still halts `content changed since placement`;
  `keep` halts `PHOTO_BODY_CHANGED`; `done --placements` completes and
  `renderSites` renders site-2.
- Deleted-file test: rewritten to `placeInline` without `editBody` →
  remove `team.webp` → `keep` halts `PHOTO_ENTRY_INVALID` (guard passes on
  unchanged bodies, so validation still reaches the file check).
- "no photos.json" test unchanged.

## Criteria → proof

Proof command for all four criteria (one run covers the keep describe and
the build leg):

`bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep|done --placements"`

run through `akrogon run-check`. Minutes. Rerun trigger: any change to
`photo-gate.ts`, `photo-image.ts` or the test file. No model-facing inputs,
no recordings, no live stage.

- C1 (changed body, inline placement → halt, byte-identical photos.json):
  before: placed doc + edited body; after: `PhotoGateHalt`
  `PHOTO_BODY_CHANGED` with site/page/route in message, `photos.json`
  bytes unchanged on all four sites. Catches the #369 bug: keep silently
  re-recording a hash over a moved photo. Red on base (keep completes
  instead of halting).
- C2 (no recorded hash → halt): before: placed doc with the slug's
  `_content_hashes` entry removed; after: the same `PHOTO_BODY_CHANGED`
  halt. Catches accepting unverifiable bodies. Red on base.
- C3 (unchanged inline passes; non-inline on changed bodies still
  re-records): the byte-identical and non-inline tests; catches guarding
  too broadly or losing the non-inline repair path. Green on base —
  preserved behavior, guards the refactor.
- C4 (`done --placements` after the halt records current hashes and the
  build proceeds): the `done` legs of the C1 test and the build-leg test,
  which also observes the real consumer `renderSites` halting stale and
  succeeding after re-placement. Catches a dead recovery route. The `keep`
  halt legs are red on base.
- Leaf check: `cheap` per `akrogon config`
  (`akrogon guard own-modules` + `bun run framework:verify:cheap`).
  Minutes. Runs at implement and merge; catches lint/typecheck regressions
  in the edited files.

## Red evidence (recorded at plan.synthesis)

`akrogon run-check --name keep-guard-red -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep|done --placements"`
on the base implementation (tests committed at b80e86cb1, before product
code): exit 1, log
`implementation/check-keep-guard-red-1792741756966-1998258.log`.

- Red (expected): the C1/C4, C2 and build-leg tests each fail at
  `haltOf(keepGate())` with `error: expected halt` — keep completes and
  rewrites `_content_hashes` over the changed/unrecorded bodies on the
  base, the #369 defect.
- Green (preserved behavior): unchanged-inline byte-identical doc,
  non-inline re-record, `PHOTO_ENTRY_INVALID` on a deleted file, and
  keep-as-empty-set on a missing photos.json.
