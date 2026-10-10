# Worker brief u1 — staging + adapter video groups (plan U1, D1/D2)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` in the registered checkout (read it for D1/D2 verbatim).

## 1. Goal

Extend `mockup-bundle.ts` so a project with a video pool stages each declared video use's bytes (MP4, poster, WebVTT captions) into the delivery folder and the adapter returns them as a typed `video_groups[]` — brief done-criterion 1. Never carry a video as an image kind.

## 2. Numbered acceptance criteria

1. `stageMockupBundle(specRoot, outputPath)` on a spec root holding a valid `.spec/shared/business/media/web/video-map.json` copies every `uses[]` entry's `output_path`, `poster` and `captions[].path` into `assets/videos/…` preserving the managed-tree subfolder shape below `.spec/shared/business/media/web/videos/` (same rule as `assets/photos/`).
2. `assets/provenance.json` gains `video_groups[]`: `{use_id, role, video: {delivered_path, source_path, hash}, poster: {delivered_path, source_path, hash}, captions: [{delivered_path, source_path, hash, srclang, label}], text_alternative?}`. `srclang`/`label` come from the map caption's `language`/`label`; `text_alternative` present only when the map entry carries a non-empty value.
3. Every group member also appears in `files[]` with `kind` `video` | `video-poster` | `video-caption` and `derivative_hash` equal to the staged bytes' sha256 (members stay hash-bound; provenance still covers every file under `assets/`).
4. `resolveReviewedBundle` returns `{files, video_groups}`; every member is byte-verified against its `hash` and a missing/corrupt member throws `MOCKUP_BUNDLE_DERIVATIVE_MISSING` naming the delivered_path.
5. Video-map currency mirrors `validate-video-intake.ts` (read it): `recipe_version` equals the optimizer's `RECIPE_VERSION`, every use's `source_hash`/`output_hash`/caption `hash` match live bytes, no unlisted file lives under `MANAGED_VIDEOS_REL`, and every `video-uses.json`-declared use appears in `uses[]` or `holds[]`. Stale triggers exactly one `runVideoIntake` CLI rerun (`bun video-intake-optimizer.ts --spec-root <root>`, same spawnSync idiom as the photo optimizer in the same file); a still-stale map throws an error naming `video-map.json`. `holds[]` produce no staged bytes; candidate paths stay out of `video_groups` and `files[]`.
6. A spec root with no `video-map.json` stages `video_groups: []` without running the video optimizer.
7. Tests: extend `.claude/hooks/tests/mockup-bundle.test.ts`. Seed a temp spec root with a hand-written `video-map.json` + managed-tree fixture bytes (plain Buffers are fine — no real ffmpeg encode needed) covering: two uses (one background, one content with a `.vtt` caption and `text_alternative`) stage into `assets/videos/` with correct `video_groups` shape, kinds, and `srclang`/`label`; `resolveReviewedBundle` returns groups with verified bytes; flipping one staged byte raises `MOCKUP_BUNDLE_DERIVATIVE_MISSING` naming the path; a stale map (mutate an `output_hash`) triggers the optimizer rerun path (rerun will fail on the un-declarable fixture — assert the error propagates naming the video map or optimizer failure, not a crash); absent map yields `video_groups: []` and zero optimizer invocation (assert no `runVideoIntake` side effects: map file still absent).
8. `selectedArtifactDeps` coverage: add a test to the existing test file that exercises it (verify at write time which file; likely `.claude/hooks/tests/selection-import.test.ts` or a sibling — `grep -rln selectedArtifactDeps .claude/hooks/tests/`): a `variant.html` referencing `<video src>`, `poster=`, `<source src>`, `<track src>` under `assets/videos/` yields all four files in the returned deps. This proves the inventory admits video members as files with no `images[]` machinery.

## 3. Read-first list

- `.claude/skills/_shared/scripts/mockup-bundle.ts` (the whole file; extend, don't restructure)
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` exports `MANAGED_VIDEOS_REL`, `VIDEO_MAP_REL`, `VIDEO_USES_REL`, `RECIPE_VERSION`, `readUses`, `VideoMap`, `VideoUseEntry`
- `.claude/hooks/validation/validate-video-intake.ts:176-290` (staleness fields to mirror)
- `.claude/hooks/tests/mockup-bundle.test.ts` (seedSpec/temp-root pattern to copy)
- `.claude/skills/_shared/scripts/active-set.ts:167` (`selectedArtifactDeps`)
- `<skill-folder>/ponytail.md` (lazy senior rules)

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/mockup-bundle.ts`, `.claude/hooks/tests/mockup-bundle.test.ts`, the `selectedArtifactDeps` test file (addition only).

Interfaces (binding):
```ts
interface VideoGroupFile { delivered_path: string; source_path: string; hash: string }
interface VideoGroupCaption extends VideoGroupFile { srclang: string; label: string }
interface VideoGroup {
  use_id: string; role: 'background' | 'content' | 'uncertain';
  video: VideoGroupFile; poster: VideoGroupFile;
  captions: VideoGroupCaption[]; text_alternative?: string;
}
// provenance.json: { files: BundleFileEntry[], video_groups: VideoGroup[] }
// resolveReviewedBundle(bundleDir): { files: (BundleFileEntry & {bytes})[], video_groups: VideoGroup[] }
```
`video_groups` members' `hash` is the delivered-bytes sha256 (same value as the `files[]` entry's `derivative_hash`). Keep `BundleFileEntry.kind: string` — new values `video|video-poster|video-caption`.

## 5. Do-not, reasons and exceptions

- Do not edit `video-intake-optimizer.ts`, `photo-intake-optimizer.ts`, `validate-video-intake.ts`, or any planner/builder doc — other units own them. Reason: disjoint wave-1 ownership. Exception: a revised brief from A.
- Do not filter `uses[]` by role or by composition membership; every map use stages (bounded intake means the pool is the declared set). Reason: plan D2. Exception: revised brief.
- Do not change existing provenance `files[]` semantics or `stageMockupBundle`'s signature (`uses` filtering arg was rejected in planning). Reason: adapter contract is site-media-publisher's input. Exception: revised brief.
- Do not add a fallback for a malformed `video-map.json` — throw, never silently skip. Reason: error-handling rules. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.
- Reasons and exceptions restated: scope and interfaces are binding; a real conflict comes back to A, never widened locally.

## 6. Ordered steps

1. Read plan D1/D2 + `mockup-bundle.ts` + `validate-video-intake.ts` staleness section.
2. Write the failing tests first in `mockup-bundle.test.ts` (AC 1-7) and the `selectedArtifactDeps` case (AC8); run them red.
3. Implement the `video_groups` staging, currency mirror, optimizer rerun, and adapter extension in `mockup-bundle.ts`.
4. Run the changed-tests command until green; deliberately break one assertion path (e.g. comment the video staging call) once to confirm the new test catches it, then revert.
5. Commit.

Advisory size: ~2-3 files, under 30 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
```
Run first, then also: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` and the touched `selectedArtifactDeps` test file.

## 8. Done-when, evidence and report

Green tests proving AC1-8 with pasted results. Any commit changing an existing test-path file (anything under `tests/`, `test/`, `fixtures/`, `e2e/` or matching `*.test.*`/`*.spec.*`) ends its message with `Test-Change: <exact path> <source and reason>` per changed file in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
