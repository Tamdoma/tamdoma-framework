# Unit 2 brief: content-review re-entry note

## 1. Goal

Implement plan decision D4: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` names `content-review` as the re-entry for networks whose assembled pages print the raw ranking criterion. The committed test `the satellite lane names content-review as the re-entry for raw-criterion networks` (in `direction-instructions.test.ts`) asserts the file contains `content-review`.

## 2. Acceptance criteria

- `lanes/satellite.md` carries one short instruction naming `content-review` as the re-entry: a network whose pages print the raw ranking criterion (not a readable label) re-enters `satellite-network-v2` at `content-review`, after which `content-verify` refuses the pages and emits their repairs.
- The note is instruction for the lane reader, one or two sentences, consistent with the file's tone; no file path, command or test edits.

## 3. Read-first

- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — the file itself; place the note where a reviewer deciding what to do with a raw-criterion network reads it (a new short section near the end, e.g. after `## Exit` or before it).
- `.claude/workspaces/seo/satellite-network/runbook.md` line ~65 (`Copy, body or claim defects | content-review`) — precedent wording for the re-entry phase name.
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — the asserting test.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` only. Prerequisite: none.

Suggested wording (adapt to fit, keep `content-review` verbatim): "A network whose assembled pages print the raw ranking criterion instead of a readable label re-enters `satellite-network-v2` at `content-review`; `content-verify` refuses the raw-criterion pages and emits the repairs that fix them."

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the asserting test is A's; a wrong or red planned test returns a mismatch, never a test fix.
- Do not touch any TypeScript, schema or other markdown file — ownership is this one file.
- Do not add a fix command, script name or dossier-edit instruction: the locked decision (2b) is that the reader derives the label and the existing check decides; prescribing a data edit contradicts it.
- If the asserted string or a conflicting instruction blocks this, return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Exclusions restated: no test edits (A owns tests), no other files (ownership), no dossier-edit wording (locked decision); any conflict returns a mismatch with evidence, resolved only by a revised brief from A.

## 6. Ordered steps

1. Read `satellite.md` and the runbook precedent line.
2. Add the note; keep the file's heading style.
3. Run the command in section 7.

Advisory size: 1 file, under 6 turns.

## 7. Commands

From the worktree root:

- `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Install deps first if imports fail: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

The command exits 0 with a cited check line. Commit only `satellite.md` on the detached HEAD with a `docs(derived-criterion-label):` message (no Test-Change trailer). Return the commit ID and the report fields below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
