# Brief U1 — Publisher: photo width candidates (plan decisions D1–D3)

## 1. Goal

Make `site-media-publisher.ts` derive WebP q80 candidates at 640 and 1024 px, each strictly below the photo's width, from the verified largest bytes, for every published photo (pool lane, reviewed-bundle lane, offer-scoped roots). Map entries gain `width`/`height`/`candidates` (largest last); `entries[].url` unchanged. Proof of criterion 1: the five planned tests appended under `// --- photo-width-candidates ---` in `.claude/hooks/tests/site-media-publisher.test.ts` go from red to green.

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-width-candidates-u1` (detached, leaf HEAD, criterion tests already committed and red).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` passes: 45 tests, 0 fail (the 40 pre-existing plus the 5 new: wide photo → 640w+1024w candidates; width-boundary subsets 1024→[640], ≤640→none; bundle + offer-scoped candidate roots; tampered output still fails `SITE_MEDIA_DERIVATIVE_MISSING` before any candidate write; undecodable verified bytes fail `SITE_MEDIA_PHOTO_UNREADABLE:<identity>`).
2. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` stays green unedited (it asserts `files`/`copied` via `toContain` — candidate rows are additive).
3. `site-media-map.md` and `site-media-publish.md` state: candidate derivation (640/1024 strictly below photo width, q80 WebP, from verified bytes), `<stem>-<w>w.webp` naming, the `files`/`entries` shape (`width`, `height`, `candidates` url+width largest last), and the `SITE_MEDIA_PHOTO_UNREADABLE` failure.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — whole file: `PlannedItem`, `collect` (pool/bundle/brand lanes and where byte verification happens), `resolveDestinations` (`SITE_MEDIA_NAME_COLLISION`), `planMedia` (entries/files construction), `publishMedia`, `computeMediaMap`, `check`, `SiteMediaEntry`/`SiteMediaFile`/`SiteMediaMap`.
- `.claude/hooks/tests/site-media-publisher.test.ts` — fixture helpers and the five new tests at the end; read the expected urls, `copied` ordering and error codes exactly.
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `applyPhotoWebpEncode` (the q80 encoder to reuse), `rasterEncodeGate`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` ~L406–650 — existing 640/1024 candidate precedent.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` and `site-media-publish.md` — current prose you update.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `site-media-publisher.ts`:
  - `PlannedItem` gains `candidateOf?: string` (parent photo identity).
  - `SiteMediaEntry` gains `width?: number`, `height?: number`, `candidates?: { url: string; width: number }[]`. `SiteMediaFile` unchanged.
  - In `collect`, after byte verification (pool lane: after the recorded-hash check; bundle lane: after `hash !== file.derivative_hash` throw), for each `kind === 'photo'` item: `const meta = await sharp(bytes).metadata()`; on any metadata/encode throw, throw `SITE_MEDIA_PHOTO_UNREADABLE:<identity> <detail>`. Swap width/height when `meta.orientation` is 5–8. For each `w` of `[640, 1024]` with `w < photoWidth`, push a candidate item: `identity = <parentIdentity>#<w>w`, `candidateOf = <parentIdentity>`, `rawUrlPath = <parent rawUrlPath stem>-<w>w.webp`, `ext = '.webp'`, `bytes = await sharp(bytes).rotate().resize({ width: w })` piped through `applyPhotoWebpEncode` `.toBuffer()`, `hash`/`sourceHash` = sha256 of the encoded bytes, same `source`/`revision`.
  - `resolveDestinations`, `files`, dedup, sweep and copy treat candidates as ordinary items (they already key on identity/bytes — verify a `#`-suffixed identity flows through unchanged; a colliding `.webp` destination still raises `SITE_MEDIA_NAME_COLLISION`).
  - In `planMedia`: skip `candidateOf` items in the `entries` loop; set `entries[id].width`/`height` from the probe; set `entries[id].candidates` = the resolved `{ url, width }` of that photo's candidate items, ascending width (largest last), omitted when empty. `entry.url` stays the largest file.
  - Brand/declared-logo encode keeps its `encodeBrandRaster` null-return — unchanged.
  - Encoding must be deterministic (same bytes in → same bytes out) so the publisher `check` path's hash comparisons stay valid.
- `site-media-map.md`, `site-media-publish.md`: update entry-shape prose per criterion 3 above.
- No preceding units; nothing consumed from other workers.

## 5. Do-not, reasons and exceptions

- Do not edit, move or add any test or fixture file. The test file is frozen at plan time; a red or wrong planned test is a mismatch returned with evidence, not a test fix.
- Do not change `entries[].url`, `SiteMediaFile`, brand/logo/video lanes, `rasterEncodeGate`, or intake `applyPhotoWebpEncode` internals — scope is candidate derivation + entry fields.
- Do not add a 1280 candidate, AVIF, or candidates for non-photo kinds — rejected in the locked design (Q1).
- Do not touch `verify-first-paint.js`, `kit/` files or `test/hero-first-paint`/`test/remote-image` — other units own them.
- Do not run `pkill -f`/`killall`/`pgrep|xargs kill` — matches other leaves' processes.
- Return a mismatch (conflicting requirement, evidence, smallest brief correction) instead of widening scope; the exception is a revised brief authorizing it. Restated: test files read-only, scope fixed, no pattern kills; mismatch is the exit, not improvisation.

## 6. Ordered steps

1. Install deps in your worktree: `bun install --frozen-lockfile --backend=copyfile`.
2. Read `site-media-publisher.ts` fully; trace how pool/bundle photo items get verified bytes and how `resolveDestinations` assigns `url_path`.
3. Implement `PlannedItem.candidateOf`, `SiteMediaEntry` fields, the photo probe and candidate derivation in `collect`, and the `planMedia` entry-fields assignment (criteria 1–2).
4. Run the test commands in section 7; iterate until green. The `media-plain`-style red evidence on the frozen tests must turn green without touching them.
5. Update the two docs (criterion 3).
6. Commit only your own paths (no test paths, which are already committed) on the detached HEAD.

Advisory size: about 3 files and under 30 turns; clearly more returns a mismatch with evidence.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation --name u1-smp -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation --name u1-spine -- bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`

Cite the printed `check <label>: <exit> <path>` lines; read logs back with `akrogon log <path>`.

## 8. Done-when, evidence and report

Done when both commands exit 0 unedited, docs updated, commit exists with only the owned non-test paths changed. Report: commit ID, paste the two `check ...` lines plus the pass/fail summary line of each log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
