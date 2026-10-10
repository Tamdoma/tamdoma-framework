# Worker brief u10 — spec: silent text-alternative case (criterion 4)

Leaf: mockup-video-delivery. Lane HEAD carries the re-recorded `.claude/hooks/tests/fixtures/mockup-video/` now including a third use `silent-tour` (role `content`, `audio_tracks === 0`, `text_alternative` set) — the recorded pages render its alternative. Your earlier spec `mockup-video-playback.spec.mjs` currently skips the "text alternatives render" tests.

## 1. Goal

Make the Playwright spec prove criterion 4 on the recorded output: a silent meaningful content video's text alternative renders on the page or as a visible link.

## 2. Acceptance criteria

1. In `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs`, the `text alternatives render` tests read each recorded page's `video_groups` (or the page markup) for entries carrying `text_alternative`; for `silent-tour` assert the alternative content is present in the DOM — the literal string or a link to it that is visible (non-empty text or resolvable href to a page inside the delivery).
2. The skip path stays for pages carrying no alternative; with the current fixture at least one page must exercise the real assertion (assert the fixture actually produces it — a page list where every page skips fails).
3. Everything else in the spec unchanged; rerun the spec once for real with evidence under `.temp/` and paste output.

## 3. Read-first

- `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` (your landed file)
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/` (recorded HTML — confirm the emitted `silent-tour` markup and where the alternative text lives)
- `.claude/hooks/tests/fixtures/mockup-video/delivery/assets/provenance.recorded.json` (`video_groups[].text_alternative` value)
- `.claude/hooks/tests/fixtures/mockup-video/delivery/media/web/video-map.json` (the seeded alternative string)
- `<skill-folder>/ponytail.md`

## 4. Change list

Owns: `.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs` only.

## 5. Do-not, reasons and exceptions

- Do not edit the fixture, recordings, walk.json, or the spine test (u11 owns it). Exception: revised brief.
- Do not weaken other assertions. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read the recorded pages + provenance to find where `silent-tour`'s alternative renders.
2. Update the alternative case; rerun the spec with the env contract.
3. Commit (`Test-Change:` trailer: spec file changed — added live assertion for silent-tour alternative, no existing expectation changed).

Advisory: 1 file, under 20 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
MOCKUP_VIDEO_PROOF_DIR=$PWD/.temp/mockup-video-e2e MOCKUP_VIDEO_WALK_JSON=$PWD/.claude/hooks/tests/fixtures/mockup-video/evidence/mockup-video/walk.json npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --trace=on --output=$PWD/.temp/mockup-video-e2e/output
```

## 8. Done-when

Spec green with the alternative case running (not skipped) on at least one page; pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
