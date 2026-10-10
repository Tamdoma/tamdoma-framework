# Worker brief u6 — Playwright video-playback acceptance (plan U6, D8)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D8 verbatim). Lane HEAD carries U1 (staging), U3 (`kit/video-playback.md` contract), U4 (`playback-probe.mjs`), and U5's committed recorded delivery at `.claude/hooks/tests/fixtures/mockup-video/delivery/` (pages under `delivery/pages/`, staged assets under `delivery/assets/`, walk contract at `evidence/mockup-video/walk.json`). Brief done-criteria 2-4 + 7.

## 1. Goal

One consumer-local Playwright spec asserting the recorded builder output's role playback behavior in headless Chromium: trace on, video off.

## 2. Numbered acceptance criteria

1. New `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` (`@playwright/test`, `test.use({trace:'on', video:'off'})`), env contract `MOCKUP_VIDEO_PROOF_DIR` (evidence dir) + `MOCKUP_VIDEO_WALK_JSON` (walk.json path); when unset, default the walk JSON to the committed `.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json` so the spec is directly runnable — but resolve delivery folders from the committed `delivery/` tree (the walk's `dir_abs` entries are `.temp` paths that no longer exist; read `delivery/pages/` + `delivery/assets/` for the real files, matching pages by name).
2. Serve `delivery/` over loopback (`serveStatic` from `_shared/libraries/static-http.mjs` — note it now supports single-range 206, needed for seek). Capture requests via `page.on('request')`/`response` filtered to the server origin (mirroring `mockup-bundle.spec.mjs`).
3. Per recorded page carrying `data-video-role`, assert the D4 contract in a real browser:
   - background `bg-loop`: `<video muted playsinline loop preload="none">`, deferred `data-src` (no eager `src`); on scroll into view with default motion prefs the source binds and playback starts muted; after `video.pause()` + scroll away + back, it does not resume; under `page.emulateMedia({reducedMotion:'reduce'})` a fresh load shows the poster and the request log records zero `.mp4`/`.webm` hits; under a denial context (launch args `--autoplay-policy=user-gesture-required` via `browser.newContext({...})` or a second `chromium.launch` — pick what works headless, report which) autoplay is refused and the poster plus a play affordance remain.
   - content `intro-clip`: `controls`, `preload="metadata"`, not playing before a user start; after `.play()` `currentTime` advances and `muted === false`; `currentTime` seek to mid sticks (206 range support); `textTracks[0]` mode `showing` yields `cues.length > 0` and an active cue while playing.
   - `uncertain` role, if emitted, behaves as content.
   - text alternative: if a recorded use carries `text_alternative`, the page renders the alternative text or a visible link (assert presence); if the seeded recording carries none, state that in the report — do not fabricate the case.
4. Evidence: trace artifacts + request logs land under `MOCKUP_VIDEO_PROOF_DIR` (default `.claude/hooks/tests/fixtures/mockup-video/e2e/` is NOT a default — proofs go to the env dir; when unset use `process.env.TMPDIR` or `.temp/` scratch, never write into fixtures on a plain test run). The spec fails when the walk JSON or delivery dir is absent rather than silently passing.
5. Run it once for real from this worktree with evidence under `.temp/mockup-video-e2e/` (gitignored) and paste the result in the report.

## 3. Read-first list

- `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs` — env contract, `serveStatic` mounts, request capture idiom to copy.
- `.claude/hooks/tests/fixtures/mockup-video/` — delivery/, evidence/mockup-video/walk.json, README.md.
- `.claude/skills/design-create-mockup/kit/video-playback.md` — exact markup contract to assert.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — landed probe semantics (status names, reduced-motion request counting) for consistency.
- `.claude/skills/_shared/libraries/static-http.mjs`.
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` (new). Nothing else — fixtures are consumed read-only.

Playwright is a devDependency (`@playwright/test` 1.63.0 in package.json). Use `npx playwright test <spec> --trace=on --output=<evidence-dir>/e2e`.

## 5. Do-not, reasons and exceptions

- Do not edit the recorded delivery, walk.json, or any fixture — consume read-only. Exception: revised brief.
- Do not weaken assertions to pass a real failure — report it. Exception: revised brief.
- Do not write evidence into `fixtures/` on default runs. Exception: none.
- Do not use system ffmpeg or external network — the spec serves the committed delivery only. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read the spec template, walk.json, one recorded page's markup (confirm the emitted attributes the recording reported).
2. Write the spec + env contract.
3. `bun install --frozen-lockfile`; run the spec once for real with evidence under `.temp/`; paste output.
4. Run the changed-tests command; commit the spec file.

Advisory size: 1 file + 1 run, under 40 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
MOCKUP_VIDEO_PROOF_DIR=$PWD/.temp/mockup-video-e2e MOCKUP_VIDEO_WALK_JSON=$PWD/.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on --output=$PWD/.temp/mockup-video-e2e/output
```

## 8. Done-when, evidence and report

Spec green once for real; evidence dir contents listed; pasted output. Spec is a test-path file but NEW — no `Test-Change:` trailer needed for a new file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
