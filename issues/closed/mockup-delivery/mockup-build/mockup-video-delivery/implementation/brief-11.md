# Worker brief u11 — spine stage 5: three-use walk update (criterion 9)

Leaf: mockup-video-delivery. Lane HEAD carries the re-recorded `fixtures/mockup-video/` with three uses (`bg-loop` background, `intro-clip` content, `silent-tour` content with `text_alternative`). Your stage-5 block fails at `media-intake-spine.test.ts:1002`: `walk.video_uses` now carries three entries.

## 1. Goal

Update the stage-5 assertions for the three-use walk and extend coverage to the `silent-tour` alternative — keep the stage real.

## 2. Acceptance criteria

1. The `walk.video_uses` assertion expects all three seeded uses with roles (`bg-loop` background; `intro-clip` and `silent-tour` content).
2. The connected-replay block asserts `video_groups[]` carries three groups including `silent-tour` with `text_alternative` present and hash-bound members; the recorded pages resolve `silent-tour`'s `data-use-id` markup and its rendered alternative (literal string or visible link in the page HTML — assert what the recording actually emitted; read the fixture first).
3. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` green; run it, not just the single assertion.
4. Nothing else changes in the file; stage 6 stand-in untouched.

## 3. Read-first

- `.claude/hooks/tests/media-intake-spine.test.ts` stage-5 block (~:980-1080)
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/` + `assets/provenance.recorded.json` + `media/web/video-map.json` (what the recording actually produced)
- `<skill-folder>/ponytail.md`

## 4. Change list

Owns: `.claude/hooks/tests/media-intake-spine.test.ts` only.

## 5. Do-not, reasons and exceptions

- Do not edit fixtures/recordings or other units' files. Exception: revised brief.
- Do not weaken assertions beyond the genuine three-use change; extend coverage, don't relax it. Exception: revised brief.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read the fixture outputs to see the three-use walk + `silent-tour` markup.
2. Update assertions; run the test file to green.
3. Commit with `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts <stage-5 assertions updated for the re-recorded three-use walk adding silent-tour; no existing expectation weakened>`.

Advisory: 1 file, under 20 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts
```

## 8. Done-when

Stage 5 green against the three-use fixture; pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
