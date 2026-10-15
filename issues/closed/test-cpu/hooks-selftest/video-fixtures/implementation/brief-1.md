# Brief 1 — U1: skip encode when content-addressed output exists

Worktree: /home/ivan/.akrogon/worktrees/framework/video-fixtures-u1 (detached at leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D1: in `.claude/skills/_shared/scripts/video-intake-optimizer.ts`, before the ffmpeg encode, reuse `outAbs` when it already exists — no encode runs. This removes ~21 discarded `-preset slow` encodes per selftest run.

## 2. Numbered acceptance criteria

1. When the computed `outAbs` exists before encoding, no `runBin(ffmpeg, …)` encode executes and the existing bytes become the output (`outBytes`/`outputHash` read `outAbs`).
2. When `outAbs` does not exist, behavior is byte-identical to today: encode to `outTmp`, exists-compare `sha256(outTmp)` vs `sha256(outAbs)` for the filename-collision throw, else `renameSync(outTmp, outAbs)`.
3. On encode failure, `outTmp` is removed and the use holds with `encode failed: …` (unchanged).
4. The F2 test (`video-intake-optimizer.test.ts`, "F2: a second intake whose content-addressed output exists runs no encode and keeps the output byte-identical") goes green. It is currently red on HEAD by design (collision hold); a still-red F2 after correct code is a mismatch return, never a test edit.

## 3. Read-first list

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — the per-use loop, encode block (~line 620-640), `removeCandidate`, `keepFiles`.
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — the F2 test (last test of the first `describe`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/skills/_shared/scripts/video-intake-optimizer.ts`.

Minimal change: gate the `try { runBin(ffmpeg …); exists-check/rename } catch { rm outTmp; hold }` block on `!fs.existsSync(outAbs)`. Everything after (`outBytes`/`outputHash`, size limit, `probeFile(ffprobe, outAbs)`, judge, captions, poster, review) is untouched — the skipped path must still probe and judge the reused output, and `outTmp` must still be defined for the later embedded-subtitle `.sub<i>.vtt` staging paths.

Owns: `.claude/skills/_shared/scripts/video-intake-optimizer.ts` only. Lands first for: U3 (F2 green prerequisite). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the test file or any fixture: tests are locked; F2 red-after-correct-code is a mismatch return.
- Do not add options, config, caches, or a flag to `VideoIntakeOpts`: plan D1 is the exists-check only.
- Do not change `removeCandidate`/`keepFiles`/retire logic: pre-existing `outAbs` is already protected by `previousFiles`.
- Do not change `binaryPath`, CLI, or judgment plumbing: out of scope.
- Exception to all of the above: a revised brief from A authorizing the change; otherwise return a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the encode block; apply the D1 gate (criteria 1-3).
3. Run criterion command below; F2 must be green, and the rest of the file stays green.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test (the only command this unit runs):

```
bun test --timeout=30000 --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts
```

## 8. Done-when, evidence and report

F2 green and all other tests in the file green; commit on the worktree's detached HEAD. This commit touches no test-file-path matched file, so no `Test-Change:` trailer is required. Commit message style: `fix(video-intake-optimizer): skip encode when content-addressed output exists`. No co-author trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
