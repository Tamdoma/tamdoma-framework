# Brief U5: media spine stage 4 + leaf rule-residue test

## 1. Goal

Plan D8/D9 + brief criteria 7 and 9: `media-intake-spine.test.ts` gains a real stage-4 section (recorded walk replay + real staging + real adapter) and the `stage-4-mockup-bundle.standin.json` fixture plus its `STANDINS` entry are deleted. `mockup-bundle.test.ts` gains the criterion-7 static rule-absence check.

## 2. Numbered acceptance criteria

- AC1: the stage-4 block in `media-intake-spine.test.ts` (a) replays the committed recordings under `.claude/hooks/tests/fixtures/mockup-bundle/recordings/` — for `mockups-prep`, `mockups-b1`, `mockups-b2`, `mockups-finalize`: `session.json` parses, dispatch skill matches the stage (`design-create-mockup` prep/finalize, `design-variant-batch` for b1/b2), `checkChildTier` passes against the observed pin (transcript-derived model/effort, the `record-composition-spine.ts`/`composition-spine.test.ts` idiom), and no `Write`/`Edit` tool_use in a `design-variant-batch` transcript targets a binary extension (reuse the worker's `.claude/hooks/tests/fixtures/mockup-bundle/recordings/*/transcript.jsonl` scan contract: LENS_MOCKUP_CONTENT_TYPES keys minus `.html .css .js .mjs .json .vtt`, plus `.svg`); (b) runs `stageMockupBundle` real over a temp spec root seeded with `runPhotoIntake` output (one photo + one logo, sharp-generated), asserts `assets/provenance.json` covers every staged file with sha256 equal to `derivative_hash`; (c) runs `resolveReviewedBundle` real over that bundle and asserts bytes round-trip; (d) asserts the recorded `walk.json` (`fixtures/mockup-bundle/evidence/mockup-bundle/walk.json`) shows every folder's `staged_files` under `assets/` and both mounts' request logs (`server-logs/*.json`) contain zero non-favicon escapes (no request whose path isn't under the folder's own prefix) — inspect `walk.json`/`server-logs` shape first and assert what is actually recorded.
- AC2: `stage-4-mockup-bundle.standin.json` deleted from `.claude/hooks/tests/fixtures/media-intake/` and its `STANDINS` entry removed; remaining stand-ins still asserted.
- AC3: a new test in `mockup-bundle.test.ts` scans `.claude/skills/design-create-mockup/**` (plus `kit/`, `subroutines/`) and fails if any file states the old rule — match the actual removed phrasings ("under media_path", "resolve under `media_path`", "resolves under `media_path`") case-insensitively — while explicitly allowing `media_path` the input key and the staged-bundle wording to remain. This is D9/criterion 7.
- AC4: spine test stays deterministic and offline: no `claude` spawn, no network, writes only under `os.tmpdir`.

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` — current file, STANDINS table.
- `.claude/hooks/tests/composition-spine.test.ts` — replay idiom (`loadSession`, `transcriptEntries`, `skillPin`, `checkChildTier` usage).
- `.claude/hooks/tests/fixtures/mockup-bundle/` — `recordings/*/session.json`, `transcript.jsonl`, `recordings/mockups-finalize/artifacts/*.provenance.json`, `evidence/mockup-bundle/walk.json`, `server-logs/*.json`. Open them; assert real fields, not guessed ones.
- `.claude/skills/_shared/scripts/mockup-bundle.ts` (`stageMockupBundle`, `resolveReviewedBundle`) and `photo-intake-optimizer.ts` (`runPhotoIntake`, `PhotoMap`).
- `.claude/hooks/tests/mockup-bundle.test.ts` — extend, don't fork.
- `integrations/lens/mockup-types.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Edit two test files, delete one fixture:

- `.claude/hooks/tests/media-intake-spine.test.ts`: drop the `stage-4-mockup-bundle.standin.json` STANDINS row; add `describe`/`test` blocks for stage 4 per AC1. Reuse the stage-1 temp spec root when it still holds the pool (the existing test builds one via `runPhotoIntake`); a second small temp root is fine if cleaner. Assert with `expect`, `bun:test`.
- `.claude/hooks/tests/mockup-bundle.test.ts`: add AC3's rule-absence scan. Keep it a substring/rule test, not exact-wording.
- Delete `.claude/hooks/tests/fixtures/media-intake/stage-4-mockup-bundle.standin.json`.

Interfaces (already landed): `stageMockupBundle(specRoot, outputPath)`, `resolveReviewedBundle(bundleDir)`, `checkChildTier(record, transcript, expected)`.

## 5. Do-not, reasons and exceptions

- Do not modify `mockup-bundle.ts` or the recordings: replay must read committed artifacts as produced; a defect found in them returns as a mismatch with evidence.
- Do not add `media_path`-key assertions beyond AC3's rule text: `media_path` the input stays legitimately.
- Do not run playwright or claude in the test: replay asserts recorded evidence only.
- Do not weaken an existing assertion or delete a recording file.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: tests read evidence, never recreate it; disputes return as mismatch.

## 6. Ordered steps

1. Read the fixture files (walk.json, one session.json, one transcript tail, one server log) and note the real field shapes.
2. Add AC3's scan to `mockup-bundle.test.ts` and run it — should pass immediately on landed U3 wording; if a real stale phrasing survives in an unlisted file, return a mismatch naming it.
3. Write the stage-4 blocks + delete the stand-in in `media-intake-spine.test.ts`.
4. `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` and `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` to green.
5. Run the changed-tests command (§7).
6. Commit on detached HEAD (`test: land media spine stage 4 mockup bundle replay`). Existing test files change → trailer `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts plan D8 stage-4 stand-in replaced by real stage per brief criterion 9` and `Test-Change: .claude/hooks/tests/mockup-bundle.test.ts plan D9 added media_path rule-absence scan per brief criterion 7; no existing expectation changed`.

Advisory size: about 3 files, under 16 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/mockup-bundle.test.ts`
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

Both targeted files green; changed-tests exit 0; stand-in fixture gone; one commit with the two `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
