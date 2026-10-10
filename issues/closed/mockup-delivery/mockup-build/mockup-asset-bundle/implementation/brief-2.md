# Brief U2: worker binary-write refusal

## 1. Goal

Plan D5: inside `validateWritePath` (`.claude/hooks/validation/validate-orchestrator-work.ts`), when `caller.agentId` is set and the normalized path is inside a live declared output window (`matchDeclaredOutputWindow`), refuse a Write whose extension is a binary type. A worker attempting to deliver a binary file is a violation: bundle bytes arrive only through prep staging.

## 2. Numbered acceptance criteria

- AC1: a `caller.agentId` Write under a live declared output window ending in a binary extension is blocked with a `[tamdoma][BLOCK]` message naming the reason and `path=`.
- AC2: the same write without an open window (still blocked today by `orchestrator-write` for skill output paths) keeps its existing block type; and a binary write by a worker outside declared windows keeps existing behavior.
- AC3: text extensions under the window still pass: `.html`, `.css`, `.js`, `.mjs`, `.json`, `.md`, `.vtt`, `.txt`, `.yaml` — a worker's HTML and log writes are unaffected.
- AC4: proven with the real hook: one stdin-JSON Write through `.claude/hooks/index.ts` (or the validator entry the existing test uses) in the temp project root is refused for `variant-01.html` replaced by e.g. `assets/photos/hero-x1.webp` inside the declared window.

## 3. Read-first list

- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateWritePath` (:340-380), `matchDeclaredOutputWindow` import (:44), `normalizeRepoRelative`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `matchDeclaredOutputWindow` (:967), `openDeclaredOutputWindow`, `closeDeclaredOutputWindow`.
- `integrations/lens/mockup-types.ts` — `LENS_MOCKUP_CONTENT_TYPES` key list.
- `.claude/hooks/tests/business-write-process.test.ts` — temp-root + `runCliHook` harness; extend this file with the refusal case (see how it opens a declared output window for photo-intake writes).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Edit `.claude/hooks/validation/validate-orchestrator-work.ts` only:

- One constant: `const WORKER_BINARY_EXTS: ReadonlySet<string>` = all `LENS_MOCKUP_CONTENT_TYPES` keys minus `{'.html','.css','.js','.mjs','.json','.vtt'}` plus `{'.svg','.heic','.heif','.tif','.tiff','.avif','.bmp','.ico','.pdf'}`. (SVG and ico are staged assets even though text-representable; a worker must reference, never emit, them.) Import `LENS_MOCKUP_CONTENT_TYPES` or hardcode the list after checking that imports of `integrations/` from hooks validation are an established pattern — prefer the literal set if no precedent exists.
- In `validateWritePath`, after the `matchDeclaredOutputWindow` true-branch eligibility is known (i.e., inside the `typeof caller.agentId === 'string' && caller.agentId !== '' && matchDeclaredOutputWindow(...)` path): if the extension (lowercased `path.extname` equivalent on the normalized posix path) is in the set, return `{allowed:false, type:'worker-binary-write', message:'[tamdoma][BLOCK][worker-binary-write] Workers deliver paths, not binary bytes; stage the file through mockup prep path=' + filePath}` — worded consistently with neighboring messages. Apply the refusal before returning `allowed: true` for the window.
- Keep it out of the business-path branches: photo-intake's own writes under `media/web/` are already decided earlier in `decideBusinessWrite` and must not be re-blocked — check ordering so the photo-intake optimizer context (`isPhotoIntakeWriteContext` allows `.webp` under `media/web/photos/`) is unaffected. If the window check would break photo-intake writes, scope the refusal to paths outside `.spec/shared/business/`.

Extend `.claude/hooks/tests/business-write-process.test.ts` with cases for AC1–AC4 (worker agentId + open window + binary path → blocked named; text path → allowed). Reuse the file's existing helpers for opening declared output windows.

## 5. Do-not, reasons and exceptions

- Do not restructure `validateWritePath` or `decideBusinessWrite`: unrelated diffs invalidate reviews of neighboring leaves.
- Do not block Bash: workers already may not use it in this lane and Bash policing is out of scope.
- Do not block `.svg`-only for non-worker callers: the refusal is scoped to `caller.agentId` inside declared windows.
- Do not weaken photo-intake writes: the optimizer legitimately writes `.webp` under `media/web/` inside a declared business window.
- Return a mismatch with evidence instead of changing scope or the gate shape; the exception is a revised brief from A authorizing that change.

Restated: only the worker lane inside declared output windows gains the refusal; business-path decisions and existing block types stay byte-for-byte in behavior; disputes return as mismatch.

## 6. Ordered steps

1. Add the AC1–AC4 cases to `business-write-process.test.ts` first; watch them fail (missing block) — this is the before-proof of the new behavior (deliberate-break: without the check the write passes).
2. Implement the refusal in `validateWritePath`.
3. `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts` to green.
4. Run the changed-tests command (§7).
5. Commit on detached HEAD. This commit changes an existing test file matched by `src/test-files.ts` rules → end the message with `Test-Change: .claude/hooks/tests/business-write-process.test.ts plan D5/AC1-AC4 added worker binary-write refusal cases; no existing expectation changed`.

Advisory size: about 2 files, under 14 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts`
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

AC1–AC4 green; changed-tests exit 0; one commit (`fix: refuse worker binary writes under declared output windows`, trailer above).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
