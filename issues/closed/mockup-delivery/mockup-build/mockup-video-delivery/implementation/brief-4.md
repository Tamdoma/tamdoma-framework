# Worker brief u4 — playback probe + review wiring (plan U4, D5/D6)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D5/D6 verbatim). `kit/video-playback.md` (the markup contract the probe asserts) and the U1 staging/`video_groups[]` code are landed on lane HEAD — read both.

## 1. Goal

A role-specific playback probe in the local rendered review that records pass/fail/unknown states per video use and distinguishes autoplay denial from decode failure — brief done-criterion 5, plus probe evidence for criteria 2-4.

## 2. Numbered acceptance criteria

1. New `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` mirrors `motion-probe.mjs`: exports `runPlaybackProbe(browser, url, map)` returning a `playback-probe-v1` record and a map validator; CLI `playback-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>` (exit 0 ok, 2 usage/invalid, 1 probe failure, 3 BROWSER_UNAVAILABLE). Uses `serveStatic` + `page-measure.mjs` helpers (`openBlankTab`/`navigateTab`/`evalOnPage`/`emulate_media`/`closePage`). Statuses are measured facts only.
2. Map schema `playback-probe-map-v1`: `{schema, artifact: {path, sha256}, items: [{id, use_id, role: 'background'|'content', selector}]}`; an item may instead be `{id, use_id, unmapped: true, next_action}` → records `unknown` verbatim. Artifact binding check mirrors `assertMapBinding` (fail-closed on mismatch).
3. Per background item the record carries: `attrs` (`muted`, `playsinline`, `loop`, `preload`), `autoplayed_on_screen` (boolean|unknown: video plays after scrolled into view), `paused_persists` (visitor pause → scroll away → return → still paused), `reduced_motion: {video_requests: n, poster_visible}` measured under `emulate_media reduced-motion` with video-file requests counted from the server request log, `autoplay_denied` vs `decode_failure` separated: `play()` rejection named `NotAllowedError` → `autoplay_denied: true, decode_failure: false`; `video.error`/`MediaError` or `error` event → `decode_failure: true, autoplay_denied: false`.
4. Per content item: `no_autoplay` (not playing before interaction), `controls_present`, `plays` (`currentTime` advances after `.play()`), `muted_false` (sound allowed), `seeked` (`currentTime` set to mid-point sticks), `caption_cues` (`textTracks[0].mode='showing'` → `cues.length` and an active cue observed when playing).
5. The corrupted-MP4 split is proven: an item whose `src`/`data-src` binds to deliberately corrupted bytes (valid MP4 header, truncated/garbage mdat — hand-craft the fixture by truncating a generated MP4) records `decode_failure: true, autoplay_denied: false`. Unknown stays `unknown` (e.g. video absent → the item records `unknown`, not fabricated pass).
6. `review-variants.mjs` gains the playback stage beside the motion probe: when `playback-probe-map-<stem>.json` exists in `--out`, run `runPlaybackProbe`, write `variant-NN-playback.json`, set `result.playback_probe = 'variant-NN-playback.json'`; else `null`. Malformed map/identity mismatch propagates fail-closed like the motion stage.
7. `check-review-summary.ts` gains optional `playback_probe?: string | null` with the same rule as `probe` (non-empty string or null) + self-test cases (accepted value, rejected empty string).
8. `rendered-variant-review.md` gains **Step 1.6** mirroring Step 1.5's shape: when rendered markup carries `data-video-role`, author `playback-probe-map-<stem>.json` items per `<video data-use-id>` (role from `data-video-role`, `use_id` and selector); a video element with no map item is `PLAN_REQUIREMENTS_MISSING`-like — never a vacuous pass. Add P1 rows: a required role state recorded `fail`/`false` (e.g. reduced-motion `video_requests > 0`, content `no_autoplay` false, `caption_cues` 0 when captions declared) is a P1 finding; `unknown`/`decode_failure` vs `autoplay_denied` are judged and named, never silently passed. Keep it separate from the motion probe (different map file, different record).
9. Self-test cases in `review-variants.mjs --self-test` mirroring the `probe-pass` pattern: fixture dirs under `test/variant-review-fixtures/` (generate real MP4/WebVTT with the project-local ffmpeg — `ffmpeg-static` via `createRequire`, never PATH — at fixture seed or commit small binaries; corrupted MP4 by truncation). Cases: `playback-content` (content item: plays, cues > 0, not autoplayed), `playback-background-reduced-motion` (`video_requests === 0`, poster visible), `playback-corrupt` (decode_failure true, autoplay_denied false), `playback-no-map` (`playback_probe === null`).
10. Types/docs: the new lib is `.mjs` (Bun runs it); no tsconfig changes needed. Keep diff additive.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — copy this structure wholesale (map schema, `assertMapBinding`, `runMotionProbe`, CLI tail).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` :185-260 probe wiring + `SELF_TEST_CASES` + fixture seed mechanism.
- `.claude/skills/_shared/libraries/page-measure.mjs` (`emulate_media` :448-450, `evalOnPage`, `navigateTab`, viewport helpers).
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic` returns `requests[]` log — count `.mp4/.webm` hits from it).
- `.claude/skills/design-create-mockup/kit/video-playback.md` (landed: the markup contract).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts` (optional `probe` field rule :20-22, :75-76).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (Step 1.5 to mirror).
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `lib/playback-probe.mjs` (new), `review-variants.mjs` (playback stage + self-test cases), `check-review-summary.ts` (optional field), `rendered-variant-review.md` (Step 1.6 + P1 rows), `test/variant-review-fixtures/` additions (one dir per playback case: html + generated media + `playback-probe-map-variant-01.json`).

Interfaces: browser/tab plumbing identical to `motion-probe.mjs`; record written under `--out` as `variant-NN-playback.json`; summary field `playback_probe`.

## 5. Do-not, reasons and exceptions

- Do not touch `motion-probe.mjs` or its map/record schema — motion-coverage-probes owns it; playback is a separate stage. Exception: revised brief.
- Do not give the probe verdict logic — it records measured statuses; judgment lives in the phase doc P1 rows (which you write). Exception: revised brief.
- Do not use system ffmpeg/ffprobe or PATH lookup — `createRequire` + package exports only (see `video-intake-optimizer.ts` `binaryPath` for the pattern; ffmpeg-static@5.3.0 is already a dependency). Exception: revised brief.
- Do not let `unknown` become pass: unmapped items and absent videos record `unknown`. Exception: revised brief.
- Do not widen `check-review-summary.ts` strictness beyond the optional field (existing summaries must stay valid). Exception: revised brief.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read `motion-probe.mjs` fully + landed `video-playback.md`.
2. Write `playback-probe.mjs` (map validator, `runPlaybackProbe`, CLI).
3. Fixture media: generate MP4 (tiny, e.g. lavfi testsrc 1s + sine for content; silent for background) + one `.vtt`; corrupted variant by truncation. Commit binaries under `test/variant-review-fixtures/<case>/` or generate at self-test seed — pick whichever keeps the diff smaller while remaining deterministic; state the choice in the report.
4. Wire `review-variants.mjs` stage + self-test cases; wire `check-review-summary.ts` + its self-test cases.
5. `rendered-variant-review.md` Step 1.6 + P1 rows.
6. Run `--self-test`, the changed-tests command, `hooks:typecheck` if needed; commit.

Advisory size: ~6 files + fixtures, under 50 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
```
Also: `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` (browsers required — `CHROME_PATH` or playwright chromium; check what the self-test needs; if a browser is unavailable in your environment, report the env evidence, do not silently skip).

## 8. Done-when, evidence and report

All ACs green with pasted outputs. Commits changing existing test-path files (`tests/`, `test/`, `fixtures/`, `e2e/`, `*.test.*`, `*.spec.*`) end with `Test-Change: <exact path> <source and reason>` per file in the final trailer block (adding a case to an existing test file names what was added and that no existing expectation changed; new fixture files need no trailer).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
