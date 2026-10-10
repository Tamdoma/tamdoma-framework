# Sub-brief U2: business-write-gate video lane

## 1. Goal

Extend `decideBusinessWrite` in `.claude/hooks/validation/business-write-gate.ts`
with a video intake lane mirroring the photo lane (plan D12), plus covering
cases in `.claude/hooks/tests/business-write-process.test.ts`.

## 2. Numbered acceptance criteria

- AC1: when the dispatch context declares a video-intake output (the write
  context test below), writes under `.spec/shared/business/media/web/videos/`,
  equal to `.spec/shared/business/media/web/video-map.json`, or equal to
  `.spec/shared/business/media/video-uses.json` are allowed with reason
  `declared-business-output`.
- AC2: in that same context, a write anywhere else in the business tree is
  refused `user-phase-write` and the message limits video-intake writes to the
  tree root and map path (mirror the photo message wording).
- AC3: outside that context the existing behavior is unchanged (regression:
  the existing photo/intake cases still pass untouched).

Extend the existing test file — do not create a new one.

## 3. Read-first list

- `.claude/hooks/validation/business-write-gate.ts:280-345` — the photo lane to
  mirror (`PHOTO_INTAKE_TREE_ROOT`, `PHOTO_INTAKE_MAP_PATH`,
  `isPhotoIntakeOutputPath`, `isPhotoIntakeWriteContext`, and the
  `isPhotoIntakeWriteContext()` branch inside `decideBusinessWrite`).
- `.claude/hooks/tests/business-write-process.test.ts` — existing cases and
  how the declared-output window is staged.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `matchDeclaredBusinessOutput`.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns ONLY:
- `.claude/hooks/validation/business-write-gate.ts` (the video lane hunk only)
- `.claude/hooks/tests/business-write-process.test.ts` (added cases only)

Interfaces:
- `matchDeclaredBusinessOutput(normalized)` checks live declared windows.
- New constants mirror photo ones:
  `VIDEO_INTAKE_TREE_ROOT = '.spec/shared/business/media/web/videos'`,
  `VIDEO_INTAKE_MAP_PATH = '.spec/shared/business/media/web/video-map.json'`,
  `VIDEO_INTAKE_USES_PATH = '.spec/shared/business/media/video-uses.json'`.
- The video lane branches inside the same `agentId` guard block, after/beside
  the photo lane; do not reorder existing refusals.

## 5. Do-not, reasons and exceptions

- Do NOT touch the photo lane logic or messages — regression risk; exception:
  none needed, mirror alongside.
- Do NOT loosen any existing refusal — locked gate semantics.
- Do NOT edit optimizer or blueprint files — owned by other units.
- Restating: conflicts are a mismatch return with evidence; the exception is a
  revised brief from A.

## 6. Ordered steps

1. Read the photo lane and the test file's declared-window staging.
2. Add the constants and lane mirroring the photo shape (context check matches
   declared outputs for the new paths; per-path allow; else refuse).
3. Add the smallest cases to the existing test file: declared-window write
   allowed for tree + map + uses path; refused outside; unscoped context
   unchanged.
4. Run `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts`
   to green.
5. Run the changed-tests command from section 7.

Advisory size: 2 files, under ~25 turns.

## 7. Commands

```bash
AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5 \
bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts && \
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run from the worktree root. If the parity/contracts check reds on something
your diff cannot touch, capture and report — do not fix it.

## 8. Done-when, evidence and report

ACs green, commit lands in your worktree (changing the existing test file
means the commit ends with
`Test-Change: .claude/hooks/tests/business-write-process.test.ts added video-intake lane cases; no existing expectation changed`),
then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
