# Brief 3 — U3: swap generated media for committed fixtures in video-intake-optimizer.test.ts

Worktree: /home/ivan/.akrogon/worktrees/framework/video-fixtures-u3 (detached at leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D5/D6: the test file stops manufacturing media with ffmpeg each run. Every `gen*` helper call becomes a `fixtureBytes('<committed clip>')` read from `.claude/hooks/tests/fixtures/video-intake-optimizer/`. Brief criterion 2 requires a test run to generate no fixture media.

## 2. Numbered acceptance criteria

1. All 25 tests pass, every existing assertion kept, now running on committed fixture bytes.
2. Deleted from the test file: `genH264Aac`, `genSilentH264`, `genHevc4k`, `genHdr`, `gen10Bit`, `genAlpha`, `gen6ch`, `genSubtitled`, `tmpOut`, `lavfi`, `ffmpeg`, `FFMPEG`, and every `spawnSync(FFMPEG…)` call. `git grep -n "FFMPEG\|lavfi\|gen[A-Z]\|tmpOut" -- .claude/hooks/tests/video-intake-optimizer.test.ts` returns nothing.
3. Kept: `FFPROBE`, `ffprobe()` (independent output probe — brief criterion 3), `sharp` (C3 metadata assertions only), `spawnSync` (still used for the C8/B-F5/F7/C9-CLI `spawnSync('bun' …)` / `spawnSync(process.execPath …)` / marker-shim invocations).
4. Fixture mapping (all under `fixtures/video-intake-optimizer/`):

   | old call | fixture |
   |---|---|
   | `genHevc4k()` | `hevc-4k60.mp4` |
   | `genH264Aac(50)` | `h264-aac-50.mp4` |
   | `genH264Aac(25)` and `genH264Aac(24)` | `h264-aac-25.mp4` |
   | `genSilentH264(24)` | `silent-24.mp4` |
   | `genSilentH264(25)` | `silent-25.mp4` |
   | `genHdr()` | `hdr-hevc.mp4` |
   | `gen10Bit()` | `deep10-hevc.mp4` |
   | `genAlpha()` | `alpha.mov` |
   | `gen6ch()` | `sixch-51.mp4` |
   | `genSubtitled(srt)` | `subtitled.mp4` (the committed clip already muxes the same two cues ending 0.400/0.900; delete the inline srt construction) |
   | A-F1's inline `png` rgb48be/rgba64be encodes | `rgb48.mov`, `rgba64.mov`; keep the `expect(streamsOf(ffprobe(tmp))[0].pix_fmt).toBe(format)` assertion by probing the fixture file directly instead of a generated tmp — the assertion now proves the committed clip carries the format |
   | C3's `sharp({ create: …}).png()` poster | committed `poster.png` copied to the photo pool path |

5. Any remaining non-media generation (inline `.vtt` strings, judgment JSON) stays inline — not media.
6. File header comment updated minimally: no more "Fixtures are generated in-test"; state that input media are committed under `fixtures/video-intake-optimizer/`.

## 3. Read-first list

- `.claude/hooks/tests/video-intake-optimizer.test.ts` — the whole file (941+ lines; the F2 test already uses `fixtureBytes`).
- `.claude/hooks/tests/fixtures/video-intake-optimizer/README.md` — clip recipes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/video-intake-optimizer.test.ts` only. Needs landed: U1 (product skip — F2 already green), U2 (committed fixtures). Shared test resource: none.

This is a leaf's planned test rewrite, not new test authoring: swap inputs, keep assertions. Known snag: A-F1's loop generates-then-probes-then-writes; it becomes probe-the-fixture-then-write. C5's `big` case and C7's `.vtt` files keep using `writeSource` for text/other bytes exactly as now.

## 5. Do-not, reasons and exceptions

- Do not change any assertion semantics or drop assertions: criterion 3 requires every codec/resolution/fps/audio/faststart/hold/review assertion to still run against real output.
- Do not touch the optimizer or fixtures.
- Do not add helpers beyond what's needed: `fixtureBytes` exists; a `writeFixture(specRoot, rel, name)` one-liner combining `fixtureBytes` + `writeSource` is acceptable if it removes repeated code, nothing more.
- Do not run commands beyond section 7's.
- Exception: a revised brief from A; a planned assertion that is wrong or stays red with correct inputs is a mismatch return with evidence, never an in-place expectation fix.

## 6. Ordered steps

1. Install deps in the worktree.
2. Apply the mapping (criterion 4), delete dead helpers (criterion 2), update the header comment (criterion 6).
3. Run the section-7 command; all tests green.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```
bun test --timeout=30000 --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts
```

## 8. Done-when, evidence and report

25 tests green, criteria 2-4 verified with pasted evidence, committed on the worktree's detached HEAD. The commit touches an existing test-file-path matched file, so it must end with:

`Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts <what was added/changed and that no existing expectation changed, or the cited source and reason for each change>`

No co-author trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
